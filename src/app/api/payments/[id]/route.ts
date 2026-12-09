import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, getParams } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';
import { requireAuth } from '@/lib/auth/session';

/** Payment record by payment id or order id. Mock payments are labelled. */
export const GET = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { id } = await getParams(ctx);
  const payment = await prisma.payment.findFirst({
    where: { OR: [{ id }, { orderId: id }] },
    include: { order: { select: { id: true, orderNumber: true, userId: true } } },
  });
  if (!payment) throw Errors.notFound('Payment not found');
  if (payment.order.userId !== auth.id && auth.role !== 'ADMIN' && auth.role !== 'SUPPORT_AGENT') {
    throw Errors.forbidden();
  }
  return success(payment, 'Payment retrieved');
});
