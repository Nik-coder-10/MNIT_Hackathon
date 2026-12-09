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
  status: z.enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
});

export const GET = apiHandler(async (req: NextRequest) => {
  await requireStaff(req);
  const q = parseQuery(req, qSchema);
  const { skip, take, page, limit } = paginate(q.page, q.limit);
  const where: Prisma.ComplaintWhereInput = q.status ? { status: q.status } : {};
  const [complaints, total] = await Promise.all([
    prisma.complaint.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true } },
        assignedTo: { select: { name: true, email: true } },
        order: { select: { orderNumber: true } },
      },
    }),
    prisma.complaint.count({ where }),
  ]);
  return success(complaints, 'Admin complaints retrieved', 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
});
