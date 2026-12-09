import { TeamMessageType, RoleName } from '@prisma/client';
import { prisma } from '@/lib/db';
import { Errors } from '@/lib/api/errors';
import { logAudit } from './audit.service';

type Actor = { id: string; role: RoleName; name?: string; email?: string };

export async function listMessages(type?: TeamMessageType) {
  return prisma.teamMessage.findMany({
    where: type ? { type } : undefined,
    include: { sender: { select: { id: true, name: true, role: { select: { name: true } } } } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
}

export async function createMessage(
  actor: Actor,
  body: string,
  title?: string,
  type: TeamMessageType = TeamMessageType.MESSAGE,
) {
  const message = await prisma.teamMessage.create({
    data: {
      senderId: actor.id,
      body,
      title,
      type,
      readByUserIds: [actor.id],
    },
    include: { sender: { select: { id: true, name: true } } },
  });
  await logAudit({
    actor: { ...actor, name: actor.name ?? '', email: actor.email ?? '', isActive: true },
    action: type === TeamMessageType.ANNOUNCEMENT ? 'ANNOUNCEMENT_CREATED' : 'TEAM_MESSAGE_CREATED',
    entity: 'TeamMessage',
    entityId: message.id,
  });
  return message;
}

export async function markRead(userId: string, messageIds?: string[]) {
  const messages = await prisma.teamMessage.findMany({
    where: messageIds?.length ? { id: { in: messageIds } } : undefined,
    select: { id: true, readByUserIds: true },
  });
  for (const m of messages) {
    if (!m.readByUserIds.includes(userId)) {
      await prisma.teamMessage.update({
        where: { id: m.id },
        data: { readByUserIds: { push: userId } },
      });
    }
  }
  return { marked: messages.length };
}

export async function addOrderNote(
  orderId: string,
  actor: Actor,
  body: string,
  req?: Parameters<typeof logAudit>[0]['req'],
) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw Errors.notFound('Order not found');
  const note = await prisma.orderNote.create({
    data: { orderId, authorId: actor.id, body },
    include: { author: { select: { id: true, name: true, role: { select: { name: true } } } } },
  });
  await logAudit({
    actor: { ...actor, name: actor.name ?? '', email: actor.email ?? '', isActive: true },
    action: 'ORDER_NOTE_ADDED',
    entity: 'Order',
    entityId: orderId,
    req,
  });
  return note;
}

export async function listOrderNotes(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw Errors.notFound('Order not found');
  return prisma.orderNote.findMany({
    where: { orderId },
    include: { author: { select: { id: true, name: true, role: { select: { name: true } } } } },
    orderBy: { createdAt: 'desc' },
  });
}
