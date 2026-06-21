import { generateText, stepCountIs } from "ai";
import { openai } from "@ai-sdk/openai";
import { getTicketStatusTool } from "@/lib/ai/tools";

const TICKET_ID_PATTERN = /TKT-\d+/i;

export async function POST(request: Request) {
  const { message } = await request.json();

  if (typeof message !== "string" || !TICKET_ID_PATTERN.test(message)) {
    return Response.json({
      reply:
        "I can only help with questions about specific tickets. Please include a ticket ID like TKT-001 in your message.",
    });
  }

  const result = await generateText({
    model: openai("gpt-4o-mini"),
    tools: { get_ticket_status: getTicketStatusTool },
    stopWhen: stepCountIs(5),
    prompt: `You are a helpful support assistant. The user asked: "${message}". Use the get_ticket_status tool to look up any ticket ID mentioned and answer based on the tool result. If the tool reports the ticket was not found, politely tell the user the ticket does not exist.`,
  });

  return Response.json({ reply: result.text });
}
