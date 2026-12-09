import { NextRequest } from 'next/server';
import { apiHandler } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { INTENTS } from '@/lib/chatbot/intents';

export const GET = apiHandler(async (_req: NextRequest) => {
  return success(
    INTENTS.map((i) => ({ name: i.name, quickReplies: i.quickReplies })),
    'Chatbot intents',
  );
});
