// Public one-call movie API: send JSON (image as URL or base64 + a config) and get
// back a fully baked movie and its shareable /m/{hash} URL. Wraps the same bakeMovie
// pipeline the app uses. NOTE: this endpoint is currently UNAUTHENTICATED — gate it
// (API key / network policy) before exposing it publicly.
import { NextRequest, NextResponse } from 'next/server';
import { studioConfigured, currentStudioUser } from '@/lib/studio-server';
import { studioMovieScope } from '@/lib/studio-ai';
import crypto from 'crypto';
import { uploadImage } from '@/lib/gcs';
import { bakeMovie, type MovieInput } from '@/lib/movie';
import { TONE, CONTEXT, VOICE, AUDIENCE, flatValues, buildRecipeString } from '@/lib/taxonomies';
import type { GenerationConfig } from '@/lib/types';

// Baking does one LLM call plus a TTS call per segment, so allow extra time.
export const maxDuration = 60;

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE = 8 * 1024 * 1024; // 8 MB
const ALLOWED_DURATIONS = [30, 45, 60];

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
};

function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

type ImageInput = { url?: string; base64?: string; mediaType?: string };

async function loadImage(image: ImageInput): Promise<{ buffer: Buffer; mediaType: string } | { error: string }> {
  let buffer: Buffer;
  let mediaType: string;

  if (image?.url) {
    let res: Response;
    try {
      res = await fetch(image.url);
    } catch {
      return { error: 'Could not fetch image.url' };
    }
    if (!res.ok) return { error: `Fetching image.url failed with status ${res.status}` };
    mediaType = (res.headers.get('content-type') || '').split(';')[0].trim();
    buffer = Buffer.from(await res.arrayBuffer());
  } else if (image?.base64) {
    mediaType = (image.mediaType || '').split(';')[0].trim();
    const raw = image.base64.replace(/^data:([^;]+);base64,/, (_m, mt) => { mediaType = mediaType || mt; return ''; });
    buffer = Buffer.from(raw, 'base64');
    if (!buffer.length) return { error: 'image.base64 is empty or not valid base64' };
  } else {
    return { error: 'image must include either "url" or "base64"' };
  }

  if (!ALLOWED_TYPES.includes(mediaType)) {
    return { error: `Unsupported image type "${mediaType || 'unknown'}". Allowed: ${ALLOWED_TYPES.join(', ')}. For base64, pass "mediaType".` };
  }
  if (buffer.length > MAX_SIZE) {
    return { error: `Image too large (${(buffer.length / 1048576).toFixed(1)} MB). Max is 8 MB.` };
  }
  return { buffer, mediaType };
}

// Validate/normalize the config against the taxonomy. Missing fields fall back to
// taxonomy defaults; provided values must be valid ids (voice may also be "custom").
function normalizeConfig(input: unknown): { config: GenerationConfig } | { error: string } {
  const toneIds = new Set(flatValues(TONE).map((v) => v.id));
  const contextIds = new Set(flatValues(CONTEXT).map((v) => v.id));
  const voiceIds = new Set([...flatValues(VOICE).map((v) => v.id), 'custom']);

  const c = (input ?? {}) as Record<string, unknown>;

  const tone = (typeof c.tone === 'string' && c.tone) || TONE.default;
  if (!toneIds.has(tone)) return { error: `config.tone "${tone}" is invalid. Valid: ${[...toneIds].join(', ')}` };

  const context = (typeof c.context === 'string' && c.context) || CONTEXT.default;
  if (!contextIds.has(context)) return { error: `config.context "${context}" is invalid. Valid: ${[...contextIds].join(', ')}` };

  const voice = (typeof c.voice === 'string' && c.voice) || VOICE.default;
  if (!voiceIds.has(voice)) return { error: `config.voice "${voice}" is invalid. Valid: ${[...voiceIds].join(', ')}` };

  const audience: Record<string, string | null> = { ...AUDIENCE.default };
  const provided = (c.audience ?? {}) as Record<string, unknown>;
  for (const facet of AUDIENCE.facets) {
    if (!(facet.id in provided)) continue;
    const val = provided[facet.id];
    if (val === null) { audience[facet.id] = null; continue; }
    if (typeof val !== 'string' || !facet.values.some((v) => v.id === val)) {
      return { error: `config.audience.${facet.id} "${String(val)}" is invalid. Valid: ${facet.values.map((v) => v.id).join(', ')} (or null)` };
    }
    audience[facet.id] = val;
  }

  return { config: { tone, audience, context, voice } };
}

export async function POST(request: NextRequest) {
  try {
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return bad('Request body must be valid JSON');
    }

    const { image, config, language, duration, background, goal, customVoice, link, linkLabel, email } = body as {
      image?: ImageInput;
      config?: unknown;
      language?: string;
      duration?: number;
      background?: string;
      goal?: string;
      customVoice?: string;
      link?: string;
      linkLabel?: string;
      email?: string;
    };

    if (!image) return bad('"image" is required (object with "url" or "base64")');

    const cfg = normalizeConfig(config);
    if ('error' in cfg) return bad(cfg.error);

    if (cfg.config.voice === 'custom' && !customVoice) {
      return bad('config.voice is "custom" but "customVoice" (a voice description) was not provided');
    }

    const dur = typeof duration === 'number' ? duration : 30;
    if (!ALLOWED_DURATIONS.includes(dur)) {
      return bad(`duration must be one of ${ALLOWED_DURATIONS.join(', ')} (seconds)`);
    }

    const img = await loadImage(image);
    if ('error' in img) return bad(img.error);

    // Content hash → identical photos share a movie pool, mirroring the app.
    const imageHash = crypto.createHash('sha256').update(img.buffer).digest('hex');
    const { gcsPath } = await uploadImage(img.buffer, `api.${EXT[img.mediaType] || 'jpg'}`, img.mediaType);

    const input: MovieInput = {
      ...(studioConfigured() ? { studioScope: await studioMovieScope() } : {}),
      imageHash,
      imageGcsPath: gcsPath,
      mediaType: img.mediaType,
      config: cfg.config,
      recipe: buildRecipeString(cfg.config),
      language: language || 'en',
      background: background || undefined,
      goal: goal || undefined,
      customVoice: cfg.config.voice === 'custom' ? customVoice : undefined,
      link: link || undefined,
      linkLabel: linkLabel || undefined,
      duration: dur,
      email: studioConfigured() ? (await currentStudioUser())?.email || 'guest' : email || 'api',
    };

    const movie = await bakeMovie(input);

    const origin = process.env.APP_URL || new URL(request.url).origin;
    return NextResponse.json({
      movieUrl: `${origin}/m/${movie.configHash}`,
      configHash: movie.configHash,
      id: movie.id,
      title: movie.title,
      message: movie.message,
      form_note: movie.form_note,
      focus: movie.focus,
      duration: movie.duration,
      language: movie.language,
      recipe: movie.recipe,
    });
  } catch (err) {
    console.error('[api/v1/movie] error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Movie generation failed' },
      { status: (err as { status?: number }).status || 500 }
    );
  }
}
