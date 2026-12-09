import { NextRequest } from 'next/server';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAdmin } from '@/lib/auth/session';
import { refundStatusSchema } from '@/lib/validations';
import { updateRefundStatus } from '@/services/refund.service';

export const PATCH = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAdmin(req);
  const { refundId } = await getParams(ctx);
  const { status, note, paymentReference } = await parseBody(req, refundStatusSchema);
  const refund = await updateRefundStatus(refundId, status, note, paymentReference, auth, req);
  return success(refund, 'Refund status updated (simulated workflow)');
});
