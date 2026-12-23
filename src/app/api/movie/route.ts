import { studioCreditFields } from '@/lib/studio-credit';
import { NextRequest, NextResponse } from 'next/server';
import { studioConfigured, currentStudioUser } from '@/lib/studio-server';
import { studioMovieScope } from '@/lib/studio-ai';
import { after } from 'next/server';
import type { GenerationConfig } from '@/lib/types';
import {
  POOL_SIZE,
  computeConfigHash,
  listVariants,
  loadVariant,
  pickRandom,
  bakeMovie,
  type MovieInput,
} from '@/lib/movie';

// Baking does an LLM call plus one TTS call per segment, so allow extra time.
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      imageHash,
      imageGcsPath,
      mediaType,
      config,
      recipe,
      language,
      background,
      goal,
      customVoice,
      link,
      linkLabel,
      duration,
      email,
    } = body as {
      imageHash?: string;
      imageGcsPath?: string;
      mediaType?: string;
      config?: GenerationConfig;
      recipe?: string;
      language?: string;
      background?: string;
      goal?: string;
      customVoice?: string;
      link?: string;
      linkLabel?: string;
      duration?: number;
      email?: string;
    };

    if (!imageHash || !imageGcsPath || !config || !recipe) {
      return NextResponse.json({ error: 'Missing imageHash, imageGcsPath, config, or recipe' }, { status: 400 });
    }

    const input: MovieInput = {
      ...(studioConfigured() ? { studioScope: await studioMovieScope() } : {}),
      imageHash,
      imageGcsPath,
      mediaType: mediaType || 'image/jpeg',
      config,
      recipe,
      language: language || 'en',
      background,
      goal,
      customVoice,
      link,
      linkLabel,
      duration: typeof duration === 'number' ? duration : 30,
      email: studioConfigured() ? (await currentStudioUser())?.email || 'guest' : email,
    };

    const configHash = computeConfigHash(input);
    const variants = await listVariants(configHash);
    const count = variants.length;

    // Empty pool: bake one synchronously and serve it.
    if (count === 0) {
      const movie = await bakeMovie(input);
      return NextResponse.json({ ...movie, fromPool: false, movieUrl: `/m/${configHash}` });
    }

    // Pool has variants: serve a random one. If under capacity, also bake one more
    // in the background so the pool grows toward POOL_SIZE.
    const chosen = await loadVariant(configHash, pickRandom(variants));
    if (!chosen) {
      // Marker existed but the variant data was unreadable — fall back to a fresh bake.
      const movie = await bakeMovie(input);
      return NextResponse.json({ ...movie, fromPool: false, movieUrl: `/m/${configHash}` });
    }

    if (!studioConfigured() && count < POOL_SIZE) {
      after(async () => {
        try {
          await bakeMovie(input);
        } catch (err) {
          if (!studioCreditFields(err).code) console.error('AI route failed', {status: (err as {status?: number})?.status || 500});
        }
      });
    }

    return NextResponse.json({ ...chosen, fromPool: true, movieUrl: `/m/${configHash}` });
  } catch (err) {
    if (!studioCreditFields(err).code) console.error('AI route failed', {status: (err as {status?: number})?.status || 500});
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Movie generation failed', ...studioCreditFields(err) },
      { status: (err as { status?: number }).status || 500 }
    );
  }
}
