import { NextRequest } from 'next/server';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { cartUpdateSchema } from '@/lib/validations';
import { removeItem, updateItem } from '@/services/cart.service';

export const PATCH = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { productId } = await getParams(ctx);
  const { quantity } = await parseBody(req, cartUpdateSchema);
  const item = await updateItem(auth.id, productId, quantity);
  return success(item, 'Cart quantity updated');
});

export const DELETE = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { productId } = await getParams(ctx);
  const result = await removeItem(auth.id, productId);
  return success(result, 'Item removed from cart');
});
