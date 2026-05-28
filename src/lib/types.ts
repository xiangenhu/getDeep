import type { SelectionState } from './taxonomies';

export type PresentationStyle = 'reading' | 'cinematic' | 'postcard' | 'poetry' | 'bold';

export type GenerationConfig = SelectionState;

export interface GeneratedContent {
  title: string;
  message: string;
  form_note: string;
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
