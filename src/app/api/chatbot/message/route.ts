import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler, parseBody } from '@/lib/api/handler';
import { success } from '@/lib/api/response';
import { getCurrentUser } from '@/lib/auth/session';
import { rateLimit } from '@/lib/api/rate-limit';
import { chatbotMessageSchema } from '@/lib/validations';
import { matchIntent } from '@/lib/chatbot/intents';

export const POST = apiHandler(async (req: NextRequest) => {
  rateLimit({ key: 'chatbot', limit: 30, windowMs: 60_000, req });
  const { message, sessionId } = await parseBody(req, chatbotMessageSchema);
  const intent = matchIntent(message);
  const user = await getCurrentUser(req).catch(() => null);

  try {
    await prisma.chatbotInteraction.create({
      data: {
        userId: user?.id ?? null,
        sessionId: sessionId ?? null,
        userMessage: message,
        botResponse: intent.response,
        intent: intent.name,
      },
    });
  } catch {
    // Interaction logging must never break the chat.
  }

  return success(
    { intent: intent.name, response: intent.response, quickReplies: intent.quickReplies },
    'Bot response',
  );
});
