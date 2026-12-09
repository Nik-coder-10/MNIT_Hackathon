import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireStaff } from '@/lib/auth/session';

export const GET = apiHandler(async (req: NextRequest) => {
  await requireStaff(req);
  const [
    totalUsers,
    totalProducts,
    totalOrders,
    pendingOrders,
    completedOrders,
    pendingRefunds,
    openComplaints,
    openTickets,
    revenueAgg,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.product.count({ where: { isActive: true } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: { in: ['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED'] } } }),
    prisma.order.count({ where: { status: 'DELIVERED' } }),
    prisma.refundRequest.count({ where: { status: { in: ['REQUESTED', 'UNDER_REVIEW'] } } }),
    prisma.complaint.count({ where: { status: { in: ['OPEN', 'ASSIGNED', 'IN_PROGRESS'] } } }),
    prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER'] } } }),
    prisma.order.aggregate({ _sum: { total: true } }),
  ]);
  return success(
    {
      totalUsers,
      totalProducts,
      totalOrders,
      pendingOrders,
      completedOrders,
      pendingRefunds,
      openComplaints,
      openTickets,
      revenue: revenueAgg._sum.total ? Number(revenueAgg._sum.total) : 0,
    },
    'Dashboard stats retrieved',
  );
});
