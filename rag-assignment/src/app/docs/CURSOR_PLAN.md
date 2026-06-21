# RAG Chat Application — Implementation Plan

## Project overview
A Next.js application where users upload documents, select one from a list, and chat with it using natural language. Chat history is persisted per document session in PostgreSQL. Vector search is powered by pgvector. Streaming responses use the Vercel AI SDK.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) |
| AI SDK | Vercel AI SDK — `ai@6`, `@ai-sdk/openai@3`, `@ai-sdk/react@3` |
| LLM | OpenAI `gpt-4o` |
| Embeddings | OpenAI `text-embedding-3-small` |
| Database | PostgreSQL + `pgvector` extension |
| ORM | Drizzle ORM + `drizzle-kit` |
| File upload | Next.js built-in body handling (`request.formData()`) |
| PDF parsing | `pdf-parse@2` |
| Styling | Tailwind CSS v4 |

---

## Database schema

```sql
-- Enable pgvector
CREATE EXTENSION IF NOT EXISTS vector;

-- Uploaded documents
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  raw_content TEXT,
  user_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Chunked text with embeddings
CREATE TABLE chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding vector(1536),
  chunk_index INT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ON chunks USING ivfflat (embedding vector_cosine_ops);

-- Chat sessions per document
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Individual messages
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## Folder structure

```
src/
  app/
    page.tsx                    # Main chat UI — document selector + chat panel
    layout.tsx
    globals.css
    api/
      upload/
        route.ts                # POST: receive file, parse, chunk, embed, store
      documents/
        route.ts                # GET: list all documents
      chat/
        route.ts                # POST: RAG query + streamText response
      history/
        [conversationId]/
          route.ts              # GET: fetch message history for a conversation
      conversations/
        route.ts                # POST: create conversation, GET: list by document

  lib/
    db/
      index.ts                  # Drizzle client setup
      schema.ts                 # All table definitions
      migrations/               # SQL migration files (managed by drizzle-kit)
    ai/
      embed.ts                  # Wrapper for OpenAI embeddings API
      retrieve.ts               # Vector similarity search query
      chunk.ts                  # Text chunking logic
    parsers/
      pdf.ts                    # PDF → plain text (pdf-parse v2 workaround)
      txt.ts                    # Plain text passthrough

  components/
    DocumentSelector.tsx        # Sidebar list of uploaded documents
    ChatPanel.tsx               # Chat window using useChat
    MessageBubble.tsx           # Individual message display
    UploadZone.tsx              # Drag-and-drop file upload
    HistorySidebar.tsx          # Past conversations for selected document
```

---

## Implementation tasks

### Phase 1 — Database setup ✅

- [x] Provision a Postgres database (local at `localhost:5432/ragdb`)
- [x] Enable `pgvector` extension
- [x] Write and run the schema above
- [x] Set up Drizzle ORM with `drizzle-kit` for migrations
- [x] Add `DATABASE_URL` and `OPENAI_API_KEY` to `.env.local`

### Phase 2 — Document upload & ingestion pipeline ✅

**Goal:** User uploads a PDF or TXT → file is parsed → split into overlapping chunks → each chunk is embedded → chunks + embeddings stored in `chunks` table → document record stored in `documents` table.

- [x] Create `POST /api/upload` route
  - Accept `multipart/form-data` via `request.formData()`
  - Parse PDF with `pdf-parse`, TXT files directly
  - Store document metadata in `documents`
- [x] Implement chunking in `lib/ai/chunk.ts`
  - Chunk size: 2000 characters, overlap: 200 characters
- [x] Implement embedding in `lib/ai/embed.ts`
  - Uses `text-embedding-3-small` via AI SDK `embed()` / `embedMany()`
  - Returns `number[]` of length 1536
- [x] Batch-insert chunks + embeddings into `chunks` table
- [x] Create `GET /api/documents` to list all stored documents

### Phase 3 — Retrieval-augmented chat ✅

**Goal:** User asks a question → question is embedded → top-k similar chunks are fetched from Postgres → chunks are injected as context into the system prompt → LLM streams a response.

- [x] Implement vector search in `lib/ai/retrieve.ts`
  - Embeds the user query, runs `embedding <=> vector LIMIT 5`
  - Caps total context at 6000 characters
  - Returns "No relevant context found" fallback if empty
- [x] Create `POST /api/chat` route
  - Accepts `{ messages: UIMessage[], documentId, conversationId }`
  - Extracts text from the last user `UIMessage` via `parts[]` array
  - Retrieves top-5 chunks for that text
  - Loads full conversation history from DB (server-side, source of truth)
  - Converts `UIMessage[]` → model messages via `convertToModelMessages()`
  - Calls `streamText` with `gpt-4o`
  - Persists user + assistant messages in `onFinish`
  - Returns `result.toUIMessageStreamResponse()`

### Phase 4 — Conversation history ✅

- [x] `POST /api/conversations` — create new conversation for a document
- [x] `GET /api/conversations?documentId=...` — list past conversations
- [x] `GET /api/history/[conversationId]` — load messages as `UIMessage[]`
- [x] Messages persisted after every turn via `onFinish` in the chat route
- [x] History passed to `useChat` as `messages` prop (AI SDK v6 convention)

### Phase 5 — Frontend ✅

- [x] `DocumentSelector` — fetches `GET /api/documents`, highlights selection
- [x] `HistorySidebar` — lists past conversations, clicking one loads its history
- [x] `ChatPanel` — uses `useChat` with `DefaultChatTransport`, auto-scrolls, streaming state
- [x] `MessageBubble` — blue (user, right) / gray (assistant, left) bubbles
- [x] `UploadZone` — drag-and-drop, `.pdf`/`.txt` only, refreshes list on success

### Phase 6 — Polish & edge cases ✅

- [x] Loading state during upload and streaming ("Thinking…" indicator)
- [x] Empty retrieval fallback in system prompt ("No relevant document context was found")
- [x] Token budget: context capped at 6000 chars in `retrieve.ts`
- [x] Input disabled while streaming (`status === 'streaming' | 'submitted'`)
- [ ] Error boundaries for failed embedding / parse errors (not yet implemented)
- [ ] `onError` handler in `useChat` for stream failures (not yet implemented)

---

## Key patterns (AI SDK v6)

### Streaming chat route (`src/app/api/chat/route.ts`)
```ts
import { streamText, convertToModelMessages, UIMessage, TextUIPart } from 'ai';
import { openai } from '@ai-sdk/openai';

