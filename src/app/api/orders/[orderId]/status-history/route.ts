import { NextRequest } from 'next/server';
import { apiHandler, getParams } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { getStatusHistory } from '@/services/order.service';

export const GET = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { orderId } = await getParams(ctx);
  const history = await getStatusHistory(orderId, auth);
  return success(history, 'Status history retrieved');
});
