import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { apiHandler, parseBody, parseQuery } from '@/lib/api/handler';
import { created, success } from '@/lib/api/response';
import { requireAdmin } from '@/lib/auth/session';
import { paginate, slugify } from '@/lib/utils';
import { listQuerySchema, productCreateSchema } from '@/lib/validations';

/** Admin product list (includes inactive). */
export const GET = apiHandler(async (req: NextRequest) => {
  await requireAdmin(req);
  const q = parseQuery(req, listQuerySchema);
  const { skip, take, page, limit } = paginate(q.page, q.limit);
  const where: Prisma.ProductWhereInput = q.search
    ? {
        OR: [
          { name: { contains: q.search, mode: 'insensitive' } },
          { sku: { contains: q.search, mode: 'insensitive' } },
          { brand: { contains: q.search, mode: 'insensitive' } },
        ],
      }
    : {};
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: { category: { select: { name: true, slug: true } } },
    }),
    prisma.product.count({ where }),
  ]);
  return success(products, 'Admin products retrieved', 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
});

export const POST = apiHandler(async (req: NextRequest) => {
  await requireAdmin(req);
  const data = await parseBody(req, productCreateSchema);
  const slug = slugify(data.name);
  const product = await prisma.product.create({
    data: {
      name: data.name,
      slug,
      sku: data.sku,
      description: data.description,
      categoryId: data.categoryId,
      brand: data.brand,
      price: new Prisma.Decimal(data.price),
      discountedPrice:
        data.discountedPrice == null ? null : new Prisma.Decimal(data.discountedPrice),
      stockQuantity: data.stockQuantity,
      imageUrl: data.imageUrl,
      isActive: data.isActive,
      images: data.images?.length
        ? { create: data.images.map((url, i) => ({ url, sortOrder: i + 1 })) }
        : undefined,
    },
    include: { category: true, images: true },
  });
  return created(product, 'Product created');
});
