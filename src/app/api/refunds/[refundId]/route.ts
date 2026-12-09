import { NextRequest } from 'next/server';
import { apiHandler, getParams } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { getRefund } from '@/services/refund.service';

export const GET = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { refundId } = await getParams(ctx);
  const refund = await getRefund(refundId, auth);
  return success(refund, 'Refund retrieved');
});
