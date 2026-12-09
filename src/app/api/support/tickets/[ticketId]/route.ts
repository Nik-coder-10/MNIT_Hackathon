import { NextRequest } from 'next/server';
import { apiHandler, getParams } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { getTicket } from '@/services/support.service';

export const GET = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { ticketId } = await getParams(ctx);
  const ticket = await getTicket(ticketId, auth);
  return success(ticket, 'Support ticket retrieved');
});
