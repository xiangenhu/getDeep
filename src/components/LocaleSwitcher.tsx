'use client';

import { useI18n } from './I18nProvider';
import { LOCALES } from '@/lib/i18n';

export default function LocaleSwitcher() {
  const { locale, setLocale } = useI18n();

  return (
    <select
      value={locale}
      onChange={(e) => setLocale(e.target.value as typeof locale)}
      className="py-1 pl-2 pr-6 border border-rule bg-transparent
                 font-mono text-[9px] uppercase tracking-[0.14em] text-ink-faint
                 cursor-pointer rounded-none appearance-none
                 hover:border-ink-faint focus:outline-none focus:border-vermillion
                 transition-colors duration-200"
      style={{
        backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='8' height='5' viewBox='0 0 8 5'><path d='M1 1L4 4L7 1' stroke='%238a7f6f' stroke-width='0.8' fill='none'/></svg>")`,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 6px center',
      }}
      aria-label="Language"
    >
      {LOCALES.map((l) => (
        <option key={l.code} value={l.code}>
          {l.nativeLabel}
        </option>
      ))}
    </select>
  );
}
