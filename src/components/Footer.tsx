'use client';

import { useI18n } from './I18nProvider';

export default function Footer() {
  const { t } = useI18n();

  return (
    <footer className="mt-20 pt-8 border-t border-rule flex flex-col items-center text-center gap-3">
      <div
        className="font-serif font-light text-[clamp(24px,4vw,32px)] tracking-tight leading-none select-none"
        style={{ fontVariationSettings: '"opsz" 144' }}
      >
        <span className="inline-block text-vermillion italic mr-0.5 -translate-y-0.5">&#x22B9;</span>{' '}
        <em className="italic text-vermillion font-normal">{t('app.name')}</em>
      </div>

      <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-faint leading-relaxed">
        {t('app.tagline')}
      </div>

      <em className="font-serif italic text-[13px] font-light normal-case tracking-normal text-ink-soft max-w-md mt-2">
        {t('footer.quote')}
      </em>

      <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-ink-faint/70 mt-3">
        {t('footer.brand')}
      </span>
    </footer>
  );
}
