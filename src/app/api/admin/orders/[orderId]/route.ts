import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, getParams } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';
import { requireStaff } from '@/lib/auth/session';

export const GET = apiHandler(async (req: NextRequest, ctx) => {
  await requireStaff(req);
  const { orderId } = await getParams(ctx);
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      payment: true,
      shipments: true,
      statusHistory: { orderBy: { createdAt: 'asc' } },
      user: { select: { id: true, name: true, email: true, phone: true } },
      notes: { orderBy: { createdAt: 'desc' }, include: { author: { select: { name: true } } } },
    },
  });
  if (!order) throw Errors.notFound('Order not found');
  return success(order, 'Order retrieved');
});
