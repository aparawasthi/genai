"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { generateTicketId } from "@/lib/tickets/generate-id";

const ticketSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1),
  status: z.enum(["open", "in_progress", "resolved", "closed"]),
  priority: z.enum(["low", "medium", "high", "critical"]),
});

function parseTicketForm(formData: FormData) {
  return ticketSchema.parse({
    title: formData.get("title"),
    description: formData.get("description"),
    status: formData.get("status"),
    priority: formData.get("priority"),
  });
}

export async function createTicket(formData: FormData) {
  const data = parseTicketForm(formData);

  const id = await prisma.$transaction(async (tx) => {
    const ticketId = await generateTicketId(tx);
    await tx.ticket.create({ data: { id: ticketId, ...data } });
    return ticketId;
  });

  revalidatePath("/tickets");
  redirect(`/tickets/${id}`);
}

export async function updateTicket(id: string, formData: FormData) {
  const data = parseTicketForm(formData);

  await prisma.ticket.update({ where: { id }, data });

  revalidatePath("/tickets");
  revalidatePath(`/tickets/${id}`);
  redirect(`/tickets/${id}`);
}
