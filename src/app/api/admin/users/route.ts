import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { apiHandler, parseQuery } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAdmin } from '@/lib/auth/session';
import { paginate } from '@/lib/utils';
import { listQuerySchema } from '@/lib/validations';

/** Admin-only user directory (never includes password hashes). */
export const GET = apiHandler(async (req: NextRequest) => {
  await requireAdmin(req);
  const q = parseQuery(req, listQuerySchema);
  const { skip, take, page, limit } = paginate(q.page, q.limit);
  const where: Prisma.UserWhereInput = q.search
    ? {
        OR: [
          { name: { contains: q.search, mode: 'insensitive' } },
          { email: { contains: q.search, mode: 'insensitive' } },
        ],
      }
    : {};
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
        role: { select: { name: true } },
        _count: { select: { orders: true, supportTickets: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);
  return success(users, 'Users retrieved', 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
});
