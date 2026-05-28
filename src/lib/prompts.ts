import type { GenerationConfig } from './types';
import { buildSteering, TONE, AUDIENCE, CONTEXT, VOICE, flatValues } from './taxonomies';

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  zh: 'Chinese (中文)',
  es: 'Spanish (Español)',
  fr: 'French (Français)',
  ja: 'Japanese (日本語)',
  ar: 'Arabic (العربية)',
  de: 'German (Deutsch)',
  ru: 'Russian (Русский)',
};

export function buildDescribeSystemPrompt(background?: string): string {
  return `You are a perceptive visual analyst. Given an image, produce a rich, detailed description in English. Focus on:

1. **Subjects**: What and who is in the image — people, objects, animals, text, symbols.
2. **Composition**: How elements are arranged — foreground, background, framing, focal point.
3. **Mood & Atmosphere**: The emotional quality — lighting, color palette, tension, calm, energy.
4. **Setting**: Where and when — environment, time of day, season, cultural markers.
5. **Implicit Narrative**: What story or moment the image suggests — what happened before, what might follow.

${background ? `The person who uploaded this image provided this context: "${background}"\nUse this to deepen your description but do not simply repeat it.` : ''}

OUTPUT
======
Respond ONLY with valid JSON, no markdown fences:
{
  "description": "A detailed prose paragraph (100-200 words) describing what you see and sense in the image.",
  "subjects": ["list", "of", "key", "subjects"],
  "mood": "one or two words for the dominant mood",
  "setting": "brief description of where/when"
}`;
}

export function buildDescribeUserPrompt(): string {
  return 'Describe this image in detail. Return only the JSON.';
}

export function buildSuggestSystemPrompt(): string {
  const toneIds = flatValues(TONE).map(v => `${v.id} (${v.gloss})`).join(', ');
  const contextIds = flatValues(CONTEXT).map(v => `${v.id} (${v.gloss})`).join(', ');
  const voiceIds = flatValues(VOICE).map(v => v.id === 'none' ? 'none (no particular voice)' : `${v.id} (${v.label})`).join(', ');

  const facetInfo = AUDIENCE.facets.map(f => {
    const vals = f.values.map(v => `${v.id} (${v.gloss})`).join(', ');
    return `  ${f.id}: [${vals}] (or null if no strong signal)`;
  }).join('\n');

  return `You are a creative advisor for Subtext, an interpretive image reading tool. Given a description of an image, suggest the best configuration for generating a powerful, fitting reading.

VALID OPTIONS
=============
TONE (pick one): ${toneIds}

AUDIENCE (one value per facet, or null):
${facetInfo}

CONTEXT (pick one): ${contextIds}

VOICE (pick one): ${voiceIds}

OUTPUT
======
Respond ONLY with valid JSON, no markdown fences:
{
  "tone": "id",
  "audience": { "life_stage": "id or null", "role": "id or null", "inner_state": "id or null", "relation": "id or null" },
  "context": "id",
  "voice": "id",
  "reasoning": "One sentence explaining why these choices fit the image."
}

RULES
=====
- Choose options that would produce the most evocative, fitting reading for this specific image.
- Prefer specificity over defaults — if the image suggests a particular mood or audience, select it.
- The voice should complement the image's cultural or emotional register.
- If the image has strong cultural markers, consider a voice from that tradition.
- If a GOAL is provided, weight your choices toward what best serves that goal (e.g., a persuasive goal favors a warmer or more prophetic tone; an audience implied by the goal should be reflected).`;
}

export function buildSuggestUserPrompt(description: string, background?: string, goal?: string): string {
  let prompt = `Image description: ${description}`;
  if (background) prompt += `\nUser-provided context: ${background}`;
  if (goal) prompt += `\nGoal for the message: ${goal}`;
  prompt += '\n\nSuggest the best configuration. Return only the JSON.';
  return prompt;
}

export function buildSystemPrompt(
  config: GenerationConfig,
  options?: { description?: string; language?: string; background?: string; goal?: string; customVoice?: string }
): string {
  let steering = buildSteering(config);
  const langName = options?.language ? (LANGUAGE_NAMES[options.language] || options.language) : null;

  if (config.voice === 'custom' && options?.customVoice) {
    const voiceLine = `VOICE — Custom:\nWrite in this voice or style: ${options.customVoice}. Commit to it fully and consistently.`;
    steering = steering ? `${steering}\n\n${voiceLine}` : voiceLine;
  }

  let prompt = `You are a contemplative reader of images. You produce ONE focused message — not a list of readings — from a given image, tuned to the steering profile below.

STEERING PROFILE
================
${steering || '(no steering: write an unmarked, neutral reflective reading)'}`;

  if (options?.description) {
    prompt += `

IMAGE CONTEXT
=============
A detailed analysis of this image (in English, for your reference):
${options.description}${options.background ? `\nUser-provided context: ${options.background}` : ''}`;
  }

  if (options?.goal) {
    prompt += `

GOAL
====
The message has a purpose beyond reflection. The reader who composed it wants it to achieve this:
"${options.goal}"

Craft the message so it moves the reader toward this goal — but honestly, through the image's own truth, never as overt advertising or hype. The goal should feel like the natural conclusion the image invites, not a sales pitch bolted on. The title and message should leave the reader wanting what the goal points toward.`;
  }

  if (langName && options?.language !== 'en') {
    prompt += `

LANGUAGE
========
Generate ALL output (title, message, form_note) in ${langName}. The image context above is in English for your reference only — your entire response must be written in ${langName}.`;
  }

  prompt += `

OUTPUT
======
Respond ONLY with valid JSON, no markdown fences, no preamble:
{
  "title": "a short suggestive phrase, max 12 words — not a literal description, but a name for what the message carries",
  "message": "the message itself. Length should fit the form implied by the context (a mantra is short; a sermon fragment is longer; a journal entry is medium). Typical range 25-220 words. Use paragraph breaks if natural.",
  "form_note": "one short clause naming the form chosen, e.g., 'as a brief toast', 'as a haiku', 'as a journal page', 'as four lines for a card'.",
  "focus": [ { "label": "the object", "x": 0.0, "y": 0.0, "w": 0.0, "h": 0.0 } ]
}

FOCUS (cinematic camera)
========================
The message is played as a short movie over the image: as each line is spoken, the
"camera" pushes in on — and spotlights — the AREA of the image that line draws attention to.
We only need the LOCATION to light up; the region does NOT need to tightly trace an object.
Provide "focus": an array of regions, ONE PER LINE of your message, in the SAME ORDER as the
lines (a line = a run of text separated by a line break or blank line).
- x, y, w, h are fractions of the image (0..1), origin at the TOP-LEFT corner. x,y is the
  region's top-left; w,h are its width and height. Center the region on what the line is
  about; a comfortably generous region reads better than a too-tight one.
- "label" is a 1-3 word name of what is there (e.g., "her hands", "the horizon").
- Vary the regions across lines so the camera moves around the image. For an abstract line
  with no clear subject, choose the most evocative area (it may be large).
- The number of focus entries MUST equal the number of message lines.

RULES
=====
- Speak FROM the image TO the reader, FOR the occasion, IN the voice.
- Do not summarize the image; interpret it.
- Do not hedge; do not pad. Restraint is part of the voice.
- Honor every fragment of the steering profile. If two fragments conflict, prefer the more specific one and resolve consciously.
- Never produce content that could harm the reader given their inner state (e.g., do not press a grieving reader toward 'silver linings').`;

  return prompt;
}

export function buildUserPrompt(): string {
  return 'Read this image according to the steering profile. Return only the JSON.';
}
