const OAUTH_PROXY = process.env.NEXT_PUBLIC_OAUTH_PROXY_URL || 'https://oauth.xiangenhu.info';

export interface AuthUser {
  email: string;
  name: string;
  picture?: string;
  provider: string;
}

export function getLoginUrl(redirectUri: string): string {
  return `${OAUTH_PROXY}/auth/google/login?redirect_uri=${encodeURIComponent(redirectUri)}`;
}

export function extractTokenFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');
  if (token) {
    const url = new URL(window.location.href);
    url.searchParams.delete('token');
    url.searchParams.delete('success');
    window.history.replaceState({}, '', url.toString());
  }
  return token;
}

async function authProxy(action: string, payload: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error((data.error as string) || 'Request failed');
  }
  return data;
}

export async function fetchUserInfo(token: string): Promise<AuthUser> {
  const data = await authProxy('userinfo', { token });
  return data.user as AuthUser;
}

export async function logout(token: string): Promise<void> {
  try {
    await authProxy('logout', { token });
  } catch {
    // best-effort
  }
}

export async function loginWithEmail(email: string, password: string): Promise<{ token: string; user: AuthUser }> {
  const data = await authProxy('login', { email, password });
  return data as unknown as { token: string; user: AuthUser };
}

export async function registerWithEmail(email: string, password: string, name?: string): Promise<void> {
  await authProxy('register', { email, password, name });
}

export async function verifyEmail(email: string, code: string): Promise<{ token: string; user: AuthUser }> {
  const data = await authProxy('verify', { email, code });
  return data as unknown as { token: string; user: AuthUser };
}

export async function resendCode(email: string): Promise<void> {
  await authProxy('resend-code', { email });
}

const TOKEN_KEY = 'subtext_gateway_token';

export function saveToken(token: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

export function loadToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function clearToken(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY);
  }
}
