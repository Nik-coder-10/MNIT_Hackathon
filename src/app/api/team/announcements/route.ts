import { NextRequest } from 'next/server';
import { TeamMessageType } from '@prisma/client';
import { apiHandler } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireStaff } from '@/lib/auth/session';
import { listMessages } from '@/services/team.service';

export const GET = apiHandler(async (req: NextRequest) => {
  await requireStaff(req);
  const announcements = await listMessages(TeamMessageType.ANNOUNCEMENT);
  return success(announcements, 'Announcements retrieved');
});
