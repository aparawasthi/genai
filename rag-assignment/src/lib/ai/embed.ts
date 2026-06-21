import { openai } from '@ai-sdk/openai';
import { embed as aiEmbed, embedMany as aiEmbedMany } from 'ai';

const EMBEDDING_MODEL = openai.embedding('text-embedding-3-small');

export async function embed(text: string): Promise<number[]> {
  const { embedding } = await aiEmbed({ model: EMBEDDING_MODEL, value: text });
  return embedding;
}

export async function embedMany(texts: string[]): Promise<number[][]> {
  const { embeddings } = await aiEmbedMany({
    model: EMBEDDING_MODEL,
    values: texts,
  });
  return embeddings;
}
