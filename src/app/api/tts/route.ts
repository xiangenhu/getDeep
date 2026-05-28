import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { buildTTSParams } from '@/lib/tts';
import { fileExists, saveBuffer, getSignedUrl } from '@/lib/gcs';

async function synthesize(
  text: string,
  voice: string,
  instructions: string,
  apiKey: string | undefined
): Promise<string | null> {
  const hash = crypto
    .createHash('sha256')
    .update(`${text}|${voice}|${instructions}`)
    .digest('hex')
    .slice(0, 24);
  const path = `narration/${hash}.mp3`;

  if (await fileExists(path)) {
    return getSignedUrl(path, 6 * 60);
  }
  if (!apiKey) return null;

  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4o-mini-tts',
      voice,
      input: text.slice(0, 4000),
      instructions,
      response_format: 'mp3',
    }),
  });
  if (!res.ok) {
    console.error('[TTS] OpenAI error:', res.status, (await res.text()).slice(0, 200));
    return null;
  }
  const audio = Buffer.from(await res.arrayBuffer());
  await saveBuffer(path, audio, 'audio/mpeg');
  return getSignedUrl(path, 6 * 60);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text, segments, tone, customVoice } = body as {
      text?: string;
      segments?: string[];
      tone?: string;
      customVoice?: string;
    };

    const list = (segments && segments.length ? segments : text ? [text] : [])
      .map(s => (s || '').trim())
      .filter(Boolean);

    if (!list.length) {
      return NextResponse.json({ error: 'Missing text' }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    const { voice, instructions } = buildTTSParams(tone || '', customVoice);

    const urls = await Promise.all(list.map(seg => synthesize(seg, voice, instructions, apiKey)));

    if (urls.some(u => u === null)) {
      // A null means it wasn't cached and no API key was available
      if (!apiKey) {
        return NextResponse.json({ error: 'Voiceover is not configured' }, { status: 503 });
      }
      return NextResponse.json({ error: 'Voiceover generation failed' }, { status: 502 });
    }

    return NextResponse.json({ urls });
  } catch (err) {
    console.error('[TTS] Error:', err);
    return NextResponse.json({ error: 'Voiceover failed' }, { status: 500 });
  }
}