function extractText(msg: UIMessage): string {
  return msg.parts
    .filter((p): p is TextUIPart => p.type === 'text')
    .map((p) => p.text)
    .join(' ');
}

export async function POST(req: Request) {
  const { messages, documentId, conversationId } = await req.json();

  const userText = extractText([...messages].reverse().find(m => m.role === 'user')!);
  const context = await retrieveContext(userText, documentId);

  // Load history from DB — server is source of truth
  const persisted = await db.select().from(messagesTable)
    .where(eq(messagesTable.conversationId, conversationId))
    .orderBy(asc(messagesTable.createdAt));

  const historyUIMessages: UIMessage[] = persisted.map(m => ({
    id: m.id,
    role: m.role as 'user' | 'assistant' | 'system',
    parts: [{ type: 'text', text: m.content }],
  }));

  const modelMessages = await convertToModelMessages(
    historyUIMessages.length > 0 ? historyUIMessages : messages
  );

  const result = streamText({
    model: openai('gpt-4o'),
    system: `Answer using only this context:\n\n${context}`,
    messages: modelMessages,
    onFinish: async ({ text }) => {
      await db.insert(messagesTable).values([
        { conversationId, role: 'user', content: userText },
        { conversationId, role: 'assistant', content: text },
      ]);
    },
  });

  return result.toUIMessageStreamResponse(); // NOT toDataStreamResponse()
}
```

### Client chat component (`src/components/ChatPanel.tsx`)
```tsx
'use client';
import { useChat } from '@ai-sdk/react'; // NOT 'ai/react'
import { DefaultChatTransport } from 'ai';

export function ChatPanel({ documentId, conversationId, initialMessages }) {
  const [input, setInput] = useState('');

  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
      body: () => ({ documentId, conversationId }),
    }),
    messages: initialMessages, // prop is 'messages', not 'initialMessages'
  });

  const isStreaming = status === 'streaming' || status === 'submitted';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;
    sendMessage({ text: input }); // NOT handleSubmit(e)
    setInput('');
  };

  // ...
}
```

### PDF parser workaround (`src/lib/parsers/pdf.ts`)
```ts
// pdf-parse v2 does not export a proper ESM default — check typeof before assigning
const pdfParseModule = require('pdf-parse');
const pdfParse =
  typeof pdfParseModule === 'function' ? pdfParseModule :
  typeof pdfParseModule.default === 'function' ? pdfParseModule.default :
  pdfParseModule;
```

---

## Environment variables

```env
DATABASE_URL=postgresql://user:password@localhost:5432/ragdb
OPENAI_API_KEY=sk-...
```

---

## Notes on library versions

> **Important:** The installed versions have breaking changes versus the patterns commonly found in tutorials and AI-generated code.

| Library | Version | Key difference |
|---|---|---|
| `next` | 16.2.7 | Breaking changes from 14.x — read `node_modules/next/dist/docs/` |
| `ai` | 6.x | `UIMessage` with `parts[]`, `convertToModelMessages`, `toUIMessageStreamResponse` |
| `@ai-sdk/react` | 3.x | Separate package; `useChat` uses `transport`, `sendMessage`, `status` |
| `tailwindcss` | 4.x | No `tailwind.config.js`; configured via CSS `@import` |
| `pdf-parse` | 2.x | No proper ESM default export — use `typeof` check on `require()` result |
