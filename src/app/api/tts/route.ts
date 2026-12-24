import { studioCreditFields } from '@/lib/studio-credit';
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { buildTTSParams, synthesizeSpeech } from '@/lib/tts';
import { fileExists, saveBuffer, getSignedUrl } from '@/lib/gcs';
import { studioConfigured } from '@/lib/studio-server';
import { studioExecutionScope } from '@/lib/studio-ai';

export async function POST(request: NextRequest) {
  try {
    const { text, segments, tone, customVoice } = await request.json() as { text?: string; segments?: string[]; tone?: string; customVoice?: string };
    const list = (segments?.length ? segments : text ? [text] : []).map(value => value.trim()).filter(Boolean);
    if (!list.length || list.length > 30 || list.some(value => value.length > 4096)) return NextResponse.json({ error: 'Provide up to 30 speech segments of 1 to 4096 characters each.' }, { status: 400 });
    const { voice, instructions } = buildTTSParams(tone || '', customVoice);
    const scope = studioConfigured() ? await studioExecutionScope('speech') : 'legacy';
    const urls: string[] = [];
    for (const value of list) {
      const hash = crypto.createHash('sha256').update(JSON.stringify([scope, value, voice, instructions])).digest('hex').slice(0, 24);
      const metadata = `narration/${hash}.json`;
      const { loadJSON, saveJSON } = await import('@/lib/gcs');
      const saved = await loadJSON<{ path: string }>(metadata);
      if (saved && await fileExists(saved.path)) { urls.push(await getSignedUrl(saved.path, 6 * 60)); continue; }
      const clip = await synthesizeSpeech(value, voice, instructions);
      if (!clip) return NextResponse.json({ error: 'Voiceover is not configured.' }, { status: 503 });
      const path = `narration/${hash}.${clip.extension}`;
      await saveBuffer(path, clip.buffer, clip.contentType); await saveJSON(metadata, { path });
      urls.push(await getSignedUrl(path, 6 * 60));
    }
    return NextResponse.json({ urls });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Voiceover failed.', ...studioCreditFields(error) }, { status: (error as { status?: number }).status || 502 });
  }
}
