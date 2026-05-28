'use client';

import { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useI18n } from './I18nProvider';
import { LOCALES } from '@/lib/i18n';
import { THEMES, applyTheme } from '@/lib/profile';
import type { UserProfile, AppTheme } from '@/lib/profile';
import type { Locale } from '@/lib/i18n';

export default function ProfileEditor() {
  const { user, profile, saveProfile, setShowProfileEditor } = useAppStore();
  const { setLocale } = useI18n();

  const [lang, setLang] = useState<Locale>(profile?.defaultLanguage || 'en');
  const [theme, setTheme] = useState<AppTheme>(profile?.theme || 'dark');
  const [saving, setSaving] = useState(false);

  const isNew = !profile;

  const handleThemePreview = (t: AppTheme) => {
    setTheme(t);
    applyTheme(t);
  };

  const handleSave = async () => {
    setSaving(true);
    const newProfile: UserProfile = { defaultLanguage: lang, theme };
    setLocale(lang);
    await saveProfile(newProfile);
    setSaving(false);
  };

  const handleCancel = () => {
    if (profile) {
      applyTheme(profile.theme);
    }
    setShowProfileEditor(false);
  };

  return (
    <section className="flex items-center justify-center min-h-[60vh] animate-[fadeIn_0.5s_ease] px-4">
      <div className="w-full max-w-md">
        <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermillion mb-5 text-center">
          <span className="text-ink-faint">&mdash; </span>
          {isNew ? 'Welcome' : 'Edit Profile'}
        </div>

        {user && (
          <div className="flex items-center justify-center gap-3 mb-8">
            {user.picture && (
              <img
                src={user.picture}
                alt=""
                className="w-10 h-10 rounded-full opacity-90"
                referrerPolicy="no-referrer"
              />
            )}
            <div>
              <div className="font-serif text-[17px] text-ink">{user.name}</div>
              <div className="font-mono text-[10px] text-ink-faint uppercase tracking-[0.12em]">{user.email}</div>
            </div>
          </div>
        )}

        {/* Theme picker */}
        <div className="mb-7">
          <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint mb-3">
            Theme
          </label>
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => handleThemePreview(t.id)}
                className={`py-3 px-3 border rounded-sm text-center cursor-pointer
                           transition-all duration-200
                           ${theme === t.id
                             ? 'border-vermillion bg-highlight'
                             : 'border-rule hover:border-ink-faint'
                           }`}
              >
                <div className="text-xl mb-1">{t.emoji}</div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft">
                  {t.label}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Language */}
        <div className="mb-8">
          <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint mb-2">
            Default Language
          </label>
          <div className="relative">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Locale)}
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

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-3.5 border border-ink bg-ink text-paper
                       font-mono text-[11px] uppercase tracking-[0.2em]
                       cursor-pointer transition-all duration-200
                       hover:bg-vermillion-deep hover:border-vermillion-deep
                       disabled:opacity-40"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
          {!isNew && (
            <button
              onClick={handleCancel}
              className="py-3.5 px-6 border border-rule bg-transparent text-ink-soft
                         font-mono text-[11px] uppercase tracking-[0.2em]
                         cursor-pointer transition-all duration-200
                         hover:text-vermillion hover:border-vermillion"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
