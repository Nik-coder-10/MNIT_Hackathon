import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';
import { requireAdmin } from '@/lib/auth/session';
import { slugify } from '@/lib/utils';
import { productUpdateSchema } from '@/lib/validations';
import { logAudit } from '@/services/audit.service';

export const PATCH = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAdmin(req);
  const { id } = await getParams(ctx);
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Product not found');
  const data = await parseBody(req, productUpdateSchema);

  const product = await prisma.product.update({
    where: { id },
    data: {
      ...(data.name ? { name: data.name, slug: slugify(data.name) } : {}),
      ...(data.sku ? { sku: data.sku } : {}),
      ...(data.description ? { description: data.description } : {}),
      ...(data.categoryId ? { categoryId: data.categoryId } : {}),
      ...(data.brand ? { brand: data.brand } : {}),
      ...(data.price !== undefined ? { price: new Prisma.Decimal(data.price) } : {}),
      ...(data.discountedPrice !== undefined
        ? { discountedPrice: data.discountedPrice == null ? null : new Prisma.Decimal(data.discountedPrice) }
        : {}),
      ...(data.stockQuantity !== undefined ? { stockQuantity: data.stockQuantity } : {}),
      ...(data.imageUrl ? { imageUrl: data.imageUrl } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
    include: { category: true, images: true },
  });
  await logAudit({ actor: auth, action: 'PRODUCT_UPDATED', entity: 'Product', entityId: id, req });
  return success(product, 'Product updated');
});

/** Soft-delete: deactivate (orders keep their snapshots via OrderItem). */
export const DELETE = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAdmin(req);
  const { id } = await getParams(ctx);
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Product not found');
  const product = await prisma.product.update({ where: { id }, data: { isActive: false } });
  await logAudit({ actor: auth, action: 'PRODUCT_DEACTIVATED', entity: 'Product', entityId: id, req });
  return success(product, 'Product deactivated');
});
