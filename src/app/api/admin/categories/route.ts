import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, parseBody } from '@/lib/api/handler';
import { created, success } from '@/lib/api/response';
import { requireAdmin } from '@/lib/auth/session';
import { slugify } from '@/lib/utils';
import { categorySchema } from '@/lib/validations';

export const GET = apiHandler(async (req: NextRequest) => {
  await requireAdmin(req);
  const categories = await prisma.category.findMany({ orderBy: { name: 'asc' } });
  return success(categories, 'Admin categories retrieved');
});

export const POST = apiHandler(async (req: NextRequest) => {
  await requireAdmin(req);
  const data = await parseBody(req, categorySchema);
  const category = await prisma.category.create({
    data: { ...data, slug: data.slug ?? slugify(data.name) },
  });
  return created(category, 'Category created');
});
