import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { conversations } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> },
): Promise<NextResponse> {
  try {
    const { conversationId } = await params;

    const deleted = await db
      .delete(conversations)
      .where(eq(conversations.id, conversationId))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[conversations DELETE]', err);
    return NextResponse.json({ error: 'Failed to delete conversation' }, { status: 500 });
  }
}
