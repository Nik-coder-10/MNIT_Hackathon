import { NextRequest } from 'next/server';
import { apiHandler, parseBody } from '@/lib/api/handler';
import { created } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { cartAddSchema } from '@/lib/validations';
import { addItem } from '@/services/cart.service';

export const POST = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const data = await parseBody(req, cartAddSchema);
  const item = await addItem(auth.id, data.productId, data.quantity ?? 1);
  return created(item, 'Item added to cart');
});
