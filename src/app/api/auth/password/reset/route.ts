import { NextRequest } from 'next/server';
import { createHash } from 'node:crypto';
import { prisma } from '@/lib/db';
import { apiHandler, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';
import { hashPassword } from '@/lib/auth/password';
import { rateLimit } from '@/lib/api/rate-limit';
import { passwordResetSchema } from '@/lib/validations';

export const POST = apiHandler(async (req: NextRequest) => {
  rateLimit({ key: 'password-reset', limit: 10, windowMs: 600_000, req });
  const { token, password } = await parseBody(req, passwordResetSchema);
  const hashed = createHash('sha256').update(token).digest('hex');

  const record = await prisma.passwordResetToken.findUnique({ where: { token: hashed } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw Errors.badRequest('This reset token is invalid or has expired');
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash: await hashPassword(password) },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);
  return success(null, 'Password reset successfully. You can now sign in.');
});
