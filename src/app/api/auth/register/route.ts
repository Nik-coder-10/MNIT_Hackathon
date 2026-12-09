import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, parseBody } from '@/lib/api/handler';
import { created } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';
import { hashPassword } from '@/lib/auth/password';
import { signToken, TOKEN_COOKIE } from '@/lib/auth/jwt';
import { rateLimit } from '@/lib/api/rate-limit';
import { registerSchema } from '@/lib/validations';
import { logAudit } from '@/services/audit.service';

export const POST = apiHandler(async (req: NextRequest) => {
  rateLimit({ key: 'register', limit: 10, windowMs: 60_000, req });
  const data = await parseBody(req, registerSchema);

  const exists = await prisma.user.findUnique({ where: { email: data.email } });
  if (exists) throw Errors.conflict('An account with this email already exists');

  const role = await prisma.role.findUnique({ where: { name: 'CUSTOMER' } });
  if (!role) throw Errors.internal('Default role is not configured');

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      passwordHash: await hashPassword(data.password),
      roleId: role.id,
    },
    include: { role: true },
  });

  const token = await signToken({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role.name,
  });
  const res = created(
    { id: user.id, name: user.name, email: user.email, role: user.role.name },
    'Account created successfully',
  );
  res.cookies.set(TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
  await prisma.cart.create({ data: { userId: user.id } });
  await logAudit({ action: 'USER_REGISTERED', entity: 'User', entityId: user.id, req });
  return res;
});
