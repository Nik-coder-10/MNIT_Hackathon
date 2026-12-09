import { NextRequest } from 'next/server';
import { TeamMessageType } from '@prisma/client';
import { apiHandler, parseBody } from '@/lib/api/handler';
import { created, success } from '@/lib/api/response';
import { requireStaff } from '@/lib/auth/session';
import { teamMessageSchema } from '@/lib/validations';
import { createMessage, listMessages, markRead } from '@/services/team.service';

export const GET = apiHandler(async (req: NextRequest) => {
  await requireStaff(req);
  const messages = await listMessages(TeamMessageType.MESSAGE);
  return success(messages, 'Team messages retrieved');
});

export const POST = apiHandler(async (req: NextRequest) => {
  const auth = await requireStaff(req);
  const data = await parseBody(req, teamMessageSchema);
  const message = await createMessage(auth, data.body, data.title, TeamMessageType.MESSAGE);
  return created(message, 'Team message posted');
});

export const PATCH = apiHandler(async (req: NextRequest) => {
  const auth = await requireStaff(req);
  const result = await markRead(auth.id);
  return success(result, 'Messages marked as read');
});
