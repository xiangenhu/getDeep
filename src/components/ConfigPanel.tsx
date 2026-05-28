'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useI18n } from './I18nProvider';
import { TONE, AUDIENCE, CONTEXT, VOICE, findInClusters, type ClusteredAxis, type AudienceFacet, type TaxonomyCluster } from '@/lib/taxonomies';
import type { Locale } from '@/lib/i18n';

const LANGUAGE_VOICE_MAP: Record<Locale, string[]> = {
  en: ['english'],
  zh: ['chinese'],
  es: ['spanish'],
  fr: ['french'],
  ja: ['japanese'],
  ar: ['arabic_persian'],
  de: ['german_russian'],
  ru: ['german_russian'],
};

const selectStyle = {
  backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'><path d='M1 1L6 6L11 1' stroke='%238a7f6f' stroke-width='1' fill='none'/></svg>")`,
  backgroundRepeat: 'no-repeat' as const,
  backgroundPosition: 'right 14px center',
};

function ClusteredSelect({
  label,
  axis,
  value,
  onChange,
  tLabel,
  prefix,
}: {
  label: string;
  axis: ClusteredAxis;
  value: string;
  onChange: (v: string) => void;
  tLabel: (id: string) => string;
  prefix: string;
}) {
  const selected = findInClusters(axis, value);

  return (
    <div className="flex flex-col gap-2">
      <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermillion">
        <span className="text-ink-faint">&mdash; </span>{label}
      </div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full py-2.5 pl-3.5 pr-10 border border-rule
                   bg-paper-deep font-serif text-[15px] text-ink
                   cursor-pointer rounded-none appearance-none
                   hover:border-ink-faint focus:outline-none focus:border-vermillion
                   transition-colors duration-200"
        style={selectStyle}
      >
        {axis.clusters.map((cluster) => (
          <optgroup key={cluster.id} label={tLabel(`${prefix}.${cluster.id}`)}>
            {cluster.values.map((v) => (
              <option key={v.id} value={v.id}>{tLabel(`${prefix}.${v.id}`)}</option>
            ))}
          </optgroup>
        ))}
      </select>
      {selected?.gloss && selected.id !== 'none' && (
        <div className="font-serif italic text-[13px] text-ink-faint leading-snug pl-0.5 animate-[fadeIn_0.3s_ease]">
          {selected.gloss}
        </div>
      )}
    </div>
  );
}

function VoiceSelect({
  label,
  value,
  onChange,
  selectedLanguage,
  customVoice,
  setCustomVoice,
  t,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  selectedLanguage: Locale;
  customVoice: string;
  setCustomVoice: (v: string) => void;
  t: (key: string) => string;
}) {
  const selected = findInClusters(VOICE, value);
  const matchingClusterIds = LANGUAGE_VOICE_MAP[selectedLanguage] || ['english'];
  const matchingClusters: TaxonomyCluster[] = VOICE.clusters.filter(c => matchingClusterIds.includes(c.id));

  const available = value === 'none' || value === 'custom' || matchingClusters.some(c => c.values.some(v => v.id === value));
  useEffect(() => {
    if (!available) onChange('none');
  }, [available, onChange]);

  return (
    <div className="flex flex-col gap-2">
      <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermillion">
        <span className="text-ink-faint">&mdash; </span>{label}
      </div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full py-2.5 pl-3.5 pr-10 border border-rule
                   bg-paper-deep font-serif text-[15px] text-ink
                   cursor-pointer rounded-none appearance-none
                   hover:border-ink-faint focus:outline-none focus:border-vermillion
                   transition-colors duration-200"
        style={selectStyle}
      >
        <option value="none">{t('voice.none')}</option>
        {matchingClusters.map((cluster) => (
          <optgroup key={cluster.id} label={cluster.label}>
            {cluster.values.filter(v => v.id !== 'none').map((v) => (
              <option key={v.id} value={v.id}>{v.label}</option>
            ))}
          </optgroup>
        ))}
        <option value="custom">{t('voice.other')}</option>
      </select>
      {value === 'custom' ? (
        <input
          type="text"
          value={customVoice}
          onChange={(e) => setCustomVoice(e.target.value)}
          placeholder={t('voice.otherHint')}
          className="w-full py-2.5 px-3.5 border border-rule bg-paper-deep
                     font-serif text-[14.5px] text-ink placeholder:text-ink-faint/60 placeholder:italic
                     focus:outline-none focus:border-vermillion transition-colors duration-200
                     animate-[fadeIn_0.3s_ease]"
        />
      ) : selected?.gloss && selected.id !== 'none' && (
        <div className="font-serif italic text-[13px] text-ink-faint leading-snug pl-0.5 animate-[fadeIn_0.3s_ease]">
          {selected.gloss}
        </div>
      )}
    </div>
  );
}

