'use client';

import { useAppStore } from '@/store/useAppStore';
import { useI18n } from './I18nProvider';
import { LOCALES } from '@/lib/i18n';

export default function UploadPhase() {
  const { background, goal, link, linkLabel, selectedLanguage, setBackground, setGoal, setLink, setLinkLabel, setSelectedLanguage, describeImage, error } = useAppStore();
  const { t, setLocale } = useI18n();

  const handleLanguageChange = (code: string) => {
    const locale = code as typeof selectedLanguage;
    setSelectedLanguage(locale);
    setLocale(locale);
  };

  return (
    <div className="flex flex-col gap-8 animate-[fadeIn_0.5s_ease]">
      <div>
        <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint mb-2">
          {t('upload.language')}
        </label>
        <div className="relative">
          <select
            value={selectedLanguage}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="w-full appearance-none bg-paper-deep border border-rule px-4 py-3
                       font-serif text-[15px] text-ink
                       focus:outline-none focus:border-vermillion focus:ring-0
                       transition-colors duration-200 cursor-pointer"
          >
            {LOCALES.map((loc) => (
              <option key={loc.code} value={loc.code}>
                {loc.nativeLabel} — {loc.label}
              </option>
            ))}
          </select>
          <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-faint" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M4 6l4 4 4-4" />
          </svg>
        </div>
      </div>

      <div>
        <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint mb-2">
          {t('upload.background')}
        </label>
        <textarea
          value={background}
          onChange={(e) => setBackground(e.target.value)}
          placeholder={t('upload.backgroundHint')}
          rows={3}
          className="w-full bg-paper-deep border border-rule px-4 py-3
                     font-serif text-[15px] text-ink placeholder:text-ink-faint/60 placeholder:italic
                     focus:outline-none focus:border-vermillion focus:ring-0
                     resize-none transition-colors duration-200"
        />
      </div>

      <div>
        <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint mb-2">
          {t('upload.goal')}
        </label>
        <textarea
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder={t('upload.goalHint')}
          rows={2}
          className="w-full bg-paper-deep border border-rule px-4 py-3
                     font-serif text-[15px] text-ink placeholder:text-ink-faint/60 placeholder:italic
                     focus:outline-none focus:border-vermillion focus:ring-0
                     resize-none transition-colors duration-200"
        />
      </div>

      <div>
        <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint mb-2">
          {t('upload.link')}
        </label>
        <input
          type="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder={t('upload.linkHint')}
          className="w-full bg-paper-deep border border-rule px-4 py-3 mb-2
                     font-serif text-[15px] text-ink placeholder:text-ink-faint/60 placeholder:italic
                     focus:outline-none focus:border-vermillion focus:ring-0
                     transition-colors duration-200"
        />
        {link && (
          <input
            type="text"
            value={linkLabel}
            onChange={(e) => setLinkLabel(e.target.value)}
            placeholder={t('upload.linkLabelHint')}
            className="w-full bg-paper-deep border border-rule px-4 py-3
                       font-serif text-[15px] text-ink placeholder:text-ink-faint/60 placeholder:italic
                       focus:outline-none focus:border-vermillion focus:ring-0
                       transition-colors duration-200 animate-[fadeIn_0.3s_ease]"
          />
        )}
      </div>

      {error && (
        <div className="p-4 border-l-[3px] border-vermillion bg-highlight
                        italic text-ink-soft font-serif text-[14px]
                        animate-[slideUp_0.3s_ease]">
          {error}
        </div>
      )}

      <button
        onClick={() => describeImage()}
        className="w-full py-4 flex items-center justify-center gap-3
                   border border-ink bg-ink text-paper
                   font-mono text-[12px] uppercase tracking-[0.2em]
                   cursor-pointer transition-all duration-200
                   hover:bg-vermillion-deep hover:border-vermillion-deep"
      >
        {t('upload.submit')}
      </button>
    </div>
  );
}
