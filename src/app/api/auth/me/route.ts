import { NextRequest } from 'next/server';
import { apiHandler } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';

export const GET = apiHandler(async (req: NextRequest) => {
  const user = await requireAuth(req);
  return success(user, 'Current user');
});
