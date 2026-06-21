import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { documents, chunks } from '@/lib/db/schema';
import { parsePdf } from '@/lib/parsers/pdf';
import { parseTxt } from '@/lib/parsers/txt';
import { chunkText } from '@/lib/ai/chunk';
import { embedMany } from '@/lib/ai/embed';

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const fileName = file instanceof File ? file.name : 'upload';
    const fileType = fileName.endsWith('.pdf') ? 'pdf' : 'txt';
    const buffer = Buffer.from(await file.arrayBuffer());

    let rawContent: string;
    if (fileType === 'pdf') {
      rawContent = await parsePdf(buffer);
    } else {
      rawContent = parseTxt(buffer);
    }

    const [doc] = await db
      .insert(documents)
      .values({ name: fileName, fileType, rawContent })
      .returning();

    const textChunks = chunkText(rawContent);
    const embeddings = await embedMany(textChunks);

    const chunkRows = textChunks.map((content, index) => ({
      documentId: doc.id,
      content,
      embedding: embeddings[index],
      chunkIndex: index,
    }));

    await db.insert(chunks).values(chunkRows);

    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (err) {
    console.error('[upload]', err);
    return NextResponse.json(
      { error: 'Upload failed', details: String(err) },
      { status: 500 },
    );
  }
}
