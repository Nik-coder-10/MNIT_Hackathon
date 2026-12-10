import { NextRequest } from 'next/server';
import { z } from 'zod';
import { RoleName } from '@prisma/client';
import { prisma } from '@/lib/db';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { Errors } from '@/lib/api/errors';
import { requireAdmin } from '@/lib/auth/session';
import { logAudit } from '@/services/audit.service';

const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().regex(/^[0-9+\-\s]{7,15}$/).optional().nullable(),
  role: z.nativeEnum(RoleName).optional(),
  isActive: z.boolean().optional(),
});

const selectUser = {
  id: true,
  name: true,
  email: true,
  phone: true,
  isActive: true,
  createdAt: true,
  role: { select: { name: true } },
} as const;

/**
 * Admin-only user update: role changes (CUSTOMER/ADMIN/SUPPORT_AGENT),
 * activation, name/phone. Self-lockout is refused: an admin cannot demote
 * or deactivate their own account. Every change is audit-logged.
 */
export const PATCH = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAdmin(req);
  const { id } = await getParams(ctx);
  const data = await parseBody(req, updateUserSchema);

  const target = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!target) throw Errors.notFound('User not found');

  const isSelf = target.id === auth.id;
  if (isSelf && data.role && data.role !== 'ADMIN') {
    throw Errors.badRequest('You cannot change your own role away from ADMIN');
  }
  if (isSelf && data.isActive === false) {
    throw Errors.badRequest('You cannot deactivate your own account');
  }

  const roleRecord =
    data.role && data.role !== target.role.name
      ? await prisma.role.findUnique({ where: { name: data.role } })
      : null;
  if (data.role && !roleRecord && data.role !== target.role.name) {
    throw Errors.badRequest(`Role ${data.role} is not configured`);
  }

  const user = await prisma.user.update({
    where: { id },
    data: {
      ...(data.name ? { name: data.name } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
      ...(roleRecord ? { roleId: roleRecord.id } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
    select: selectUser,
  });

  await logAudit({
    actor: auth,
    action: 'USER_UPDATED',
    entity: 'User',
    entityId: id,
    details: {
      changed: Object.keys(data),
      ...(data.role ? { role: { from: target.role.name, to: data.role } } : {}),
      ...(data.isActive !== undefined ? { isActive: { from: target.isActive, to: data.isActive } } : {}),
    },
    req,
  });
  return success(user, 'User updated');
});
