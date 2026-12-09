import { NextRequest } from 'next/server';
import { apiHandler, parseQuery } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { paginate } from '@/lib/utils';
import { orderQuerySchema } from '@/lib/validations';
import { listOrders } from '@/services/order.service';

export const GET = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const q = parseQuery(req, orderQuerySchema);
  const { skip, take, page, limit } = paginate(q.page, q.limit);
  const { orders, total } = await listOrders(auth.id, { skip, take, status: q.status });
  return success(orders, 'Orders retrieved', 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
});
