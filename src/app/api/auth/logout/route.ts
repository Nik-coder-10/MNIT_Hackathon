import { NextRequest } from 'next/server';
import { apiHandler } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { TOKEN_COOKIE } from '@/lib/auth/jwt';

export const POST = apiHandler(async (_req: NextRequest) => {
  const res = success({ signedOut: true }, 'Signed out successfully');
  res.cookies.set(TOKEN_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
});
