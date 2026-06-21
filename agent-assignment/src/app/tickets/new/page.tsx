import { TicketForm } from "@/components/TicketForm";

export default function NewTicketPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <h1 className="mb-6 text-xl font-semibold text-gray-900">New Ticket</h1>
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <TicketForm mode="create" />
      </div>
    </main>
  );
}
