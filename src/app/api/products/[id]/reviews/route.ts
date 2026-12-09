import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { created, success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';
import { requireAuth } from '@/lib/auth/session';
import { reviewSchema } from '@/lib/validations';

export const GET = apiHandler(async (_req: NextRequest, ctx) => {
  const { id: productId } = await getParams(ctx);
  const reviews = await prisma.productReview.findMany({
    where: { productId, isApproved: true },
    include: { user: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return success(reviews, 'Reviews retrieved');
});

export const POST = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { id: productId } = await getParams(ctx);
  const data = await parseBody(req, reviewSchema);
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw Errors.notFound('Product not found');

  const review = await prisma.productReview.upsert({
    where: { productId_userId: { productId, userId: auth.id } },
    create: { productId, userId: auth.id, ...data },
    update: data,
  });
  return created(review, 'Review submitted. It will appear after approval.');
});
