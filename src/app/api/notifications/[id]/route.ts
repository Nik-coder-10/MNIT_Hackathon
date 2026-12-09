import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';
import { requireAuth } from '@/lib/auth/session';

export const PATCH = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { id } = await getParams(ctx);
  const body = await parseBody(req, z.object({ isRead: z.boolean().default(true) }));
  const existing = await prisma.notification.findFirst({ where: { id, userId: auth.id } });
  if (!existing) throw Errors.notFound('Notification not found');
  const notification = await prisma.notification.update({ where: { id }, data: { isRead: body.isRead } });
  return success(notification, 'Notification updated');
});
