import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { clearCart, getCart, getOrCreateCart } from '@/services/cart.service';

export const GET = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const cart = await getCart(auth.id);
  return success(
    {
      id: cart.cart.id,
      items: cart.items,
      itemCount: cart.itemCount,
      totals: cart.totals,
    },
    'Cart retrieved',
  );
});

export const DELETE = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const cart = await getOrCreateCart(auth.id);
  await clearCart(prisma, cart.id);
  return success({ cleared: true }, 'Cart cleared');
});
