import type { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import type { AuthUser } from '@/lib/auth/session';

export async function logAudit(opts: {
  actor?: AuthUser | null;
  action: string;
  entity: string;
  entityId?: string;
  details?: Record<string, unknown>;
  req?: NextRequest;
}) {
  const ip = opts.req?.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  try {
    await prisma.auditLog.create({
      data: {
        actorId: opts.actor?.id ?? null,
        action: opts.action,
        entity: opts.entity,
        entityId: opts.entityId ?? null,
        details: (opts.details as object) ?? undefined,
        ipAddress: ip ?? null,
      },
    });
  } catch (error) {
    // Auditing must never break the primary operation, but must be visible.
    console.error('[audit] failed to write audit log', error);
  }
}

export async function notifyUser(opts: {
  userId: string;
  title: string;
  body: string;
  type?: string;
  link?: string;
}) {
  try {
    await prisma.notification.create({
      data: {
        userId: opts.userId,
        title: opts.title,
        body: opts.body,
        type: opts.type ?? 'GENERAL',
        link: opts.link ?? null,
      },
    });
  } catch (error) {
    console.error('[notify] failed to create notification', error);
  }
}
