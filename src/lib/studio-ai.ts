import { createExecution } from '../studio-server/execution.mjs';
import { currentStudioRequest, studio } from './studio-server';
export const studioAI = async () => createExecution({ bridge: studio(), request: await currentStudioRequest() });
export const studioExecutionScope = async (capability = 'text') => (await studioAI()).scope(capability);

export async function studioMovieScope() { const execution = await studioAI(); return (await Promise.all(['text', 'speech'].map(capability => execution.scope(capability)))).join(':'); }
