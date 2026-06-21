import { tool } from "ai";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";

export const getTicketStatusTool = tool({
  description:
    "Fetch the current status, priority, title, and description of a ticket by its ticket ID (format TKT-XXX).",
  inputSchema: z.object({
    ticketId: z.string().describe("The ticket ID, e.g. TKT-001"),
  }),
  execute: async ({ ticketId }) => {
    const normalizedId = ticketId.toUpperCase();
    const ticket = await prisma.ticket.findUnique({ where: { id: normalizedId } });

    if (!ticket) {
      return { found: false, message: `No ticket found with ID ${normalizedId}.` };
    }

    return {
      found: true,
      id: ticket.id,
      title: ticket.title,
      status: ticket.status,
      priority: ticket.priority,
      description: ticket.description,
    };
  },
});
