import { NextRequest } from 'next/server';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { cancelOrderSchema } from '@/lib/validations';
import { cancelOrder } from '@/services/order.service';

export const POST = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { orderId } = await getParams(ctx);
  const { reason } = await parseBody(req, cancelOrderSchema);
  const order = await cancelOrder(orderId, reason, auth, req);
  return success(order, 'Order cancelled. Inventory has been restored where applicable.');
});
