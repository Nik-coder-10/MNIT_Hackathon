import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler } from '@/lib/api/handler';
import { success } from '@/lib/api/response';

export const GET = apiHandler(async (req: NextRequest) => {
  const q = new URL(req.url).searchParams.get('q')?.trim() ?? '';
  if (q.length < 2) return success([], 'Suggestions', 200);
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { brand: { contains: q, mode: 'insensitive' } },
      ],
    },
    take: 6,
    select: { id: true, name: true, slug: true, imageUrl: true, price: true, discountedPrice: true },
    orderBy: { name: 'asc' },
  });
  return success(products, 'Suggestions');
});
