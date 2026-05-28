'use client';

import { useAppStore } from '@/store/useAppStore';
import { useI18n } from './I18nProvider';

export default function Header() {
  const user = useAppStore((s) => s.user);
  const signOut = useAppStore((s) => s.signOut);
  const setShowProfileEditor = useAppStore((s) => s.setShowProfileEditor);
  const { t } = useI18n();

  if (!user) return null;

  return (
    <header className="flex justify-center pb-4 mb-6 sm:mb-8">
      <div className="flex items-center gap-2.5 flex-wrap justify-center">
        {user.picture && (
          <img
            src={user.picture}
            alt=""
            className="w-5 h-5 rounded-full opacity-80"
            referrerPolicy="no-referrer"
          />
        )}
        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-faint">
          {user.name || user.email}
        </span>
        <span className="text-rule">&middot;</span>
        <button
          onClick={() => setShowProfileEditor(true)}
          className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-faint
                     hover:text-vermillion transition-colors duration-200 cursor-pointer"
        >
          profile
        </button>
        <span className="text-rule">&middot;</span>
        <button
          onClick={signOut}
          className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-faint
                     hover:text-vermillion transition-colors duration-200 cursor-pointer"
        >
          {t('header.signOut')}
        </button>
      </div>
    </header>
  );
}
