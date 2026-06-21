import { ChatWindow } from "@/components/ChatWindow";

export default function ChatPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <h1 className="mb-6 text-xl font-semibold text-gray-900">Ticket Assistant</h1>
      <ChatWindow />
    </main>
  );
}
