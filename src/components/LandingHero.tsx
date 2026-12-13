'use client';
import { useEffect, useState } from 'react';
import { useI18n } from './I18nProvider';
import { useAppStore } from '@/store/useAppStore';
import { prepareGuest } from '@/lib/auth';
export default function LandingHero() {
  const { t } = useI18n(); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  const setGuestMode = useAppStore(state => state.setGuestMode);
  const signIn = () => window.dispatchEvent(new Event('subtext:open-login'));
  useEffect(() => { window.addEventListener('subtext:signin', signIn); return () => window.removeEventListener('subtext:signin', signIn); }, []);
  async function tryGuest() { setLoading(true); setError(''); try { await prepareGuest(); setGuestMode(true); } catch (error) { setError(error instanceof Error ? error.message : 'Guest AI is unavailable.'); } finally { setLoading(false); } }
  return <section className="relative flex flex-col items-center justify-center min-h-[78vh] px-4 overflow-hidden">
    <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden"><div className="absolute top-[10%] left-[15%] w-[44vw] h-[44vw] max-w-[520px] max-h-[520px] rounded-full blur-[90px] opacity-40" style={{ background: 'radial-gradient(circle, var(--vermillion), transparent 70%)', animation: 'floatGlowA 18s ease both' }} /></div>
    <div className="relative z-[1] w-full max-w-md text-center">
      <div className="font-serif font-light text-[clamp(40px,9vw,68px)] tracking-tight leading-none select-none mb-6"><span className="inline-block text-vermillion italic mr-1 -translate-y-1">&#x22B9;</span><em className="italic text-vermillion font-normal">{t('app.name')}</em></div>
      <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-ink-faint mb-5">{t('hero.eyebrow')}</div>
      <h1 className="font-serif font-light italic text-[clamp(26px,5vw,42px)] leading-[1.12] tracking-tight text-ink mb-5">{t('hero.title')}</h1>
      <p className="text-[14px] text-ink-soft italic font-serif font-light leading-relaxed mb-9 max-w-sm mx-auto">{t('hero.subtitle')}</p>
      <div className="flex flex-col gap-3"><button onClick={signIn} className="w-full py-3.5 rounded-sm bg-vermillion text-paper font-mono text-[11px] uppercase tracking-[0.2em] cursor-pointer">Sign in with Studio</button><button onClick={tryGuest} disabled={loading} className="w-full py-3.5 rounded-sm border border-rule text-ink font-mono text-[11px] uppercase tracking-[0.2em] cursor-pointer disabled:opacity-40">{loading ? 'Checking guest AI…' : 'Try as a guest'}</button></div>
      {error && <p role="alert" className="mt-4 text-sm text-vermillion">{error}</p>}
    </div>
  </section>;
}
