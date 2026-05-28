import en from './messages/en.json';
import zh from './messages/zh.json';
import es from './messages/es.json';
import fr from './messages/fr.json';
import ja from './messages/ja.json';
import ar from './messages/ar.json';
import de from './messages/de.json';
import ru from './messages/ru.json';

export type Locale = 'en' | 'zh' | 'es' | 'fr' | 'ja' | 'ar' | 'de' | 'ru';

export interface LocaleInfo {
  code: Locale;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}

export const LOCALES: LocaleInfo[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr' },
  { code: 'zh', label: 'Chinese', nativeLabel: '中文', dir: 'ltr' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', dir: 'ltr' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', dir: 'ltr' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch', dir: 'ltr' },
  { code: 'ru', label: 'Russian', nativeLabel: 'Русский', dir: 'ltr' },
];

type Messages = Record<string, string>;

const allMessages: Record<Locale, Messages> = { en, zh, es, fr, ja, ar, de, ru };

export function getMessages(locale: Locale): Messages {
  return allMessages[locale] || en;
}

export function t(messages: Messages, key: string, vars?: Record<string, string>): string {
  let text = messages[key] || (en as Messages)[key] || key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, v);
    }
  }
  return text;
}

export function detectLocale(): Locale {
  if (typeof window === 'undefined') return 'en';

  const stored = localStorage.getItem('subtext_locale');
  if (stored && stored in allMessages) return stored as Locale;

  const nav = navigator.language?.split('-')[0];
  if (nav && nav in allMessages) return nav as Locale;

  return 'en';
}

export function getLocaleInfo(code: Locale): LocaleInfo {
  return LOCALES.find(l => l.code === code) || LOCALES[0];
}
