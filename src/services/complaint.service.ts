import { ComplaintStatus, RoleName } from '@prisma/client';
import { prisma } from '@/lib/db';
import { Errors } from '@/lib/api/errors';
import { makeReference } from '@/lib/utils';
import { logAudit, notifyUser } from './audit.service';

type Actor = { id: string; role: RoleName; name?: string; email?: string };
type Req = Parameters<typeof logAudit>[0]['req'];

export async function createComplaint(
  userId: string,
  orderId: string | undefined,
  category: Parameters<typeof prisma.complaint.create>[0]['data']['category'],
  description: string,
) {
  return prisma.$transaction(async (tx) => {
    if (orderId) {
      const order = await tx.order.findFirst({ where: { id: orderId, userId } });
      if (!order) throw Errors.notFound('Order not found');
    }
    const complaint = await tx.complaint.create({
      data: {
        complaintNumber: makeReference('SV-CMP'),
        userId,
        orderId,
        category,
        description,
        status: ComplaintStatus.OPEN,
        history: { create: { fromStatus: null, toStatus: ComplaintStatus.OPEN } },
      },
      include: { history: true },
    });
    await notifyUser({
      userId,
      title: 'Complaint registered',
      body: `We received your complaint ${complaint.complaintNumber}.`,
      type: 'COMPLAINT',
      link: '/account/complaints',
    });
    return complaint;
  });
}

export async function listComplaints(userId: string, opts: { skip: number; take: number }) {
  const where = { userId };
  const [complaints, total] = await Promise.all([
    prisma.complaint.findMany({
      where,
      skip: opts.skip,
      take: opts.take,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.complaint.count({ where }),
  ]);
  return { complaints, total };
}

export async function getComplaint(complaintId: string, user: { id: string; role: string }) {
  const complaint = await prisma.complaint.findUnique({
    where: { id: complaintId },
    include: { history: { orderBy: { createdAt: 'asc' } }, order: true },
  });
  if (!complaint) throw Errors.notFound('Complaint not found');
  if (complaint.userId !== user.id && user.role !== 'ADMIN' && user.role !== 'SUPPORT_AGENT') {
    throw Errors.forbidden();
  }
  return complaint;
}

export async function updateComplaintStatus(
  complaintId: string,
  status: ComplaintStatus,
  note: string | undefined,
  actor: Actor,
  req?: Req,
) {
  return prisma.$transaction(async (tx) => {
    const complaint = await tx.complaint.findUnique({ where: { id: complaintId } });
    if (!complaint) throw Errors.notFound('Complaint not found');
    if (complaint.status === status) throw Errors.badRequest('Complaint already has this status');

    const updated = await tx.complaint.update({
      where: { id: complaintId },
      data: { status, adminNote: note ?? complaint.adminNote },
    });
    await tx.complaintHistory.create({
      data: {
        complaintId,
        fromStatus: complaint.status,
        toStatus: status,
        note,
        changedBy: actor.id,
      },
    });
    await notifyUser({
      userId: complaint.userId,
      title: 'Complaint updated',
      body: `Complaint ${complaint.complaintNumber} is now ${status.toLowerCase()}.`,
      type: 'COMPLAINT',
      link: '/account/complaints',
    });
    await logAudit({
      actor: { ...actor, name: actor.name ?? '', email: actor.email ?? '', isActive: true },
      action: 'COMPLAINT_STATUS_UPDATED',
      entity: 'Complaint',
      entityId: complaintId,
      details: { from: complaint.status, to: status },
      req,
    });
    return updated;
  });
}

export async function assignComplaint(complaintId: string, assignedToId: string | null, actor: Actor, req?: Req) {
  const complaint = await prisma.complaint.findUnique({ where: { id: complaintId } });
  if (!complaint) throw Errors.notFound('Complaint not found');
  if (assignedToId) {
    const agent = await prisma.user.findFirst({
      where: { id: assignedToId, role: { name: { in: ['ADMIN', 'SUPPORT_AGENT'] } } },
    });
    if (!agent) throw Errors.badRequest('Assigned user must be an admin or support agent');
  }
  const updated = await prisma.complaint.update({
    where: { id: complaintId },
    data: {
      assignedToId,
      status: assignedToId ? ComplaintStatus.ASSIGNED : ComplaintStatus.OPEN,
    },
  });
  await logAudit({
    actor: { ...actor, name: actor.name ?? '', email: actor.email ?? '', isActive: true },
    action: 'COMPLAINT_ASSIGNED',
    entity: 'Complaint',
    entityId: complaintId,
    details: { assignedToId },
    req,
  });
  return updated;
}
