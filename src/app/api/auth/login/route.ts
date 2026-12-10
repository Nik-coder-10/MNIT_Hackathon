import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';
import { verifyPassword } from '@/lib/auth/password';
import { signToken, TOKEN_COOKIE } from '@/lib/auth/jwt';
import { rateLimit } from '@/lib/api/rate-limit';
import { loginSchema } from '@/lib/validations';
import { logAudit } from '@/services/audit.service';

export const POST = apiHandler(async (req: NextRequest) => {
  rateLimit({ key: 'login', limit: 15, windowMs: 60_000, req });
  const { email, password } = await parseBody(req, loginSchema);

  const user = await prisma.user.findUnique({
    where: { email },
    include: { role: true },
  });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw Errors.unauthorized('Invalid email or password');
  }
  if (!user.isActive) throw Errors.forbidden('This account is disabled');

  await logAudit({
    actor: { id: user.id, name: user.name, email: user.email, role: user.role.name, isActive: user.isActive },
    action: 'LOGIN_SUCCESS',
    entity: 'User',
    entityId: user.id,
    details: { role: user.role.name },
    req,
  });

  const token = await signToken({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role.name,
  });
  const res = success(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role.name,
      token,
    },
    'Signed in successfully',
  );
  res.cookies.set(TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
  return res;
});