function FacetSelect({
  facet,
  value,
  onChange,
  unmarkedLabel,
  tLabel,
}: {
  facet: AudienceFacet;
  value: string | null;
  onChange: (v: string | null) => void;
  unmarkedLabel: string;
  tLabel: (id: string) => string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-ink-faint">
        {tLabel(`tax.audience.${facet.id}`)}
      </div>
      <select
        value={value || ''}
        onChange={(e) => onChange(e.target.value || null)}
        className="w-full py-2.5 pl-3.5 pr-10 border border-rule
                   bg-paper-deep font-serif text-[14.5px] text-ink
                   cursor-pointer rounded-none appearance-none
                   hover:border-ink-faint focus:outline-none focus:border-vermillion
                   transition-colors duration-200"
        style={selectStyle}
      >
        <option value="">{unmarkedLabel}</option>
        {facet.values.map((v) => (
          <option key={v.id} value={v.id} title={v.gloss}>{tLabel(`tax.audience.${v.id}`)}</option>
        ))}
      </select>
    </div>
  );
}

const DURATION_OPTIONS = [30, 45, 60];

export default function ConfigPanel() {
  const { image, config, setConfig, setAudienceFacet, generate, surprise, suggestConfig, isSuggesting, imageDescription, error, selectedLanguage, customVoice, setCustomVoice, duration, setDuration } = useAppStore();
  const { t } = useI18n();

  const tLabel = (key: string) => {
    const translated = t(key);
    return translated === key ? key.split('.').pop() || key : translated;
  };

  return (
    <div className="flex flex-col gap-7">
      <ClusteredSelect label={t('config.tone')} axis={TONE} value={config.tone} onChange={(v) => setConfig({ tone: v })} tLabel={tLabel} prefix="tax.tone" />

      <div className="flex flex-col gap-2">
        <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermillion">
          <span className="text-ink-faint">&mdash; </span>{t('config.audience')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
          {AUDIENCE.facets.map((facet) => (
            <FacetSelect
              key={facet.id}
              facet={facet}
              value={config.audience[facet.id]}
              onChange={(v) => setAudienceFacet(facet.id, v)}
              unmarkedLabel={t('config.unmarked')}
              tLabel={tLabel}
            />
          ))}
        </div>
      </div>

      <ClusteredSelect label={t('config.context')} axis={CONTEXT} value={config.context} onChange={(v) => setConfig({ context: v })} tLabel={tLabel} prefix="tax.context" />

      <VoiceSelect label={t('config.voice')} value={config.voice} onChange={(v) => setConfig({ voice: v })} selectedLanguage={selectedLanguage} customVoice={customVoice} setCustomVoice={setCustomVoice} t={t} />

      <div className="flex flex-col gap-2">
        <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermillion">
          <span className="text-ink-faint">&mdash; </span>{t('config.length')}
        </div>
        <div className="flex items-center gap-2">
          {DURATION_OPTIONS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDuration(d)}
              className={`font-mono text-[13px] py-2 px-4 border rounded-none cursor-pointer
                         transition-colors duration-200
                         ${duration === d
                           ? 'border-vermillion text-vermillion bg-highlight'
                           : 'border-rule text-ink-soft hover:border-ink-faint'}`}
            >
              {d}s
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap mt-1">
        <button
          onClick={generate}
          disabled={!image}
          className="font-mono text-[11px] uppercase tracking-[0.2em]
                     py-3.5 px-7 border border-ink bg-ink text-paper
                     cursor-pointer transition-all duration-300
                     hover:bg-vermillion-deep hover:border-vermillion-deep active:scale-[0.98]
                     disabled:opacity-20 disabled:cursor-not-allowed disabled:hover:bg-ink disabled:hover:border-ink"
        >
          {t('config.generate')}
        </button>
        {imageDescription && (
          <button
            onClick={suggestConfig}
            disabled={isSuggesting}
            className="font-mono text-[11px] uppercase tracking-[0.2em]
                       py-3.5 px-7 border border-vermillion bg-transparent text-vermillion
                       cursor-pointer transition-all duration-300
                       hover:bg-vermillion hover:text-paper active:scale-[0.98]
                       disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isSuggesting ? t('config.aiSuggesting') : t('config.aiSuggest')}
          </button>
        )}
        <button
          onClick={surprise}
          className="font-mono text-[11px] uppercase tracking-[0.2em]
                     py-3.5 px-7 border border-rule bg-transparent text-ink-soft
                     cursor-pointer transition-all duration-300
                     hover:text-vermillion hover:border-vermillion active:scale-[0.98]"
        >
          {t('config.surprise')}
        </button>
      </div>

      {error && (
        <div className="p-5 border-l-[3px] border-vermillion bg-highlight italic text-ink-soft font-serif text-[14px] animate-[slideUp_0.3s_ease]">
          {error}
        </div>
      )}
    </div>
  );
}
