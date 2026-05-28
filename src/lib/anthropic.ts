import Anthropic from '@anthropic-ai/sdk';
import type { GenerationConfig, GeneratedContent, ImageDescription, SuggestedConfig } from './types';
import {
  buildSystemPrompt,
  buildUserPrompt,
  buildDescribeSystemPrompt,
  buildDescribeUserPrompt,
  buildSuggestSystemPrompt,
  buildSuggestUserPrompt,
} from './prompts';

const client = new Anthropic();

function parseJSON<T>(text: string): T {
  const cleaned = text
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

export async function describeImage(
  imageBase64: string,
  mediaType: string,
  background?: string
): Promise<ImageDescription> {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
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
  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 512,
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
  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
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
