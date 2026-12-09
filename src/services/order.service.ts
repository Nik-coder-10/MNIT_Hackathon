import { Prisma, OrderStatus, PaymentMethod, PaymentStatus, RoleName } from '@prisma/client';
import { prisma } from '@/lib/db';
import { Errors } from '@/lib/api/errors';
import { computeTotals } from '@/lib/pricing';
import { ALLOWED_ORDER_TRANSITIONS, CANCELLABLE_STATUSES } from '@/lib/constants';
import { makeReference } from '@/lib/utils';
import { clearCart } from './cart.service';
import { logAudit, notifyUser } from './audit.service';

const dec = (n: number) => new Prisma.Decimal(n.toFixed(2));

export async function createOrder(
  userId: string,
  addressId: string,
  paymentMethod: PaymentMethod,
) {
  return prisma.$transaction(async (tx) => {
    const address = await tx.address.findFirst({ where: { id: addressId, userId } });
    if (!address) throw Errors.notFound('Delivery address not found');

    const cart = await tx.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: true }, orderBy: { createdAt: 'asc' } } },
    });
    if (!cart || cart.items.length === 0) throw Errors.badRequest('Your cart is empty');

    const totals = computeTotals(
      cart.items.map((i) => ({
        price: Number(i.product.price),
        discountedPrice:
          i.product.discountedPrice == null ? null : Number(i.product.discountedPrice),
        quantity: i.quantity,
      })),
    );

    const shippingAddress = {
      fullName: address.fullName,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2,
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      country: address.country,
    };

    const initialStatus =
      paymentMethod === PaymentMethod.MOCK_ONLINE ? OrderStatus.CONFIRMED : OrderStatus.PENDING;

    const order = await tx.order.create({
      data: {
        orderNumber: makeReference('SV-ORD'),
        userId,
        addressId,
        shippingAddress,
        status: initialStatus,
        subtotal: dec(totals.subtotal),
        discount: dec(totals.discount),
        deliveryFee: dec(totals.deliveryFee),
        total: dec(totals.total),
        paymentMethod,
        items: {
          create: cart.items.map((i) => ({
            productId: i.productId,
            name: i.product.name,
            sku: i.product.sku,
            imageUrl: i.product.imageUrl,
            unitPrice: dec(Number(i.product.price)),
            discountedPrice:
              i.product.discountedPrice == null ? null : dec(Number(i.product.discountedPrice)),
            quantity: i.quantity,
            lineTotal: dec(
              (i.product.discountedPrice == null
                ? Number(i.product.price)
                : Number(i.product.discountedPrice)) * i.quantity,
            ),
          })),
        },
        payment: {
          create: {
            method: paymentMethod,
            amount: dec(totals.total),
            status: paymentMethod === PaymentMethod.MOCK_ONLINE ? PaymentStatus.PAID : PaymentStatus.PENDING,
            transactionRef:
              paymentMethod === PaymentMethod.MOCK_ONLINE
                ? makeReference('MOCK-PAY')
                : null,
            isMock: true,
            paidAt: paymentMethod === PaymentMethod.MOCK_ONLINE ? new Date() : null,
          },
        },
        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: initialStatus,
            note:
              paymentMethod === PaymentMethod.MOCK_ONLINE
                ? 'Mock online payment simulated — no real charge was made.'
                : 'Order placed with Cash on Delivery.',
            changedBy: userId,
            actorRole: RoleName.CUSTOMER,
          },
        },
        shipments: {
          create: {
            carrier: 'SIMULATED',
            status: 'LABEL_CREATED',
            trackingNumber: makeReference('SIMTRK'),
            estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
            isSimulated: true,
            note: 'Simulated tracking data. No real courier integration.',
          },
        },
      },
      include: { items: true, payment: true, shipments: true },
    });

    // Conditional decrement is atomic: the update only succeeds when enough
    // stock exists, which makes concurrent checkouts safe.
    for (const item of cart.items) {
      const result = await tx.product.updateMany({
        where: { id: item.productId, stockQuantity: { gte: item.quantity } },
        data: { stockQuantity: { decrement: item.quantity } },
      });
      if (result.count !== 1) {
        throw Errors.conflict(`Insufficient stock for ${item.product.name}`);
      }
    }

    await clearCart(tx, cart.id);
    await notifyUser({
      userId,
      title: 'Order placed',
      body: `Your order ${order.orderNumber} has been received.`,
      type: 'ORDER',
      link: `/account/orders/${order.id}`,
    });
    return order;
  });
}

export async function listOrders(
  userId: string,
  opts: { skip: number; take: number; status?: OrderStatus },
) {
  const where = { userId, ...(opts.status ? { status: opts.status } : {}) };
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip: opts.skip,
      take: opts.take,
      orderBy: { createdAt: 'desc' },
      include: { items: true, payment: true },
    }),
    prisma.order.count({ where }),
  ]);
  return { orders, total };
}

