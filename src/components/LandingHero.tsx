'use client';

import { createElement, useCallback, useEffect, useRef, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useI18n } from './I18nProvider';
import {
  getLoginUrl, saveToken,
  registerWithEmail, verifyEmail, loginWithEmail,
} from '@/lib/auth';

export default function LandingHero() {
  const { t, locale } = useI18n();
  const loginHost = useRef<HTMLElement | null>(null);
  const setAuth = useAppStore((s) => s.setAuth);

  const [mode, setMode] = useState<'choose' | 'email-login' | 'email-register' | 'verify'>('choose');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogle = useCallback(() => {
    const redirectUri = window.location.origin + window.location.pathname;
    window.location.href = getLoginUrl(redirectUri);
  }, []);

  useEffect(() => {
    const show = () => {
      setMode('choose');
      requestAnimationFrame(() => {
        loginHost.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        loginHost.current?.shadowRoot?.querySelector<HTMLButtonElement>('button')?.focus();
      });
    };
    window.addEventListener('subtext:signin', show);
    return () => window.removeEventListener('subtext:signin', show);
  }, []);

  useEffect(() => {
    const node = loginHost.current;
    if (!node) return;
    node.addEventListener('subtext:google', handleGoogle);
    return () => node.removeEventListener('subtext:google', handleGoogle);
  }, [mode, handleGoogle]);

  const handleEmailLogin = async () => {
    setError(''); setLoading(true);
    try {
      const data = await loginWithEmail(email, password);
      saveToken(data.token);
      setAuth(data.user, data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    }
    setLoading(false);
  };

  const handleRegister = async () => {
    setError(''); setLoading(true);
    try {
      await registerWithEmail(email, password, name || undefined);
      setMode('verify');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    }
    setLoading(false);
  };

  const handleVerify = async () => {
    setError(''); setLoading(true);
    try {
      const data = await verifyEmail(email, code);
      saveToken(data.token);
      setAuth(data.user, data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    }
    setLoading(false);
  };

  const inputClass = `w-full bg-paper-deep/60 border border-rule px-4 py-3 rounded-sm
    font-serif text-[15px] text-ink placeholder:text-ink-faint/60 placeholder:italic
    focus:outline-none focus:border-vermillion focus:ring-0 transition-colors duration-200`;

  const btnPrimary = `w-full py-3.5 rounded-sm bg-vermillion text-paper
    font-mono text-[11px] uppercase tracking-[0.2em]
    cursor-pointer transition-all duration-200
    hover:bg-vermillion-deep active:scale-[0.98]
    disabled:opacity-40 disabled:cursor-not-allowed`;

  const linkBtn = 'font-mono text-[10px] tracking-[0.1em] text-ink-faint hover:text-vermillion cursor-pointer transition-colors';

  return (
    <section className="relative flex flex-col items-center justify-center min-h-[78vh] px-4 overflow-hidden">
      {/* Ambient animated backdrop */}
      <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
        <div className="absolute top-[10%] left-[15%] w-[44vw] h-[44vw] max-w-[520px] max-h-[520px] rounded-full blur-[90px] opacity-40"
          style={{ background: 'radial-gradient(circle, var(--vermillion), transparent 70%)', animation: 'floatGlowA 18s ease-in-out infinite' }} />
        <div className="absolute bottom-[8%] right-[12%] w-[40vw] h-[40vw] max-w-[460px] max-h-[460px] rounded-full blur-[100px] opacity-30"
          style={{ background: 'radial-gradient(circle, var(--vermillion-deep), transparent 70%)', animation: 'floatGlowB 22s ease-in-out infinite' }} />
        <div className="absolute top-[40%] right-[30%] w-[28vw] h-[28vw] max-w-[320px] max-h-[320px] rounded-full blur-[80px] opacity-20"
          style={{ background: 'radial-gradient(circle, var(--vermillion), transparent 70%)', animation: 'floatGlowC 26s ease-in-out infinite' }} />
      </div>

      <div className="relative z-[1] w-full max-w-md text-center">
        {/* Wordmark */}
        <div
          className="font-serif font-light text-[clamp(40px,9vw,68px)] tracking-tight leading-none select-none mb-6"
          style={{ fontVariationSettings: '"opsz" 144', animation: 'riseIn 0.8s ease both' }}
        >
          <span className="inline-block text-vermillion italic mr-1 -translate-y-1">&#x22B9;</span>
          <em className="italic text-vermillion font-normal">{t('app.name')}</em>
        </div>

        <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-ink-faint mb-5"
          style={{ animation: 'riseIn 0.8s ease 0.1s both' }}>
          {t('hero.eyebrow')}
        </div>

        <h1
          className="font-serif font-light italic text-[clamp(26px,5vw,42px)] leading-[1.12] tracking-tight text-ink mb-5"
          style={{ fontVariationSettings: '"opsz" 144', animation: 'riseIn 0.8s ease 0.2s both' }}
        >
          {t('hero.title')}
        </h1>

        <p className="text-[14px] text-ink-soft italic font-serif font-light leading-relaxed mb-9 max-w-sm mx-auto"
          style={{ animation: 'riseIn 0.8s ease 0.3s both' }}>
          {t('hero.subtitle')}
        </p>

        {/* Login card */}
        <div
          className="rounded-lg border border-rule bg-paper/40 backdrop-blur-md p-6 sm:p-7 text-left shadow-[0_20px_60px_-20px_rgba(0,0,0,0.5)]"
          style={{ animation: 'riseIn 0.8s ease 0.4s both' }}
        >
          {mode !== 'choose' && (
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-vermillion mb-5 text-center">
              {mode === 'email-login' && t('auth.signin')}
              {mode === 'email-register' && t('auth.createAccount')}
              {mode === 'verify' && t('auth.verify')}
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 border-l-[3px] border-vermillion bg-highlight
                            italic text-ink-soft font-serif text-[13px] animate-[fadeIn_0.2s_ease]">
              {error}
            </div>
          )}

          {mode === 'choose' && (
            <div className="flex flex-col gap-3">
              {createElement('subtext-studio-login', { ref: loginHost, 'data-language': locale, className: 'block w-full' })}

              <div className="flex items-center gap-3 my-1">
                <div className="flex-1 h-px bg-rule" />
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink-faint">{t('auth.or')}</span>
                <div className="flex-1 h-px bg-rule" />
              </div>

              <button onClick={() => { setMode('email-login'); setError(''); }} className={btnPrimary}>
                {t('auth.emailSignin')}
              </button>
            </div>
          )}

          {mode === 'email-login' && (
            <div className="flex flex-col gap-3">
              <input type="email" placeholder={t('auth.email')} value={email}
                onChange={e => setEmail(e.target.value)} className={inputClass} />
              <input type="password" placeholder={t('auth.password')} value={password}
                onChange={e => setPassword(e.target.value)} className={inputClass}
                onKeyDown={e => e.key === 'Enter' && handleEmailLogin()} />
              <button onClick={handleEmailLogin} disabled={loading || !email || !password} className={btnPrimary}>
                {loading ? t('auth.signinLoading') : t('auth.signin')}
              </button>
              <div className="flex justify-between pt-1">
                <button onClick={() => { setMode('email-register'); setError(''); }} className={linkBtn}>
                  {t('auth.noAccount')}
                </button>
                <button onClick={() => { setMode('choose'); setError(''); }} className={linkBtn}>
                  {t('auth.back')}
                </button>
              </div>
            </div>
          )}

          {mode === 'email-register' && (
            <div className="flex flex-col gap-3">
              <input type="text" placeholder={t('auth.name')} value={name}
                onChange={e => setName(e.target.value)} className={inputClass} />
              <input type="email" placeholder={t('auth.email')} value={email}
                onChange={e => setEmail(e.target.value)} className={inputClass} />
              <input type="password" placeholder={t('auth.password')} value={password}
                onChange={e => setPassword(e.target.value)} className={inputClass}
                onKeyDown={e => e.key === 'Enter' && handleRegister()} />
              <button onClick={handleRegister} disabled={loading || !email || !password} className={btnPrimary}>
                {loading ? t('auth.creating') : t('auth.createAccount')}
              </button>
              <div className="flex justify-between pt-1">
                <button onClick={() => { setMode('email-login'); setError(''); }} className={linkBtn}>
                  {t('auth.haveAccount')}
                </button>
                <button onClick={() => { setMode('choose'); setError(''); }} className={linkBtn}>
                  {t('auth.back')}
                </button>
              </div>
            </div>
          )}

          {mode === 'verify' && (
            <div className="flex flex-col gap-3">
              <p className="font-serif italic text-[14px] text-ink-soft text-center mb-1">
                {t('auth.codeSent', { email })}
              </p>
              <input type="text" inputMode="numeric" placeholder={t('auth.code')} value={code} maxLength={6}
                onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
                className={inputClass + ' text-center tracking-[0.4em] text-[22px]'}
                onKeyDown={e => e.key === 'Enter' && handleVerify()} />
              <button onClick={handleVerify} disabled={loading || code.length < 6} className={btnPrimary}>
                {loading ? t('auth.verifying') : t('auth.verify')}
              </button>
              <button onClick={() => { setMode('choose'); setError(''); }} className={linkBtn + ' text-center pt-1'}>
                {t('auth.back')}
              </button>
            </div>
          )}
        </div>

        {/* How it works */}
        <div className="flex items-center justify-center gap-3 sm:gap-5 mt-9 text-ink-faint"
          style={{ animation: 'riseIn 0.8s ease 0.5s both' }}>
          {[t('hero.step1'), t('hero.step2'), t('hero.step3')].map((step, i) => (
            <div key={i} className="flex items-center gap-3 sm:gap-5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-vermillion">0{i + 1}</span>
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] whitespace-nowrap">{step}</span>
              </div>
              {i < 2 && <span className="text-rule">·</span>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
