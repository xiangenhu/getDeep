import crypto from 'crypto';
import { studioConfigured } from './studio-server';
import { generateContent } from './anthropic';
import { buildTTSParams, synthesizeSpeech } from './tts';
import { downloadAsBuffer, saveBuffer, saveJSON, loadJSON, listSubfolders } from './gcs';
import { renderMovieHtml, type MovieHtmlPiece } from './movieHtml';
import type { GenerationConfig, FocusBox } from './types';

export const POOL_SIZE = 5;
const BASE_DURATION = 30;

export interface MovieInput {
  studioScope?: string; // Server-derived owner/model scope; never accepted from browser input.
  imageHash: string; // content hash of the photo — the key that makes the same photo reuse its pool
  imageGcsPath: string; // where the photo bytes live, e.g. uploads/abc.jpg
  mediaType: string;
  config: GenerationConfig;
  recipe: string;
  language: string;
  background?: string;
  goal?: string;
  customVoice?: string;
  link?: string;
  linkLabel?: string;
  duration: number;
  email?: string;
}

export interface MovieData {
  id: string;
  configHash: string;
  // text
  title: string;
  message: string;
  form_note: string;
  segments: string[]; // [title, ...message lines] — one voice clip per segment
  focus: FocusBox[]; // one object box per message line — drives the cinematic camera
  // timing
  duration: number;
  segStartTimes: number[];
  // voices
  voiceFiles: (string | null)[]; // GCS path per segment (null if narration unavailable)
  // metadata
  recipe: string;
  tone: string;
  customVoice: string;
  language: string;
  link: string;
  linkLabel: string;
  location: string | null; // capture place — not wired to a source yet
  createdAt: string; // capture/creation timestamp
  createdBy: string;
  imageGcsPath: string;
}

// On-screen appearance time of each piece — mirrors the React player's cues.
function segStartTimes(dur: number, count: number): number[] {
  const sc = dur / BASE_DURATION;
  return Array.from({ length: count }, (_, i) => (i === 0 ? 2 : 9 + (i - 1) * 2.2) * sc);
}

export function computeConfigHash(input: {
  recipe: string;
  imageHash: string;
  studioScope?: string;
  language: string;
  background?: string;
  goal?: string;
  customVoice?: string;
}): string {
  const key = [
    input.studioScope || 'legacy',
    input.recipe,
    input.imageHash,
    input.language,
    input.background || '',
    input.goal || '',
    input.customVoice || '',
  ].join('|');
  return crypto.createHash('sha256').update(key).digest('hex').slice(0, 24);
}

export async function listVariants(configHash: string): Promise<string[]> {
  return listSubfolders(`movies/${configHash}`);
}

export async function loadVariant(configHash: string, id: string): Promise<MovieData | null> {
  return loadJSON<MovieData>(`movies/${configHash}/${id}/movie.json`);
}

export function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

// Bake a fresh variant: LLM text -> TTS voices -> self-contained HTML, all saved
// to movies/{configHash}/{id}/. Returns the stored movie data.
export async function bakeMovie(input: MovieInput): Promise<MovieData> {
  const configHash = computeConfigHash(input);
  const id = crypto.randomUUID().slice(0, 12);
  const folder = `movies/${configHash}/${id}`;

  const imageBuffer = await downloadAsBuffer(input.imageGcsPath);

  const content = await generateContent(imageBuffer.toString('base64'), input.mediaType, input.config, {
    language: input.language,
    background: input.background,
    goal: input.goal,
    customVoice: input.config.voice === 'custom' ? input.customVoice : undefined,
  });

  const segments = [content.title, ...content.message.split(/\n\n|\n/).map((l) => l.trim()).filter(Boolean)];

  const tone = input.config.voice === 'custom' ? '' : input.config.tone;
  const customVoice = input.config.voice === 'custom' ? input.customVoice : undefined;
  const { voice, instructions } = buildTTSParams(tone, customVoice);

  if (studioConfigured() && segments.some(segment => segment.length > 4096)) throw Object.assign(Error('A narration segment exceeds 4096 characters. Shorten the message before requesting speech.'), { status: 400 });
  const clips = await Promise.all(segments.map((seg) => synthesizeSpeech(seg, voice, instructions)));

  const voiceFiles: (string | null)[] = [];
  const voiceDataUris: (string | null)[] = [];
  for (let i = 0; i < segments.length; i++) {
    const buf = clips[i];
    if (buf) {
      const path = `${folder}/voice-${i}.${buf.extension}`;
      await saveBuffer(path, buf.buffer, buf.contentType);
      voiceFiles.push(path);
      voiceDataUris.push(`data:${buf.contentType};base64,${buf.buffer.toString('base64')}`);
    } else {
      voiceFiles.push(null);
      voiceDataUris.push(null);
    }
  }

  const starts = segStartTimes(input.duration, segments.length);

  const movie: MovieData = {
    id,
    configHash,
    title: content.title,
    message: content.message,
    form_note: content.form_note,
    segments,
    focus: content.focus || [],
    duration: input.duration,
    segStartTimes: starts,
    voiceFiles,
    recipe: input.recipe,
    tone,
    customVoice: customVoice || '',
    language: input.language,
    link: input.link || '',
    linkLabel: input.linkLabel || '',
    location: null,
    createdAt: new Date().toISOString(),
    createdBy: input.email || 'anonymous',
    imageGcsPath: input.imageGcsPath,
  };

  await saveJSON(`${folder}/movie.json`, movie);

  const pieces: MovieHtmlPiece[] = segments.map((text, i) => ({
    kind: i === 0 ? 'title' : 'line',
    text,
    start: starts[i],
    audio: voiceDataUris[i],
  }));
  const html = renderMovieHtml({
    title: content.title,
    formNote: content.form_note,
    duration: input.duration,
    image: `data:${input.mediaType};base64,${imageBuffer.toString('base64')}`,
    pieces,
    focus: content.focus || [],
    link: input.link,
    linkLabel: input.linkLabel,
  });
  await saveBuffer(`${folder}/index.html`, Buffer.from(html, 'utf8'), 'text/html; charset=utf-8');

  return movie;
}
