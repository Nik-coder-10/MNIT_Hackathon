import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { apiHandler, parseQuery } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { paginate } from '@/lib/utils';
import { productQuerySchema } from '@/lib/validations';

export const GET = apiHandler(async (req: NextRequest) => {
  const q = parseQuery(req, productQuerySchema);
  const { skip, take, page, limit } = paginate(q.page, q.limit);

  const where: Prisma.ProductWhereInput = { isActive: true };
  if (q.search) {
    where.OR = [
      { name: { contains: q.search, mode: 'insensitive' } },
      { description: { contains: q.search, mode: 'insensitive' } },
      { brand: { contains: q.search, mode: 'insensitive' } },
      { sku: { contains: q.search, mode: 'insensitive' } },
    ];
  }
  if (q.category) where.category = { slug: q.category };
  if (q.brand) where.brand = { contains: q.brand, mode: 'insensitive' };
  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    where.price = {
      ...(q.minPrice !== undefined ? { gte: q.minPrice } : {}),
      ...(q.maxPrice !== undefined ? { lte: q.maxPrice } : {}),
    };
  }
  if (q.rating !== undefined) where.rating = { gte: q.rating };

  const sort = q.sort;
  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === 'price'
      ? { price: q.order }
      : sort === 'rating'
        ? { rating: q.order }
        : sort === 'name'
          ? { name: q.order }
          : { createdAt: q.order };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take,
      orderBy,
      include: {
        category: { select: { name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return success(products, 'Products retrieved', 200, {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});
