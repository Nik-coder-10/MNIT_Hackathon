import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, getParams } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';

export const GET = apiHandler(async (_req: NextRequest, ctx) => {
  const { slug } = await getParams(ctx);
  const category = await prisma.category.findUnique({
    where: { slug },
    include: {
      products: {
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      },
    },
  });
  if (!category) throw Errors.notFound('Category not found');
  return success(category, 'Category retrieved');
});
