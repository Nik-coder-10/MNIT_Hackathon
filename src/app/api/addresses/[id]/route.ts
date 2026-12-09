import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';
import { requireAuth } from '@/lib/auth/session';
import { addressSchema } from '@/lib/validations';

export const PATCH = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { id } = await getParams(ctx);
  const existing = await prisma.address.findFirst({ where: { id, userId: auth.id } });
  if (!existing) throw Errors.notFound('Address not found');

  const data = await parseBody(req, addressSchema.partial());
  if (data.isDefault) {
    await prisma.address.updateMany({ where: { userId: auth.id }, data: { isDefault: false } });
  }
  const address = await prisma.address.update({ where: { id }, data });
  return success(address, 'Address updated');
});

export const DELETE = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { id } = await getParams(ctx);
  const existing = await prisma.address.findFirst({ where: { id, userId: auth.id } });
  if (!existing) throw Errors.notFound('Address not found');
  await prisma.address.delete({ where: { id } });
  return success({ removed: true }, 'Address removed');
});
