import { NextRequest } from 'next/server';
import { apiHandler, getParams, parseBody } from '@/lib/api/handler';
import { created, success } from '@/lib/api/response';
import { requireStaff } from '@/lib/auth/session';
import { noteSchema } from '@/lib/validations';
import { addOrderNote, listOrderNotes } from '@/services/team.service';

export const GET = apiHandler(async (req: NextRequest, ctx) => {
  await requireStaff(req);
  const { orderId } = await getParams(ctx);
  const notes = await listOrderNotes(orderId);
  return success(notes, 'Internal order notes retrieved');
});

export const POST = apiHandler(async (req: NextRequest, ctx) => {
  const auth = await requireStaff(req);
  const { orderId } = await getParams(ctx);
  const { body } = await parseBody(req, noteSchema);
  const note = await addOrderNote(orderId, auth, body, req);
  return created(note, 'Internal note added');
});
