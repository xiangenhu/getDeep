import Anthropic from '@anthropic-ai/sdk';
import { studioConfigured } from './studio-server';
import { studioAI } from './studio-ai';
import type { GenerationConfig, GeneratedContent, ImageDescription, SuggestedConfig } from './types';
import {
  buildSystemPrompt,
  buildUserPrompt,
  buildDescribeSystemPrompt,
  buildDescribeUserPrompt,
  buildSuggestSystemPrompt,
  buildSuggestUserPrompt,
} from './prompts';

const legacyClient = () => new Anthropic();

// Opus 4.7 writes the movie message and picks the highlight regions (quality matters
// most here). The lighter analysis/config helpers stay on Sonnet 4.6 to keep the
// interactive upload path fast and cheap.
const MOVIE_MODEL = 'claude-opus-4-7';
const HELPER_MODEL = 'claude-sonnet-4-6';

// Highest max_tokens the SDK allows on a NON-streaming request: values >= ~32000 throw
// "Streaming is required for operations that may take longer than 10 minutes". 21333 is
// the largest that passes. Our outputs are far smaller, so this just removes any chance
// of truncation. (To go higher you'd switch these calls to streaming.)
const MAX_TOKENS = 21333;

// Models sometimes put raw control characters (literal newlines, tabs) inside JSON
// string values — e.g. paragraph breaks in "message" — which is invalid JSON. Escape
// any control char that occurs *inside* a string literal so JSON.parse accepts it.
function escapeControlCharsInStrings(s: string): string {
  let out = '';
  let inStr = false;
  let escaped = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (escaped) { out += ch; escaped = false; continue; }
      if (ch === '\\') { out += ch; escaped = true; continue; }
      if (ch === '"') { out += ch; inStr = false; continue; }
      const code = s.charCodeAt(i);
      if (code < 0x20) {
        out += ch === '\n' ? '\\n' : ch === '\r' ? '\\r' : ch === '\t' ? '\\t'
          : '\\u' + code.toString(16).padStart(4, '0');
        continue;
      }
      out += ch;
    } else {
      if (ch === '"') inStr = true;
      out += ch;
    }
  }
  return out;
}

function parseJSON<T>(text: string): T {
  const cleaned = text
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Repair unescaped control chars in string literals, then retry.
    return JSON.parse(escapeControlCharsInStrings(cleaned)) as T;
  }
}

export async function describeImage(
  imageBase64: string,
  mediaType: string,
  background?: string
): Promise<ImageDescription> {
  if (studioConfigured()) return parseJSON<ImageDescription>(await (await studioAI()).text(buildDescribeSystemPrompt(background), [{ type: 'image', source: { type: 'base64', media_type: mediaType, data: imageBase64 } }, { type: 'text', text: buildDescribeUserPrompt() }]));
  const response = await legacyClient().messages.create({
    model: HELPER_MODEL,
    max_tokens: MAX_TOKENS,
    system: buildDescribeSystemPrompt(background),
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
              data: imageBase64,
            },
          },
          { type: 'text', text: buildDescribeUserPrompt() },
        ],
      },
    ],
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('No text response from Claude');
  }
  return parseJSON<ImageDescription>(textBlock.text);
}

export async function suggestConfig(
  description: string,
  background?: string,
  goal?: string
): Promise<SuggestedConfig> {
  if (studioConfigured()) return parseJSON<SuggestedConfig>(await (await studioAI()).text(buildSuggestSystemPrompt(), buildSuggestUserPrompt(description, background, goal)));
  const response = await legacyClient().messages.create({
    model: HELPER_MODEL,
    max_tokens: MAX_TOKENS,
    system: buildSuggestSystemPrompt(),
    messages: [
      {
        role: 'user',
        content: buildSuggestUserPrompt(description, background, goal),
      },
    ],
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('No text response from Claude');
  }
  return parseJSON<SuggestedConfig>(textBlock.text);
}

export async function generateContent(
  imageBase64: string,
  mediaType: string,
  config: GenerationConfig,
  options?: { description?: string; language?: string; background?: string; goal?: string; customVoice?: string }
): Promise<GeneratedContent> {
  if (studioConfigured()) return parseJSON<GeneratedContent>(await (await studioAI()).text(buildSystemPrompt(config, options), [{ type: 'image', source: { type: 'base64', media_type: mediaType, data: imageBase64 } }, { type: 'text', text: buildUserPrompt() }]));
  const response = await legacyClient().messages.create({
    model: MOVIE_MODEL,
    max_tokens: MAX_TOKENS,
    system: buildSystemPrompt(config, options),
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
              data: imageBase64,
            },
          },
          { type: 'text', text: buildUserPrompt() },
        ],
      },
    ],
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('No text response from Claude');
  }
  return parseJSON<GeneratedContent>(textBlock.text);
}
