import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { documents } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';

export async function GET(): Promise<NextResponse> {
  try {
    const docs = await db
      .select({
        id: documents.id,
        name: documents.name,
        fileType: documents.fileType,
        createdAt: documents.createdAt,
      })
      .from(documents)
      .orderBy(desc(documents.createdAt));

    return NextResponse.json({ documents: docs });
  } catch (err) {
    console.error('[documents]', err);
    return NextResponse.json(
      { error: 'Failed to fetch documents' },
      { status: 500 },
    );
  }
}
