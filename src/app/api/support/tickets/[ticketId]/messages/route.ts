import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { created, success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { ticketMessageSchema } from '@/lib/validations';
import { addMessage, getTicket } from '@/services/support.service';

export const GET = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { ticketId } = await getParams(ctx);
  await getTicket(ticketId, auth); // ownership check
  const messages = await prisma.supportMessage.findMany({
    where: { ticketId },
    orderBy: { createdAt: 'asc' },
  });
  return success(messages, 'Messages retrieved');
});

export const POST = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { ticketId } = await getParams(ctx);
  const { body } = await parseBody(req, ticketMessageSchema);
  const message = await addMessage(ticketId, auth, body, req);
  return created(message, 'Message sent');
});
