import { studioCreditFields } from '@/lib/studio-credit';
import { NextRequest, NextResponse } from 'next/server';
import { generateContent } from '@/lib/anthropic';
import type { GenerationConfig } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { imageUrl, config, description, language, background, goal, customVoice } = body as {
      imageUrl: string;
      config: GenerationConfig;
      description?: string;
      language?: string;
      background?: string;
      goal?: string;
      customVoice?: string;
    };

    if (!imageUrl || !config) {
      return NextResponse.json(
        { error: 'Missing imageUrl or config' },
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

    const content = await generateContent(base64, contentType, config, {
      description,
      language,
      background,
      goal,
      customVoice,
    });

    return NextResponse.json(content);
  } catch (err) {
    if (!studioCreditFields(err).code) console.error('AI route failed', {status: (err as {status?: number})?.status || 500});
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Generation failed', ...studioCreditFields(err) },
      { status: (err as { status?: number }).status || 500 }
    );
  }
}
