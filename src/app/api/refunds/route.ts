import { NextRequest } from 'next/server';
import { apiHandler, parseBody, parseQuery } from '@/lib/api/handler';
import { created, success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { paginate } from '@/lib/utils';
import { listQuerySchema, refundCreateSchema } from '@/lib/validations';
import { createRefund, listRefunds } from '@/services/refund.service';

export const POST = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const data = await parseBody(req, refundCreateSchema);
  const refund = await createRefund(auth.id, data.orderId, data.reason, data.evidenceUrl);
  return created(refund, 'Refund request submitted');
});

export const GET = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const q = parseQuery(req, listQuerySchema);
  const { skip, take, page, limit } = paginate(q.page, q.limit);
  const { refunds, total } = await listRefunds(auth.id, { skip, take });
  return success(refunds, 'Refunds retrieved', 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
});
