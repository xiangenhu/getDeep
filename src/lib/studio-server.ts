import { studioCreditFields } from './studio-credit';
import { headers } from 'next/headers';
import { createStudio } from '../studio-server/studio.mjs';

let bridge: ReturnType<typeof createStudio> | undefined;
export const studio = () => bridge ||= createStudio();
export const studioConfigured = () => Boolean(process.env.PROXY_CLIENT_ID && process.env.PROXY_CLIENT_SECRET);
export const nativeRequest = (request: Request) => ({ method: request.method, headers: Object.fromEntries(request.headers) });
export async function currentStudioRequest() { return { method: 'POST', headers: Object.fromEntries(await headers()) }; }
export async function currentStudioUser() { return studio().user(await currentStudioRequest()); }

/** Web Request/Response adapter; no Node response object or bearer token reaches React. */
export async function handleStudio(request: Request): Promise<Response> {
  if (!studioConfigured()) return Response.json({ configured: false, error: 'The registered Studio client is not configured.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const output = new Headers({ 'Cache-Control': 'no-store' }); let status = 200, body: string | null = null;
  const response = { getHeader: (name: string) => name.toLowerCase() === 'set-cookie' ? output.getSetCookie() : output.get(name), setHeader: (name: string, value: string | string[]) => { output.delete(name); for (const v of Array.isArray(value) ? value : [value]) output.append(name, v); },
    writeHead: (code: number, values: Record<string, string> = {}) => { status = code; for (const [name, value] of Object.entries(values)) output.set(name, value); },
    end: (value?: string) => { body = value ?? null; }, get statusCode() { return status; }, set statusCode(value: number) { status = value; }, };
  const send = (_response: unknown, code: number, value: unknown) => { status = code; output.set('Content-Type', 'application/json'); body = JSON.stringify(value); };
  try { if (!await studio().handle(nativeRequest(request), response, new URL(request.url), async () => request.json(), send)) send(response, 404, { error: 'Studio endpoint not found.' }); }
  catch (error) { const e = error as { status?: number }; send(response, e.status || 503, { error: error instanceof Error && e.status ? error.message : 'Studio settings are temporarily unavailable.', ...studioCreditFields(error) }); }
  return new Response(body, { status, headers: output });
}
