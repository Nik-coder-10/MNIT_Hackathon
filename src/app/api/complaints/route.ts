import { NextRequest } from 'next/server';
import { apiHandler, parseBody, parseQuery } from '@/lib/api/handler';
import { created, success } from '@/lib/api/response';
import { requireAuth } from '@/lib/auth/session';
import { paginate } from '@/lib/utils';
import { complaintCreateSchema, listQuerySchema } from '@/lib/validations';
import { createComplaint, listComplaints } from '@/services/complaint.service';

export const POST = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const data = await parseBody(req, complaintCreateSchema);
  const complaint = await createComplaint(auth.id, data.orderId, data.category, data.description);
  return created(complaint, 'Complaint registered');
});

export const GET = apiHandler(async (req: NextRequest) => {
  const auth = await requireAuth(req);
  const q = parseQuery(req, listQuerySchema);
  const { skip, take, page, limit } = paginate(q.page, q.limit);
  const { complaints, total } = await listComplaints(auth.id, { skip, take });
  return success(complaints, 'Complaints retrieved', 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
});
