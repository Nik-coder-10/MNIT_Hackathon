import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { apiHandler, parseQuery } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireStaff } from '@/lib/auth/session';
import { paginate } from '@/lib/utils';
import { orderQuerySchema } from '@/lib/validations';

export const GET = apiHandler(async (req: NextRequest) => {
  await requireStaff(req);
  const q = parseQuery(req, orderQuerySchema);
  const { skip, take, page, limit } = paginate(q.page, q.limit);
  const where: Prisma.OrderWhereInput = {
    ...(q.status ? { status: q.status } : {}),
    ...(q.search
      ? {
          OR: [
            { orderNumber: { contains: q.search, mode: 'insensitive' } },
            { user: { email: { contains: q.search, mode: 'insensitive' } } },
            { user: { name: { contains: q.search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: { items: true, user: { select: { id: true, name: true, email: true } } },
    }),
    prisma.order.count({ where }),
  ]);
  return success(orders, 'Admin orders retrieved', 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
});
