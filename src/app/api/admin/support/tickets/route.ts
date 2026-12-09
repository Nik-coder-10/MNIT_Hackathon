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
  status: z.enum(['OPEN', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'RESOLVED', 'CLOSED']).optional(),
});

export const GET = apiHandler(async (req: NextRequest) => {
  await requireStaff(req);
  const q = parseQuery(req, qSchema);
  const { skip, take, page, limit } = paginate(q.page, q.limit);
  const where: Prisma.SupportTicketWhereInput = q.status ? { status: q.status } : {};
  const [tickets, total] = await Promise.all([
    prisma.supportTicket.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true } },
        assignedTo: { select: { name: true } },
        _count: { select: { messages: true } },
      },
    }),
    prisma.supportTicket.count({ where }),
  ]);
  return success(tickets, 'Admin support tickets retrieved', 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
});
