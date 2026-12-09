import { NextRequest } from 'next/server';
import { apiHandler, getParams } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { getComplaint } from '@/services/complaint.service';

export const GET = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireAuth(req);
  const { complaintId } = await getParams(ctx);
  const complaint = await getComplaint(complaintId, auth);
  return success(complaint, 'Complaint retrieved');
});
