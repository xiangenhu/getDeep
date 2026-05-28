'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useI18n } from './I18nProvider';
import { getLoginUrl, extractTokenFromUrl, fetchUserInfo, loadToken, saveToken } from '@/lib/auth';

export default function LoginScreen() {
  const { setAuth, authLoading, setAuthLoading } = useAppStore();
  const { t } = useI18n();

  useEffect(() => {
    async function tryAuth() {
      setAuthLoading(true);
      let token = extractTokenFromUrl();
      if (!token) token = loadToken();
      if (token) {
        try {
          const user = await fetchUserInfo(token);
          saveToken(token);
          setAuth(user, token);
          return;
        } catch { /* token invalid */ }
      }
      setAuthLoading(false);
    }
    tryAuth();
  }, [setAuth, setAuthLoading]);

  if (authLoading) {
    return (
      <section className="flex flex-col items-center justify-center gap-6 min-h-[60vh] animate-[fadeIn_0.5s_ease]">
        <div className="w-3.5 h-3.5 rounded-full bg-vermillion animate-[breathe_1.6s_ease-in-out_infinite]" />
        <div className="font-serif italic font-light text-[22px] text-ink-soft">
          {t('login.loading')}
        </div>
      </section>
    );
  }

  const handleLogin = () => {
    const redirectUri = window.location.origin + window.location.pathname;
    window.location.href = getLoginUrl(redirectUri);
  };

  return (
    <section className="flex items-center justify-center min-h-[60vh] animate-[fadeIn_0.5s_ease]">
      <div className="max-w-md w-full text-center">
        <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermillion mb-7">
          <span className="text-ink-faint">&mdash; </span>{t('login.eyebrow')}
        </div>
        <h1
          className="font-serif font-light italic text-[36px] leading-tight tracking-tight text-ink mb-6"
          style={{ fontVariationSettings: '"opsz" 144' }}
        >
          {t('login.title')}
        </h1>
        <p className="text-[15px] text-ink-soft italic font-serif font-light leading-relaxed mb-10">
          {t('login.subtitle')}
        </p>

        <button
          onClick={handleLogin}
          className="w-full py-4 flex items-center justify-center gap-3
                     border border-ink bg-ink text-paper
                     font-mono text-[12px] uppercase tracking-[0.2em]
                     cursor-pointer transition-all duration-200
                     hover:bg-vermillion-deep hover:border-vermillion-deep"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          {t('login.google')}
        </button>

        <p className="mt-6 text-[12px] text-ink-faint font-mono uppercase tracking-[0.16em]">
          {t('login.secure')}
        </p>
      </div>
    </section>
  );
}
