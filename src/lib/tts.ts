import { studioConfigured } from './studio-server';
import { studioAI } from './studio-ai';
import { TONE } from './taxonomies';

// Map each tone cluster to an OpenAI voice whose timbre fits the register.
const CLUSTER_VOICE: Record<string, string> = {
  contemplative: 'sage',
  poetic: 'fable',
  warm: 'coral',
  cool: 'echo',
  edged: 'ash',
  didactic: 'onyx',
};

function clusterOfTone(toneId: string): { clusterId: string; label: string; gloss: string } | null {
  for (const cluster of TONE.clusters) {
    const v = cluster.values.find(x => x.id === toneId);
    if (v) return { clusterId: cluster.id, label: v.label, gloss: v.gloss };
  }
  return null;
}

export function buildTTSParams(
  toneId: string,
  customVoice?: string
): { voice: string; instructions: string } {
  const found = clusterOfTone(toneId);
  const voice = found ? (CLUSTER_VOICE[found.clusterId] || 'alloy') : 'alloy';

  let instructions = 'You are narrating a short cinematic film. Read slowly and deliberately, with cinematic gravity. Leave natural pauses between sentences so the words can breathe.';

  if (found) {
    instructions += ` Tone: ${found.label.toLowerCase()} — ${found.gloss}`;
  }
  if (customVoice) {
    instructions += ` Channel this voice or style: ${customVoice}.`;
  }

  return { voice, instructions };
}

export interface SpeechClip { buffer: Buffer; contentType: string; extension: string }

// Synthesize one clip and return the raw mp3 bytes (null if TTS isn't configured or fails).
export async function synthesizeSpeech(
  text: string,
  voice: string,
  instructions: string
): Promise<SpeechClip | null> {
  if (studioConfigured()) return (await studioAI()).speech(text, voice, instructions);
  const apiKey = process.env.OPENAI_API_KEY;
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
  return { buffer: Buffer.from(await res.arrayBuffer()), contentType: 'audio/mpeg', extension: 'mp3' };
}
