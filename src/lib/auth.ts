export interface AuthUser { email: string; name: string; picture?: string; provider: string }
export function getLoginUrl(redirectUri?: string): string { void redirectUri; return '/auth/studio'; }
export function extractTokenFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const url = new URL(location.href); if (url.searchParams.has('token')) { url.searchParams.delete('token'); url.searchParams.delete('success'); history.replaceState({}, '', url); }
  clearToken(); return 'studio-session';
}
export function saveToken(token: string): void { void token; clearToken(); }
export function loadToken(): string | null { return typeof window === 'undefined' ? null : 'studio-session'; }
export function clearToken(): void { if (typeof window !== 'undefined') { try { localStorage.removeItem('subtext_gateway_token'); } catch {} } }
export async function fetchUserInfo(token?: string): Promise<AuthUser> { void token; const response = await fetch('/api/studio/session', { credentials: 'same-origin', cache: 'no-store' }); const value = await response.json(); if (!response.ok || !value.user) throw Error('Sign in through the Studio account.'); return value.user; }
export async function logout(token?: string): Promise<void> { void token; const response = await fetch('/api/studio/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); const value = await response.json(); if (!response.ok && !value.localSignedOut) throw Error('Studio sign-out could not be confirmed.'); }
const centralEmail = async (): Promise<never> => { location.assign('/auth/studio?method=email'); throw Error('Continue on the Studio account page.'); };
export async function loginWithEmail(email: string, password: string): Promise<never> { void email; void password; return centralEmail(); }
export async function registerWithEmail(email: string, password: string, name?: string): Promise<void> { void email; void password; void name; await centralEmail(); }
export async function verifyEmail(email: string, code: string): Promise<never> { void email; void code; return centralEmail(); }
export async function resendCode(email: string): Promise<void> { void email; await centralEmail(); }
let guestPending: Promise<Record<string, unknown>> | undefined;
export function prepareGuest(): Promise<Record<string, unknown>> {
  return guestPending ||= (async () => {
    const configuration = await (await fetch('/api/studio/config')).json();
    if (!configuration.configured || !configuration.clientId) throw Error('Studio guest AI is not configured.');
    const url = 'https://oauth.skoonline.org/genai/guest/client.js';
    const { createGuestAI } = await import(/* webpackIgnore: true */ url);
    let captured: string | null = null;
    const storage = { getItem(key: string) { try { captured = localStorage.getItem(key); } catch {} return captured; }, setItem(key: string, value: string) { captured = value; try { localStorage.setItem(key, value); } catch {} } };
    const guest = createGuestAI({ clientId: configuration.clientId, storage });
    const response = await fetch('/api/studio/guest/status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ guestId: guest.getGuestId?.() || captured, capability: 'text' }) });
    const status = await response.json(); if (!response.ok || !status.available) throw Error(status.reason === 'guest_token_limit' ? 'This browser has used its 200,000-token Studio allowance. Sign in to use personal AI.' : status.error || 'Studio guest text AI is unavailable.');
    return status;
  })().catch(error => { guestPending = undefined; throw error; });
}
