import { SenderType, TicketStatus, RoleName } from '@prisma/client';
import { prisma } from '@/lib/db';
import { Errors } from '@/lib/api/errors';
import { makeReference } from '@/lib/utils';
import { logAudit, notifyUser } from './audit.service';

type Actor = { id: string; role: RoleName; name?: string; email?: string };
type Req = Parameters<typeof logAudit>[0]['req'];

export async function createTicket(userId: string, subject: string, description: string) {
  return prisma.$transaction(async (tx) => {
    const ticket = await tx.supportTicket.create({
      data: {
        ticketNumber: makeReference('SV-TKT'),
        userId,
        subject,
        description,
        status: TicketStatus.OPEN,
        messages: {
          create: {
            senderId: userId,
            senderType: SenderType.CUSTOMER,
            body: description,
          },
        },
      },
    });
    await notifyUser({
      userId,
      title: 'Support ticket created',
      body: `Your ticket ${ticket.ticketNumber} has been received.`,
      type: 'SUPPORT',
      link: `/account/support/${ticket.id}`,
    });
    return ticket;
  });
}

export async function listTickets(userId: string, opts: { skip: number; take: number }) {
  const where = { userId };
  const [tickets, total] = await Promise.all([
    prisma.supportTicket.findMany({
      where,
      skip: opts.skip,
      take: opts.take,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.supportTicket.count({ where }),
  ]);
  return { tickets, total };
}

export async function getTicket(ticketId: string, user: { id: string; role: string }) {
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: ticketId },
    include: {
      messages: { orderBy: { createdAt: 'asc' } },
      assignedTo: { select: { id: true, name: true, email: true } },
    },
  });
  if (!ticket) throw Errors.notFound('Support ticket not found');
  if (ticket.userId !== user.id && user.role !== 'ADMIN' && user.role !== 'SUPPORT_AGENT') {
    throw Errors.forbidden();
  }
  return ticket;
}

export async function addMessage(
  ticketId: string,
  sender: Actor,
  body: string,
  req?: Req,
) {
  return prisma.$transaction(async (tx) => {
    const ticket = await tx.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw Errors.notFound('Support ticket not found');
    if (
      ticket.userId !== sender.id &&
      sender.role !== 'ADMIN' &&
      sender.role !== 'SUPPORT_AGENT'
    ) {
      throw Errors.forbidden();
    }
    if (ticket.status === TicketStatus.CLOSED || ticket.status === TicketStatus.RESOLVED) {
      throw Errors.conflict('This ticket is closed or resolved');
    }

    const isStaff = sender.role === 'ADMIN' || sender.role === 'SUPPORT_AGENT';
    const message = await tx.supportMessage.create({
      data: {
        ticketId,
        senderId: sender.id,
        senderType: isStaff ? SenderType.AGENT : SenderType.CUSTOMER,
        body,
      },
    });
    await tx.supportTicket.update({
      where: { id: ticketId },
      data: { status: isStaff ? TicketStatus.WAITING_FOR_CUSTOMER : TicketStatus.IN_PROGRESS },
    });
    const recipient = isStaff ? ticket.userId : (ticket.assignedToId ?? ticket.userId);
    await notifyUser({
      userId: recipient,
      title: 'New support message',
      body: `A new message was added to ticket ${ticket.ticketNumber}.`,
      type: 'SUPPORT',
      link: `/account/support/${ticketId}`,
    });
    await logAudit({
      actor: { ...sender, name: sender.name ?? '', email: sender.email ?? '', isActive: true },
      action: 'TICKET_MESSAGE_ADDED',
      entity: 'SupportTicket',
      entityId: ticketId,
      req,
    });
    return message;
  });
}

export async function updateTicket(
  ticketId: string,
  data: { status?: TicketStatus; assignedToId?: string | null },
  actor: Actor,
  req?: Req,
) {
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw Errors.notFound('Support ticket not found');
  if (data.assignedToId) {
    const agent = await prisma.user.findFirst({
      where: { id: data.assignedToId, role: { name: { in: ['ADMIN', 'SUPPORT_AGENT'] } } },
    });
    if (!agent) throw Errors.badRequest('Assigned user must be an admin or support agent');
  }
  const updated = await prisma.supportTicket.update({
    where: { id: ticketId },
    data: {
      ...(data.status ? { status: data.status } : {}),
      ...(data.assignedToId !== undefined ? { assignedToId: data.assignedToId } : {}),
    },
  });
  await logAudit({
    actor: { ...actor, name: actor.name ?? '', email: actor.email ?? '', isActive: true },
    action: 'TICKET_UPDATED',
    entity: 'SupportTicket',
    entityId: ticketId,
    details: data as Record<string, unknown>,
    req,
  });
  return updated;
}
