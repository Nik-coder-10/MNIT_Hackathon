import { NextRequest } from 'next/server';
import { apiHandler, parseBody, parseQuery } from '@/lib/api/handler';
import { created, success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { paginate } from '@/lib/utils';
import { listQuerySchema, ticketCreateSchema } from '@/lib/validations';
import { createTicket, listTickets } from '@/services/support.service';

export const POST = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const data = await parseBody(req, ticketCreateSchema);
  const ticket = await createTicket(auth.id, data.subject, data.description);
  return created(ticket, 'Support ticket created');
});

export const GET = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const q = parseQuery(req, listQuerySchema);
  const { skip, take, page, limit } = paginate(q.page, q.limit);
  const { tickets, total } = await listTickets(auth.id, { skip, take });
  return success(tickets, 'Support tickets retrieved', 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
});
