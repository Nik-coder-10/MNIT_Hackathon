import { NextRequest } from 'next/server';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireStaff } from '@/lib/auth/session';
import { ticketUpdateSchema } from '@/lib/validations';
import { updateTicket } from '@/services/support.service';

export const PATCH = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireStaff(req);
  const { ticketId } = await getParams(ctx);
  const data = await parseBody(req, ticketUpdateSchema);
  const ticket = await updateTicket(ticketId, data, auth, req);
  return success(ticket, 'Support ticket updated');
});
