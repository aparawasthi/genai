import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { TicketForm } from "@/components/TicketForm";

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ticket = await prisma.ticket.findUnique({ where: { id } });

  if (!ticket) notFound();

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <h1 className="mb-6 text-xl font-semibold text-gray-900">{ticket.id}</h1>
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <TicketForm mode="edit" ticket={ticket} />
      </div>
    </main>
  );
}
