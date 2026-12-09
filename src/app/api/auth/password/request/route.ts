import { NextRequest } from 'next/server';
import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '@/lib/db';
import { apiHandler, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { rateLimit } from '@/lib/api/rate-limit';
import { passwordResetRequestSchema } from '@/lib/validations';

const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

export const POST = apiHandler(async (req: NextRequest) => {
  rateLimit({ key: 'password-reset', limit: 5, windowMs: 600_000, req });
  const { email } = await parseBody(req, passwordResetRequestSchema);
  const user = await prisma.user.findUnique({ where: { email } });

  // Always return the same message to avoid account enumeration.
  if (user) {
    const token = randomBytes(32).toString('hex');
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token: hashToken(token),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    // No email provider is configured in this open-source demo, so outside
    // production the token is returned in the response to keep the flow
    // testable. In production the token is NEVER exposed via the API — it
    // must be delivered through a real mailer (see docs/DEPLOYMENT.md).
    if (process.env.NODE_ENV !== 'production') {
      return success(
        { demoToken: token, note: 'No email is sent in this demo. Use this token within 1 hour.' },
        'If the account exists, a password reset token has been generated',
      );
    }
    return success(
      null,
      'If the account exists, a password reset token has been generated',
    );
  }
  return success(null, 'If the account exists, a password reset token has been generated');
});
