import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, parseBody } from '@/lib/api/handler';
import { created, success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { addressSchema } from '@/lib/validations';

export const GET = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const addresses = await prisma.address.findMany({
    where: { userId: auth.id },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
  return success(addresses, 'Addresses retrieved');
});

export const POST = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const data = await parseBody(req, addressSchema);
  if (data.isDefault) {
    await prisma.address.updateMany({ where: { userId: auth.id }, data: { isDefault: false } });
  }
  const address = await prisma.address.create({ data: { ...data, userId: auth.id } });
  return created(address, 'Address added');
});
