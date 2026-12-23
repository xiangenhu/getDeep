import { studioCreditFields } from '@/lib/studio-credit';
import { NextRequest, NextResponse } from 'next/server';
import { describeImage } from '@/lib/anthropic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { imageUrl, background } = body as {
      imageUrl: string;
      background?: string;
    };

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'Missing imageUrl' },
        { status: 400 }
      );
    }

    const imageRes = await fetch(imageUrl);
    if (!imageRes.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch image from storage' },
        { status: 500 }
      );
    }

    const arrayBuffer = await imageRes.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const contentType = imageRes.headers.get('content-type') || 'image/jpeg';

    const description = await describeImage(base64, contentType, background);

    return NextResponse.json(description);
  } catch (err) {
    if (!studioCreditFields(err).code) console.error('AI route failed', {status: (err as {status?: number})?.status || 500});
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Description failed', ...studioCreditFields(err) },
      { status: (err as { status?: number }).status || 500 }
    );
  }
}
