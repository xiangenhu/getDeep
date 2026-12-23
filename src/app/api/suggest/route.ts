import { studioCreditFields } from '@/lib/studio-credit';
import { NextRequest, NextResponse } from 'next/server';
import { suggestConfig } from '@/lib/anthropic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { description, background, goal } = body as {
      description: string;
      background?: string;
      goal?: string;
    };

    if (!description) {
      return NextResponse.json(
        { error: 'Missing description' },
        { status: 400 }
      );
    }

    const suggestion = await suggestConfig(description, background, goal);

    return NextResponse.json(suggestion);
  } catch (err) {
    if (!studioCreditFields(err).code) console.error('AI route failed', {status: (err as {status?: number})?.status || 500});
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Suggestion failed', ...studioCreditFields(err) },
      { status: (err as { status?: number }).status || 500 }
    );
  }
}
