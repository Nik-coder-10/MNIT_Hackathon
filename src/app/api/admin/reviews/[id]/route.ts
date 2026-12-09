import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';
import { requireAdmin } from '@/lib/auth/session';

export const PATCH = apiHandler(async (req: NextRequest, ctx) => {
  await requireAdmin(req);
  const { id } = await getParams(ctx);
  const { isApproved } = await parseBody(req, z.object({ isApproved: z.boolean() }));
  const existing = await prisma.productReview.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Review not found');
  const review = await prisma.productReview.update({ where: { id }, data: { isApproved } });
  if (isApproved) {
    const approved = await prisma.productReview.findMany({
      where: { productId: existing.productId, isApproved: true },
      select: { rating: true },
    });
    const avg = approved.length
      ? Math.round((approved.reduce((s, r) => s + r.rating, 0) / approved.length) * 10) / 10
      : 0;
    await prisma.product.update({
      where: { id: existing.productId },
      data: { rating: avg, reviewCount: approved.length },
    });
  }
  return success(review, 'Review moderation updated');
});
