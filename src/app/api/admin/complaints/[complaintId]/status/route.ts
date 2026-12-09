import { NextRequest } from 'next/server';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { requireStaff } from '@/lib/auth/session';
import { complaintStatusSchema } from '@/lib/validations';
import { updateComplaintStatus } from '@/services/complaint.service';

export const PATCH = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireStaff(req);
  const { complaintId } = await getParams(ctx);
  const { status, note } = await parseBody(req, complaintStatusSchema);
  const complaint = await updateComplaintStatus(complaintId, status, note, auth, req);
  return success(complaint, 'Complaint status updated');
});
