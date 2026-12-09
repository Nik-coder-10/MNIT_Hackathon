import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, getParams } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';
import { requireAuth } from '@/lib/auth/session';
import { CANCELLABLE_STATUSES } from '@/lib/constants';

/** Cancellation eligibility + history for one order. */
export const GET = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { orderId } = await getParams(ctx);
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw Errors.notFound('Order not found');
  if (order.userId !== auth.id && auth.role !== 'ADMIN' && auth.role !== 'SUPPORT_AGENT') {
    throw Errors.forbidden();
  }
  const history = await prisma.orderStatusHistory.findMany({
    where: { orderId },
    orderBy: { createdAt: 'asc' },
  });
  const cancellations = history.filter((h) => h.toStatus === 'CANCELLED');
  return success(
    {
      orderId,
      status: order.status,
      cancellable: CANCELLABLE_STATUSES.includes(order.status),
      cancellations,
    },
    'Cancellation info retrieved',
  );
});
