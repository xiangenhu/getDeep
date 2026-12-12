export interface SpeechClip { buffer: Buffer; contentType: string; extension: string }
export function createExecution(options: { bridge: unknown; request: unknown; transport?: unknown }): {
  text(system: string, content: unknown): Promise<string>;
  speech(input: string, voice: string, instructions: string): Promise<SpeechClip>;
  scope(capability?: string): Promise<string>;
};
