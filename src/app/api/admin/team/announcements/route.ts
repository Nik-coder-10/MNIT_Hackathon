import { NextRequest } from 'next/server';
import { TeamMessageType } from '@prisma/client';
import { apiHandler, parseBody } from '@/lib/api/handler';
import { created } from '@/lib/api/response';
import { requireAdmin } from '@/lib/auth/session';
import { announcementSchema } from '@/lib/validations';
import { createMessage } from '@/services/team.service';

export const POST = apiHandler(async (req: NextRequest) => {
  const auth = await requireAdmin(req);
  const { title, body } = await parseBody(req, announcementSchema);
  const announcement = await createMessage(auth, body, title, TeamMessageType.ANNOUNCEMENT);
  return created(announcement, 'Announcement posted');
});
