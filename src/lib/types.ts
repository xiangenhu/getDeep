import type { SelectionState } from './taxonomies';

export type PresentationStyle = 'reading' | 'cinematic' | 'postcard' | 'poetry' | 'bold';

export type GenerationConfig = SelectionState;

// A normalized bounding box (0..1, origin top-left) of an object in the image
// that a given message line is about — used to drive the cinematic camera/spotlight.
export interface FocusBox {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface GeneratedContent {
  title: string;
  message: string;
  form_note: string;
  // One box per message line, in order. Absent on older content — players fall
  // back to a centered wide shot when a line has no focus box.
  focus?: FocusBox[];
}

export type AppPhase = 'landing' | 'describing' | 'configuring' | 'generating' | 'presenting';

export interface UploadedImage {
  publicUrl: string;
  gcsPath?: string;
  imageHash?: string;
  fileName: string;
  fileSize: number;
  mediaType: string;
}

export interface ImageDescription {
  description: string;
  subjects: string[];
  mood: string;
  setting: string;
}

export interface SuggestedConfig {
  tone: string;
  audience: Record<string, string | null>;
  context: string;
  voice: string;
  reasoning: string;
}
