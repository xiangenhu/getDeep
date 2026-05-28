// OpenAPI 3.1 spec for the public movie API, generated from the live taxonomy so the
// enums (tone/context/voice/audience) never drift from src/lib/taxonomies.ts. Served as
// JSON at /api.json and rendered for humans at /docs.
import { TONE, CONTEXT, VOICE, AUDIENCE, flatValues } from './taxonomies';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const LANGUAGES = ['en', 'zh', 'es', 'fr', 'ja', 'ar', 'de', 'ru'];

export function buildOpenApiSpec(origin: string): Record<string, unknown> {
  const toneEnum = flatValues(TONE).map((v) => v.id);
  const contextEnum = flatValues(CONTEXT).map((v) => v.id);
  const voiceEnum = [...flatValues(VOICE).map((v) => v.id), 'custom'];

  const audienceProps: Record<string, unknown> = {};
  for (const facet of AUDIENCE.facets) {
    audienceProps[facet.id] = {
      type: ['string', 'null'],
      enum: [...facet.values.map((v) => v.id), null],
      default: AUDIENCE.default[facet.id] ?? null,
      description: facet.label,
    };
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'Subtext Movie API',
      version: '1.0.0',
      description:
        'Generate a narrated, cinematic "movie" from one image and a JSON configuration. ' +
        'The response includes the generated text, the cinematic highlight regions (focus), ' +
        'and a shareable URL to the playable movie.\n\n' +
        '**Authentication:** this endpoint is currently unauthenticated — gate it (API key / ' +
        'network policy) before exposing it publicly.',
    },
    servers: [{ url: origin }],
    paths: {
      '/api/v1/movie': {
        post: {
          operationId: 'generateMovie',
          summary: 'Generate a movie from an image and a config',
          description:
            'Uploads the image, runs one vision LLM generation plus one TTS clip per ' +
            'narration line, and returns the baked movie and its /m/{hash} URL.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/MovieRequest' },
                examples: {
                  byUrl: {
                    summary: 'Image by URL',
                    value: {
                      image: { url: 'https://example.com/photo.jpg' },
                      config: {
                        tone: 'tender',
                        context: 'toast',
                        audience: { life_stage: 'adult', relation: 'intimate' },
                      },
                      language: 'en',
                      duration: 45,
                      background: "My sister's 40th birthday dinner.",
                    },
                  },
                  byBase64: {
                    summary: 'Image by base64',
                    value: {
                      image: { base64: '<base64-bytes>', mediaType: 'image/png' },
                      config: { tone: 'reflective' },
                    },
                  },
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Movie generated.',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/MovieResponse' } } },
            },
            '400': {
              description: 'Invalid request (bad image, invalid config id, bad duration, etc.). The message names the field and lists valid values.',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
            },
            '500': {
              description: 'Image upload, generation, or TTS failed.',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
            },
          },
        },
      },
    },
    components: {
      schemas: {
        MovieRequest: {
          type: 'object',
          required: ['image'],
          properties: {
            image: { $ref: '#/components/schemas/ImageInput' },
            config: { $ref: '#/components/schemas/MovieConfig' },
            language: { type: 'string', enum: LANGUAGES, default: 'en', description: 'Output language code.' },
            duration: { type: 'integer', enum: [30, 45, 60], default: 30, description: 'Movie length in seconds.' },
            background: { type: 'string', description: 'Free-text context about the photo to deepen the reading.' },
            goal: { type: 'string', description: 'A purpose the message should move the viewer toward.' },
            customVoice: { type: 'string', description: 'Free-text voice/style. Required when config.voice = "custom".' },
            link: { type: 'string', format: 'uri', description: 'Optional call-to-action URL shown in the movie.' },
            linkLabel: { type: 'string', description: 'Label for the CTA button.' },
            email: { type: 'string', description: 'Attribution string stored with the movie.' },
          },
        },
        ImageInput: {
          type: 'object',
          description: 'Provide either "url" or "base64".',
          properties: {
            url: { type: 'string', format: 'uri', description: 'Publicly fetchable image URL.' },
            base64: { type: 'string', description: 'Base64 image bytes (plain or data: URI).' },
            mediaType: { type: 'string', enum: IMAGE_TYPES, description: 'Required with base64 unless using a data: URI.' },
          },
        },
        MovieConfig: {
          type: 'object',
          description: 'Steering profile. All fields optional; missing fields use defaults.',
          properties: {
            tone: { type: 'string', enum: toneEnum, default: TONE.default },
            context: { type: 'string', enum: contextEnum, default: CONTEXT.default },
            voice: { type: 'string', enum: voiceEnum, default: VOICE.default, description: 'A voice id, or "custom" (supply customVoice).' },
            audience: { type: 'object', description: 'Each facet takes an id or null.', properties: audienceProps },
          },
        },
        FocusBox: {
          type: 'object',
          description: 'Normalized bounding box (0..1, origin top-left) the movie spotlights for one narration line.',
          properties: {
            label: { type: 'string' },
            x: { type: 'number' },
            y: { type: 'number' },
            w: { type: 'number' },
            h: { type: 'number' },
          },
        },
        MovieResponse: {
          type: 'object',
          properties: {
            movieUrl: { type: 'string', format: 'uri', description: 'Absolute, shareable URL to the playable movie (HTML).' },
            configHash: { type: 'string' },
            id: { type: 'string' },
            title: { type: 'string' },
            message: { type: 'string', description: 'Narration; lines separated by \\n.' },
            form_note: { type: 'string' },
            focus: { type: 'array', items: { $ref: '#/components/schemas/FocusBox' } },
            duration: { type: 'integer' },
            language: { type: 'string' },
            recipe: { type: 'string', description: 'Human-readable label of the config.' },
          },
        },
        Error: {
          type: 'object',
          properties: { error: { type: 'string' } },
        },
      },
    },
  };
}
