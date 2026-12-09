import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';

export const GET = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const notifications = await prisma.notification.findMany({
    where: { userId: auth.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  return success(notifications, 'Notifications retrieved');
});
