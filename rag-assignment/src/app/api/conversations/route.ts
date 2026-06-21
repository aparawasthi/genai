import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { conversations } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const { documentId } = await req.json();

    if (!documentId) {
      return NextResponse.json(
        { error: 'documentId is required' },
        { status: 400 },
      );
    }

    const [conversation] = await db
      .insert(conversations)
      .values({ documentId })
      .returning();

    return NextResponse.json({ conversation }, { status: 201 });
  } catch (err) {
    console.error('[conversations POST]', err);
    return NextResponse.json(
      { error: 'Failed to create conversation' },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(req.url);
    const documentId = searchParams.get('documentId');

    if (!documentId) {
      return NextResponse.json(
        { error: 'documentId query param is required' },
        { status: 400 },
      );
    }

    const convos = await db
      .select()
      .from(conversations)
      .where(eq(conversations.documentId, documentId))
      .orderBy(desc(conversations.createdAt));

    return NextResponse.json({ conversations: convos });
  } catch (err) {
    console.error('[conversations GET]', err);
    return NextResponse.json(
      { error: 'Failed to fetch conversations' },
      { status: 500 },
    );
  }
}
