import { NextRequest } from 'next/server';
import { streamText, convertToModelMessages, UIMessage, TextUIPart } from 'ai';
import { openai } from '@ai-sdk/openai';
import { db } from '@/lib/db';
import { messages } from '@/lib/db/schema';
import { eq, asc } from 'drizzle-orm';
import { retrieveContext } from '@/lib/ai/retrieve';

function extractText(msg: UIMessage): string {
  if (!Array.isArray(msg.parts)) return '';
  return msg.parts
    .filter((p): p is TextUIPart => p.type === 'text')
    .map((p) => p.text)
    .join(' ');
}

export async function POST(req: NextRequest): Promise<Response> {
  const {
    messages: uiMessages,
    documentId,
    conversationId,
  }: { messages: UIMessage[]; documentId: string; conversationId: string } =
    await req.json();

  if (!documentId || !conversationId) {
    return new Response(
      JSON.stringify({ error: 'documentId and conversationId are required' }),
      { status: 400 },
    );
  }

  const lastUserMessage = [...uiMessages].reverse().find((m) => m.role === 'user');

  if (!lastUserMessage) {
    return new Response(JSON.stringify({ error: 'No user message found' }), {
      status: 400,
    });
  }

  const userText = extractText(lastUserMessage);

  // Retrieve relevant chunks from the document via vector similarity search
  const context = await retrieveContext(userText, documentId);

  const systemPrompt =
    context.length > 0
      ? `You are a helpful assistant. Answer questions based only on the following context:\n<context>\n${context}\n</context>`
      : 'You are a helpful assistant. No relevant document context was found for this question.';

  // Load persisted history from DB — server is source of truth
  const persistedMessages = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt));

  const historyUIMessages: UIMessage[] = persistedMessages.map((m) => ({
    id: m.id,
    role: m.role as 'user' | 'assistant' | 'system',
    parts: [{ type: 'text' as const, text: m.content }],
  }));

  const allMessages = historyUIMessages.length > 0 ? historyUIMessages : uiMessages;
  const modelMessages = await convertToModelMessages(allMessages);

  const result = streamText({
    model: openai('gpt-4o'),
    system: systemPrompt,
    messages: modelMessages,
    onFinish: async ({ text }) => {
      try {
        await db.insert(messages).values([
          { conversationId, role: 'user', content: userText },
          { conversationId, role: 'assistant', content: text },
        ]);
      } catch (err) {
        console.error('[chat] Failed to persist messages:', err);
      }
    },
  });

  return result.toUIMessageStreamResponse();
}
