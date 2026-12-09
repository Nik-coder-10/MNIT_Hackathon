import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireStaff } from '@/lib/auth/session';

/** Staff directory used for assignment dropdowns (name/email/role only). */
export const GET = apiHandler(async (req: NextRequest) => {
  await requireStaff(req);
  const staff = await prisma.user.findMany({
    where: { isActive: true, role: { name: { in: ['ADMIN', 'SUPPORT_AGENT'] } } },
    select: { id: true, name: true, email: true, role: { select: { name: true } } },
    orderBy: { name: 'asc' },
  });
  return success(staff, 'Staff retrieved');
});
