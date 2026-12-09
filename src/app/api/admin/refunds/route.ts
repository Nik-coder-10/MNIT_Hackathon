import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { apiHandler, parseQuery } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireStaff } from '@/lib/auth/session';
import { paginate } from '@/lib/utils';
import { z } from 'zod';

const qSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['REQUESTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'PROCESSING', 'COMPLETED']).optional(),
});

export const GET = apiHandler(async (req: NextRequest) => {
  await requireStaff(req);
  const q = parseQuery(req, qSchema);
  const { skip, take, page, limit } = paginate(q.page, q.limit);
  const where: Prisma.RefundRequestWhereInput = q.status ? { status: q.status } : {};
  const [refunds, total] = await Promise.all([
    prisma.refundRequest.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        order: { select: { orderNumber: true } },
        user: { select: { name: true, email: true } },
      },
    }),
    prisma.refundRequest.count({ where }),
  ]);
  return success(refunds, 'Admin refunds retrieved', 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
});
