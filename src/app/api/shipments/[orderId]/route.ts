import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, getParams } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';
import { requireAuth } from '@/lib/auth/session';

/** Simulated shipment records for an order (clearly labelled simulated). */
export const GET = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { orderId } = await getParams(ctx);
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw Errors.notFound('Order not found');
  if (order.userId !== auth.id && auth.role !== 'ADMIN' && auth.role !== 'SUPPORT_AGENT') {
    throw Errors.forbidden();
  }
  const shipments = await prisma.shipment.findMany({ where: { orderId } });
  return success(shipments, 'Shipments retrieved (simulated)');
});
