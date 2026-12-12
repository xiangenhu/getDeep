'use client';

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { type Locale, type LocaleInfo, getMessages, t as translate, detectLocale, getLocaleInfo } from '@/lib/i18n';

interface I18nContextValue {
  locale: Locale;
  localeInfo: LocaleInfo;
  setLocale: (locale: Locale) => void;
  t: (key: string, vars?: Record<string, string>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('en');
  const [messages, setMessages] = useState(getMessages('en'));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const detected = detectLocale();
    // Locale is browser state and is read only after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocaleState(detected);
    setMessages(getMessages(detected));
    document.documentElement.lang = detected;
    document.documentElement.dir = getLocaleInfo(detected).dir;
    setMounted(true);
  }, []);

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    setMessages(getMessages(newLocale));
    localStorage.setItem('subtext_locale', newLocale);

    const info = getLocaleInfo(newLocale);
    document.documentElement.dir = info.dir;
    document.documentElement.lang = newLocale;
  }, []);

  const tFn = useCallback((key: string, vars?: Record<string, string>) => {
    return translate(messages, key, vars);
  }, [messages]);

  if (!mounted) return null;

  return (
    <I18nContext.Provider value={{ locale, localeInfo: getLocaleInfo(locale), setLocale, t: tFn }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
