import { NextRequest } from 'next/server';
import { apiHandler, getParams } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { getTracking } from '@/services/order.service';

export const GET = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { orderId } = await getParams(ctx);
  const tracking = await getTracking(orderId, auth);
  return success(tracking, 'Tracking retrieved (simulated)');
});
