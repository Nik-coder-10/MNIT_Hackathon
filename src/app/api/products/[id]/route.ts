import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, getParams } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';

export const GET = apiHandler(async (_req: NextRequest, ctx) => {
  const { id } = await getParams(ctx);
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const product = await prisma.product.findFirst({
    where: isUuid ? { id } : { slug: id },
    include: {
      category: true,
      images: { orderBy: { sortOrder: 'asc' } },
      reviews: {
        where: { isApproved: true },
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: { user: { select: { name: true } } },
      },
    },
  });
  if (!product || !product.isActive) throw Errors.notFound('Product not found');
  return success(product, 'Product retrieved');
});
