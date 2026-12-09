import { NextRequest } from 'next/server';
import { apiHandler, parseBody } from '@/lib/api/handler';
import { created } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { checkoutSchema } from '@/lib/validations';
import { createOrder } from '@/services/order.service';

export const POST = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const data = await parseBody(req, checkoutSchema);
  const order = await createOrder(auth.id, data.addressId, data.paymentMethod);
  return created(order, 'Order placed successfully');
});
