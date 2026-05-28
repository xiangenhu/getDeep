'use client';

import { useState, useRef, useCallback } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useI18n } from './I18nProvider';
import UploadPhase from './UploadPhase';
import ConfigPanel from './ConfigPanel';
import LoadingState from './LoadingState';
import CinematicPresentation from './CinematicPresentation';

export default function Workspace() {
  const { image, setImage, phase, reset } = useAppStore();
  const { t } = useI18n();
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadError(t('drop.errorNotImage'));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setUploadError(t('drop.errorTooLarge'));
      return;
    }

    setUploadError(null);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Upload failed');
      }
      const data = await res.json();
      setImage({
        publicUrl: data.publicUrl,
        gcsPath: data.gcsPath,
        imageHash: data.imageHash,
        fileName: data.fileName,
        fileSize: data.fileSize,
        mediaType: data.mediaType,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  }, [setImage, t]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleReset = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    reset();
    if (inputRef.current) inputRef.current.value = '';
    setUploadError(null);
  }, [reset]);

  if (phase === 'presenting') {
    return <CinematicPresentation />;
  }

  if (phase === 'describing') {
    return <LoadingState titleKey="describe.loading" subtitleKey="describe.loadingSub" />;
  }

  if (phase === 'generating') {
    return <LoadingState />;
  }

  const dropZone = (
    <label
      className={`
        relative flex flex-col items-center justify-center
        text-center overflow-hidden transition-all duration-500
        ${image
          ? 'cursor-default'
          : `cursor-pointer border border-dashed aspect-[4/5] p-8
             ${isDragging
               ? 'border-vermillion border-solid bg-highlight scale-[1.01]'
               : 'border-ink-faint bg-paper-deep/40 hover:border-vermillion hover:bg-highlight'
             }`
        }
        ${isUploading ? 'pointer-events-none' : ''}
      `}
      onDrop={onDrop}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
    >
      {image ? (
        <img
          src={image.publicUrl}
          alt="Uploaded"
          className="w-full block img-shadow animate-[fadeIn_0.6s_ease]"
        />
      ) : isUploading ? (
        <div className="flex flex-col items-center gap-6 animate-[fadeIn_0.3s_ease]">
          <div className="w-3.5 h-3.5 rounded-full bg-vermillion animate-[breathe_1.6s_ease-in-out_infinite]" />
          <div className="font-serif italic font-light text-[20px] text-ink-soft">
            {t('drop.uploading')}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center transition-opacity duration-300">
          <svg
            className="w-12 h-12 mb-5 opacity-40 transition-opacity duration-300"
            viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.2"
          >
            <rect x="6" y="10" width="52" height="44" rx="1" />
            <circle cx="22" cy="24" r="4" />
            <path d="M6 46 L22 32 L36 44 L48 34 L58 44" />
          </svg>
          <div className="font-serif italic font-light text-[20px] text-ink-soft mb-2">
            {t('drop.title')}
          </div>
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint">
            {t('drop.hint')}
          </div>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
    </label>
  );

  const imageInfo = image && (
    <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint flex justify-between animate-[fadeIn_0.5s_ease]">
      <span>{image.fileName} &middot; {(image.fileSize / 1024).toFixed(0)} kb</span>
      <a
        onClick={handleReset}
        className="text-vermillion hover:underline cursor-pointer transition-colors duration-200"
      >
        {t('upload.change')}
      </a>
    </div>
  );

  const errorMsg = uploadError && (
    <div className="mt-4 p-4 border-l-[3px] border-vermillion bg-highlight
                    italic text-ink-soft font-serif text-[14px]
                    animate-[slideUp_0.3s_ease]">
      {uploadError}
    </div>
  );

  if (phase === 'landing' && !image) {
    return (
      <div className="flex flex-col items-center animate-[fadeIn_0.6s_ease]">
        <section className="text-center mb-12">
          <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermillion mb-5">
            <span className="text-ink-faint">&mdash; </span>{t('hero.eyebrow')}
          </div>
          <h1
            className="font-serif font-light italic text-[clamp(32px,5vw,52px)] leading-[1.1] tracking-tight text-ink mb-5 max-w-2xl mx-auto"
            style={{ fontVariationSettings: '"opsz" 144' }}
          >
            {t('hero.title')}
          </h1>
          <p className="text-[15px] text-ink-soft italic font-serif font-light leading-relaxed max-w-lg mx-auto">
            {t('hero.subtitle')}
          </p>
        </section>

        <div className="w-full max-w-sm">
          {dropZone}
          {errorMsg}
        </div>
      </div>
    );
  }

  return (
    <section className="max-w-[880px] mx-auto grid grid-cols-1 lg:grid-cols-[0.85fr_1fr] gap-8 lg:gap-14 items-start animate-[fadeIn_0.5s_ease]">
      <div className="lg:sticky lg:top-8 mx-auto w-full max-w-sm lg:max-w-none">
        {dropZone}
        {imageInfo}
        {errorMsg}
      </div>

      <div className="animate-[fadeIn_0.5s_ease_0.1s_both] mx-auto w-full max-w-sm lg:max-w-none">
        {phase === 'landing' && image && <UploadPhase />}
        {phase === 'configuring' && <ConfigPanel />}
      </div>
    </section>
  );
}
