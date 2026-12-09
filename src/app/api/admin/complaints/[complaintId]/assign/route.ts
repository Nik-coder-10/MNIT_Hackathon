import { NextRequest } from 'next/server';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireStaff } from '@/lib/auth/session';
import { complaintAssignSchema } from '@/lib/validations';
import { assignComplaint } from '@/services/complaint.service';

export const PATCH = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireStaff(req);
  const { complaintId } = await getParams(ctx);
  const { assignedToId } = await parseBody(req, complaintAssignSchema);
  const complaint = await assignComplaint(complaintId, assignedToId, auth, req);
  return success(complaint, 'Complaint assigned');
});
