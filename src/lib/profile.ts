import type { Locale } from './i18n';
import type { GenerationConfig } from './types';

export type AppTheme = 'dark' | 'classic' | 'delight';

export interface UserProfile {
  defaultLanguage: Locale;
  theme: AppTheme;
  config?: GenerationConfig;
  customVoice?: string;
}

export function applyTheme(theme: AppTheme): void {
  document.documentElement.setAttribute('data-theme', theme);
}

export const THEMES: { id: AppTheme; label: string; emoji: string }[] = [
  { id: 'dark', label: 'Dark', emoji: '🌑' },
  { id: 'classic', label: 'Classic', emoji: '📜' },
  { id: 'delight', label: 'Delight', emoji: '✨' },
];

export async function fetchProfile(email: string): Promise<UserProfile | null> {
  try {
    const res = await fetch(`/api/profile?email=${encodeURIComponent(email)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.profile || null;
  } catch {
    return null;
  }
}

export async function saveProfileToServer(email: string, profile: UserProfile): Promise<void> {
  const response = await fetch('/api/profile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, profile }),
  });
  if (!response.ok) throw Error('Your profile could not be saved. Please retry.');
}
