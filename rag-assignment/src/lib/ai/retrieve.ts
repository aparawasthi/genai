import { sql } from 'drizzle-orm';
import { db } from '../db';
import { embed } from './embed';

const MAX_CONTEXT_CHARS = 6000;
const TOP_K = 5;

export async function retrieveContext(
  query: string,
  documentId: string,
): Promise<string> {
  const queryEmbedding = await embed(query);
  const vectorLiteral = `[${queryEmbedding.join(',')}]`;

  const rows = await db.execute<{ content: string }>(sql`
    SELECT content
    FROM chunks
    WHERE document_id = ${documentId}::uuid
    ORDER BY embedding <=> ${vectorLiteral}::vector
    LIMIT ${TOP_K}
  `);

  const results: { content: string }[] = Array.isArray(rows)
    ? rows
    : (rows as { rows: { content: string }[] }).rows ?? [];

  if (results.length === 0) return '';

  let context = '';
  for (const row of results) {
    if (context.length + row.content.length > MAX_CONTEXT_CHARS) break;
    context += row.content + '\n\n';
  }

  return context.trim();
}
