import { NextRequest } from 'next/server';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAdmin } from '@/lib/auth/session';
import { orderStatusSchema } from '@/lib/validations';
import { updateOrderStatus } from '@/services/order.service';

export const PATCH = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAdmin(req);
  const { orderId } = await getParams(ctx);
  const { status, note } = await parseBody(req, orderStatusSchema);
  const order = await updateOrderStatus(orderId, status, note, auth, req);
  return success(order, 'Order status updated');
});
