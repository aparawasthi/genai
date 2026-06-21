# GenAI Practice Projects

Collection of standalone GenAI learning applications built with Next.js and PostgreSQL. Each project lives in its own folder with independent dependencies and environment setup. All apps default to port 3000, so run one at a time unless you specify a different port.

## Applications

### [Agent Assignment](./agent-assignment/)

Support ticket manager with credential-based auth (NextAuth). Includes an AI chat assistant that looks up ticket status by ID (e.g. `TKT-001`) using OpenAI tool calling. Built with Next.js, Prisma, PostgreSQL, and the Vercel AI SDK.

```bash
cd agent-assignment && pnpm install && pnpm dev
```

### [MCP Assignment](./mcp-assignment/)

HTTP Model Context Protocol server embedded in Next.js. Exposes a `check_availability` tool so MCP clients (e.g. Claude) can query personal calendar free/busy slots from PostgreSQL. Built with Next.js, Drizzle ORM, and `@modelcontextprotocol/sdk`.

```bash
cd mcp-assignment && pnpm install && pnpm dev
```

### [RAG Assignment](./rag-assignment/)

Upload PDF or text documents, chunk and embed them with OpenAI, then chat with streaming answers grounded in retrieved context via pgvector similarity search. Includes per-document conversation history. Built with Next.js, Drizzle ORM, pgvector, and the Vercel AI SDK.

```bash
cd rag-assignment && pnpm install && pnpm dev
```

## Notes

- Run one app at a time on port 3000, or use `pnpm dev -- -p 3001` to pick a different port.
- Each app expects its own PostgreSQL database. The RAG app also requires the pgvector extension.
