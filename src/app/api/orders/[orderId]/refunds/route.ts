import { NextRequest } from 'next/server';
import { apiHandler, getParams } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { getOrderRefunds } from '@/services/refund.service';

export const GET = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { orderId } = await getParams(ctx);
  const refunds = await getOrderRefunds(orderId, auth);
  return success(refunds, 'Order refunds retrieved');
});
