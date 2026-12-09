import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { profileUpdateSchema } from '@/lib/validations';

export const GET = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const user = await prisma.user.findUnique({
    where: { id: auth.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      createdAt: true,
      role: { select: { name: true } },
    },
  });
  return success(user, 'Profile retrieved');
});

export const PATCH = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const data = await parseBody(req, profileUpdateSchema);
  const user = await prisma.user.update({
    where: { id: auth.id },
    data,
    select: { id: true, name: true, email: true, phone: true },
  });
  return success(user, 'Profile updated');
});
