'use client';

import { useAppStore } from '@/store/useAppStore';
import { useI18n } from './I18nProvider';

interface LoadingStateProps {
  titleKey?: string;
  subtitleKey?: string;
}

export default function LoadingState({ titleKey, subtitleKey }: LoadingStateProps) {
  const recipe = useAppStore((s) => s.recipe);
  const { t } = useI18n();

  return (
    <section className="flex flex-col items-center justify-center gap-5 py-16 px-5 animate-[fadeIn_0.4s_ease]">
      <div className="w-3 h-3 rounded-full bg-vermillion animate-[breathe_1.6s_ease-in-out_infinite]" />
      <div className="font-serif italic font-light text-[20px] text-ink-soft">
        {t(titleKey || 'loading.title')}
      </div>
      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-faint text-center max-w-md">
        {subtitleKey ? t(subtitleKey) : (recipe || t('loading.fallback'))}
      </div>
    </section>
  );
}