export async function getOrder(orderId: string, user: { id: string; role: string }) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      payment: true,
      shipments: true,
      statusHistory: { orderBy: { createdAt: 'asc' } },
      refunds: true,
      complaints: true,
    },
  });
  if (!order) throw Errors.notFound('Order not found');
  if (order.userId !== user.id && user.role !== 'ADMIN' && user.role !== 'SUPPORT_AGENT') {
    throw Errors.forbidden();
  }
  return order;
}

export async function getTracking(orderId: string, user: { id: string; role: string }) {
  const order = await getOrder(orderId, user);
  return {
    orderNumber: order.orderNumber,
    status: order.status,
    estimatedDelivery: order.shipments[0]?.estimatedDelivery ?? null,
    shipments: order.shipments,
    history: order.statusHistory,
    simulated: true,
    note: 'Tracking information is simulated for this demo. No courier API is integrated.',
  };
}

export async function getStatusHistory(orderId: string, user: { id: string; role: string }) {
  const order = await getOrder(orderId, user);
  return order.statusHistory;
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  note: string | undefined,
  actor: { id: string; role: RoleName },
  req?: Parameters<typeof logAudit>[0]['req'],
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) throw Errors.notFound('Order not found');
    if (order.status === status) throw Errors.badRequest('Order already has this status');
    if (!ALLOWED_ORDER_TRANSITIONS[order.status].includes(status)) {
      throw Errors.conflict(`Cannot change status from ${order.status} to ${status}`);
    }

    const updated = await tx.order.update({
      where: { id: orderId },
      data: { status },
    });
    await tx.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: order.status,
        toStatus: status,
        note,
        changedBy: actor.id,
        actorRole: actor.role,
      },
    });
    if (status === OrderStatus.SHIPPED) {
      await tx.shipment.updateMany({
        where: { orderId },
        data: { status: 'IN_TRANSIT', shippedAt: new Date() },
      });
    }
    if (status === OrderStatus.DELIVERED) {
      await tx.shipment.updateMany({
        where: { orderId },
        data: { status: 'DELIVERED', deliveredAt: new Date() },
      });
    }
    await notifyUser({
      userId: order.userId,
      title: 'Order status updated',
      body: `Order ${order.orderNumber} is now ${status.replaceAll('_', ' ').toLowerCase()}.`,
      type: 'ORDER',
      link: `/account/orders/${order.id}`,
    });
    await logAudit({
      actor: { ...actor, name: '', email: '', isActive: true },
      action: 'ORDER_STATUS_UPDATED',
      entity: 'Order',
      entityId: orderId,
      details: { from: order.status, to: status },
      req,
    });
    return updated;
  });
}

export async function cancelOrder(
  orderId: string,
  reason: string,
  user: { id: string; role: string; name?: string; email?: string },
  req?: Parameters<typeof logAudit>[0]['req'],
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) throw Errors.notFound('Order not found');
    if (order.userId !== user.id && user.role !== 'ADMIN') throw Errors.forbidden();
    if (!CANCELLABLE_STATUSES.includes(order.status)) {
      throw Errors.conflict(`Order cannot be cancelled in status ${order.status}`);
    }

    const updated = await tx.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.CANCELLED },
    });
    await tx.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: order.status,
        toStatus: OrderStatus.CANCELLED,
        note: `Cancellation reason: ${reason}`,
        changedBy: user.id,
        actorRole: user.role === 'ADMIN' ? RoleName.ADMIN : RoleName.CUSTOMER,
      },
    });

    // Restore stock for every item that still maps to a live product.
    for (const item of await tx.orderItem.findMany({ where: { orderId } })) {
      if (item.productId) {
        await tx.product.updateMany({
          where: { id: item.productId },
          data: { stockQuantity: { increment: item.quantity } },
        });
      }
    }

    if (order.paymentMethod === PaymentMethod.MOCK_ONLINE) {
      await tx.payment.updateMany({
        where: { orderId },
        data: { status: PaymentStatus.REFUNDED },
      });
    }

    await notifyUser({
      userId: order.userId,
      title: 'Order cancelled',
      body: `Order ${order.orderNumber} was cancelled. Stock was restored.`,
      type: 'ORDER',
      link: `/account/orders/${order.id}`,
    });
    await logAudit({
      actor: {
        id: user.id,
        role: user.role as RoleName,
        name: user.name ?? '',
        email: user.email ?? '',
        isActive: true,
      },
      action: 'ORDER_CANCELLED',
      entity: 'Order',
      entityId: orderId,
      details: { reason },
      req,
    });
    return updated;
  });
}
