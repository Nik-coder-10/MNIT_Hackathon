import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

/**
 * Integration tests against a REAL PostgreSQL test database.
 * Requires TEST_DATABASE_URL (see docs/SETUP.md). The suite is skipped when
 * it is not set, so unit tests can run anywhere.
 *
 * Setup:
 *   docker compose up -d test-db
 *   TEST_DATABASE_URL=postgresql://shopverse:shopverse@localhost:5433/shopverse_test npm run db:push -- --url $TEST_DATABASE_URL (or prisma db push with env override)
 */

const url = process.env.TEST_DATABASE_URL;
const run = describe.skipIf(!url);

const prisma = new PrismaClient(url ? { datasources: { db: { url } } } : undefined);

// Lazy imports so module load does not bind to the dev DATABASE_URL client.
// The services import the singleton prisma from "@/lib/db"; to point them at
// the test database we set DATABASE_URL before importing (vitest setupFiles
// alternative: run with DATABASE_URL=$TEST_DATABASE_URL npm test).
run('integration: order/refund/complaint/support workflows', () => {
  let userId = '';
  let addressId = '';
  let productId = '';
  let orderId = '';
  let ticketId = '';
  let refundId = '';
  let complaintId = '';
  const stamp = Date.now();

  beforeAll(async () => {
    const role = await prisma.role.upsert({
      where: { name: 'CUSTOMER' },
      update: {},
      create: { name: 'CUSTOMER', description: 'test' },
    });
    const user = await prisma.user.create({
      data: {
        name: 'Integration Tester',
        email: `integration-${stamp}@test.local`,
        passwordHash: await bcrypt.hash('Test1234', 4),
        roleId: role.id,
      },
    });
    userId = user.id;
    const category = await prisma.category.upsert({
      where: { slug: 'integration-test' },
      update: {},
      create: { name: 'Integration Test', slug: 'integration-test' },
    });
    const product = await prisma.product.create({
      data: {
        name: `Integration Widget ${stamp}`,
        slug: `integration-widget-${stamp}`,
        sku: `INT-${stamp}`,
        description: 'Widget used by integration tests.',
        categoryId: category.id,
        brand: 'TestBrand',
        price: 1000,
        discountedPrice: 800,
        stockQuantity: 5,
        imageUrl: 'https://example.com/widget.jpg',
      },
    });
    productId = product.id;
    const address = await prisma.address.create({
      data: {
        userId,
        fullName: 'Integration Tester',
        phone: '9876543210',
        line1: '1 Test Street',
        city: 'Jaipur',
        state: 'Rajasthan',
        postalCode: '302001',
        isDefault: true,
      },
    });
    addressId = address.id;
    await prisma.cart.create({ data: { userId } });
  });

  afterAll(async () => {
    // Cascades remove orders, carts, tickets, etc. via User relations.
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.product.deleteMany({ where: { id: productId } });
    await prisma.category.deleteMany({ where: { slug: 'integration-test' } });
    await prisma.$disconnect();
  });

  it('checkout deducts stock transactionally and snapshots prices', async () => {
    const { createOrder } = await import('@/services/order.service');
    const { getOrCreateCart } = await import('@/services/cart.service');
    const cart = await getOrCreateCart(userId);
    await prisma.cartItem.create({ data: { cartId: cart.id, productId, quantity: 2 } });

    const order = await createOrder(userId, addressId, 'COD');
    orderId = order.id;
    expect(order.orderNumber).toMatch(/^SV-ORD-/);
    expect(Number(order.total)).toBe(2 * 800); // 1600 >= 999 free-delivery threshold => no delivery fee
  });

  it('stock was deducted exactly once', async () => {
    const p = await prisma.product.findUnique({ where: { id: productId } });
    expect(p?.stockQuantity).toBe(3);
  });

  it('checkout with insufficient stock fails and changes nothing', async () => {
    const { createOrder } = await import('@/services/order.service');
    const { getOrCreateCart } = await import('@/services/cart.service');
    const cart = await getOrCreateCart(userId);
    // cart was cleared by previous order; request 4 while only 3 remain
    await prisma.cartItem.create({ data: { cartId: cart.id, productId, quantity: 4 } }).catch(async () => {
      await prisma.cartItem.updateMany({ where: { cartId: cart.id, productId }, data: { quantity: 4 } });
    });
    await expect(createOrder(userId, addressId, 'COD')).rejects.toThrow(/Insufficient stock|Only 3|stock/i);
    const p = await prisma.product.findUnique({ where: { id: productId } });
    expect(p?.stockQuantity).toBe(3);
  });

  it('refund can be created once; duplicate is rejected', async () => {
    const { createRefund } = await import('@/services/refund.service');
    const refund = await createRefund(userId, orderId, 'Integration test refund reason.');
    refundId = refund.id;
    expect(refund.refundNumber).toMatch(/^SV-REF-/);
    await expect(
      createRefund(userId, orderId, 'Duplicate refund attempt reason.'),
    ).rejects.toThrow(/already exists/i);
  });

  it('complaint and support ticket round-trip', async () => {
    const { createComplaint } = await import('@/services/complaint.service');
    const complaint = await createComplaint(userId, orderId, 'DAMAGED_PRODUCT', 'Integration complaint about damage.');
    complaintId = complaint.id;
    expect(complaint.complaintNumber).toMatch(/^SV-CMP-/);

    const { createTicket, addMessage, getTicket } = await import('@/services/support.service');
    const ticket = await createTicket(userId, 'Integration help', 'Integration ticket description body.');
    ticketId = ticket.id;
    expect(ticket.ticketNumber).toMatch(/^SV-TKT-/);

    const msg = await addMessage(
      ticketId,
      { id: userId, role: 'CUSTOMER' },
      'Integration follow-up message.',
    );
    expect(msg.body).toContain('follow-up');

    const fetched = await getTicket(ticketId, { id: userId, role: 'CUSTOMER' });
    expect(fetched.messages.length).toBeGreaterThanOrEqual(2);

    // Another customer must not read this ticket.
    await expect(getTicket(ticketId, { id: 'someone-else', role: 'CUSTOMER' })).rejects.toThrow();
  });

  it('cancelling a fresh order restores stock', async () => {
    const { createOrder, cancelOrder } = await import('@/services/order.service');
    const { getOrCreateCart } = await import('@/services/cart.service');
    const cart = await getOrCreateCart(userId);
    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      create: { cartId: cart.id, productId, quantity: 1 },
      update: { quantity: 1 },
    });
    const order2 = await createOrder(userId, addressId, 'COD');
    const mid = await prisma.product.findUnique({ where: { id: productId } });
    expect(mid?.stockQuantity).toBe(2);
    await cancelOrder(order2.id, 'Integration cancellation reason.', { id: userId, role: 'CUSTOMER' });
    const after = await prisma.product.findUnique({ where: { id: productId } });
    expect(after?.stockQuantity).toBe(3);
  });

  it('complaint and refund ids exist for admin flows', () => {
    expect(complaintId).toBeTruthy();
    expect(refundId).toBeTruthy();
  });
});
