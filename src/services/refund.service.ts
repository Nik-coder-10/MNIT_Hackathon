import { RefundStatus, RoleName } from '@prisma/client';
import { prisma } from '@/lib/db';
import { Errors } from '@/lib/api/errors';
import { makeReference } from '@/lib/utils';
import { logAudit, notifyUser } from './audit.service';

type Actor = { id: string; role: RoleName; name?: string; email?: string };
type Req = Parameters<typeof logAudit>[0]['req'];

export async function createRefund(
  userId: string,
  orderId: string,
  reason: string,
  evidenceUrl?: string,
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw Errors.notFound('Order not found');
    const existing = await tx.refundRequest.findUnique({ where: { orderId } });
    if (existing) throw Errors.conflict('A refund request already exists for this order');

    const refund = await tx.refundRequest.create({
      data: {
        refundNumber: makeReference('SV-REF'),
        orderId,
        userId,
        amount: order.total,
        reason,
        evidenceUrl,
        status: RefundStatus.REQUESTED,
        history: {
          create: { fromStatus: null, toStatus: RefundStatus.REQUESTED, changedBy: userId },
        },
      },
      include: { history: true },
    });
    await notifyUser({
      userId,
      title: 'Refund request received',
      body: `Your refund request ${refund.refundNumber} is under review.`,
      type: 'REFUND',
      link: '/account/refunds',
    });
    return refund;
  });
}

export async function listRefunds(userId: string, opts: { skip: number; take: number }) {
  const where = { userId };
  const [refunds, total] = await Promise.all([
    prisma.refundRequest.findMany({
      where,
      skip: opts.skip,
      take: opts.take,
      orderBy: { createdAt: 'desc' },
      include: { order: { select: { orderNumber: true } } },
    }),
    prisma.refundRequest.count({ where }),
  ]);
  return { refunds, total };
}

export async function getRefund(refundId: string, user: { id: string; role: string }) {
  const refund = await prisma.refundRequest.findUnique({
    where: { id: refundId },
    include: { history: { orderBy: { createdAt: 'asc' } }, order: true },
  });
  if (!refund) throw Errors.notFound('Refund request not found');
  if (refund.userId !== user.id && user.role !== 'ADMIN' && user.role !== 'SUPPORT_AGENT') {
    throw Errors.forbidden();
  }
  return refund;
}

export async function getOrderRefunds(orderId: string, user: { id: string; role: string }) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw Errors.notFound('Order not found');
  if (order.userId !== user.id && user.role !== 'ADMIN' && user.role !== 'SUPPORT_AGENT') {
    throw Errors.forbidden();
  }
  return prisma.refundRequest.findMany({
    where: { orderId },
    include: { history: { orderBy: { createdAt: 'asc' } } },
  });
}

export async function updateRefundStatus(
  refundId: string,
  status: RefundStatus,
  note: string | undefined,
  paymentReference: string | undefined,
  actor: Actor,
  req?: Req,
) {
  return prisma.$transaction(async (tx) => {
    const refund = await tx.refundRequest.findUnique({ where: { id: refundId } });
    if (!refund) throw Errors.notFound('Refund request not found');
    if (refund.status === status) throw Errors.badRequest('Refund already has this status');
    if (refund.status === RefundStatus.COMPLETED || refund.status === RefundStatus.REJECTED) {
      throw Errors.conflict('This refund request is already resolved');
    }

    const updated = await tx.refundRequest.update({
      where: { id: refundId },
      data: {
        status,
        adminNote: note ?? refund.adminNote,
        paymentReference: paymentReference ?? refund.paymentReference,
        reviewedBy: actor.id,
        reviewedAt: new Date(),
        completedAt: status === RefundStatus.COMPLETED ? new Date() : undefined,
      },
    });
    await tx.refundHistory.create({
      data: {
        refundId,
        fromStatus: refund.status,
        toStatus: status,
        note,
        changedBy: actor.id,
      },
    });
    if (status === RefundStatus.COMPLETED) {
      await tx.order.update({
        where: { id: refund.orderId },
        data: { status: 'REFUNDED' },
      });
      await tx.payment.updateMany({
        where: { orderId: refund.orderId },
        data: { status: 'REFUNDED' },
      });
    }
    await notifyUser({
      userId: refund.userId,
      title: 'Refund status updated',
      body: `Refund ${refund.refundNumber} is now ${status.replaceAll('_', ' ').toLowerCase()}.`,
      type: 'REFUND',
      link: '/account/refunds',
    });
    await logAudit({
      actor: { ...actor, name: actor.name ?? '', email: actor.email ?? '', isActive: true },
      action: 'REFUND_STATUS_UPDATED',
      entity: 'RefundRequest',
      entityId: refundId,
      details: { from: refund.status, to: status, paymentReference },
      req,
    });
    return updated;
  });
}
