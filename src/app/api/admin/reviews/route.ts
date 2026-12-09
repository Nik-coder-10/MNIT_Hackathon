import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAdmin } from '@/lib/auth/session';

export const GET = apiHandler(async (req: NextRequest) => {
  await requireAdmin(req);
  const reviews = await prisma.productReview.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { user: { select: { name: true } }, product: { select: { name: true } } },
  });
  return success(reviews, 'Reviews retrieved');
});
