'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useI18n } from './I18nProvider';
import { BASE_DURATION, segStartTimes, computeShots, computeCamera, cameraStyles } from '@/lib/cinematics';

const DURATION_OPTIONS = [30, 45, 60];

function getLayerOpacity(time: number, fadeIn: number, holdUntil: number, fadeOut: number): number {
  if (time < fadeIn) return 0;
  if (time < fadeIn + 1.5) return (time - fadeIn) / 1.5;
  if (time <= holdUntil) return 1;
  if (time <= fadeOut) return 1 - (time - holdUntil) / (fadeOut - holdUntil);
  return 0;
}

function QRCode({ url }: { url: string }) {
  const size = 120;
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(url)}&bgcolor=0a0e1a&color=ffffff&margin=0`;
  return <img src={qrApiUrl} alt="QR Code" width={size} height={size} className="rounded" />;
}

export default function CinematicPresentation() {
  const { content, image, recipe, reset, user, selectedLanguage, link, linkLabel, config, customVoice, duration: configuredDuration, movieUrl } = useAppStore();
  const { t } = useI18n();

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [loop, setLoop] = useState(true);
  const [duration, setDuration] = useState(configuredDuration);
  const [showShare, setShowShare] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [narrate, setNarrate] = useState(false);
  const [narrating, setNarrating] = useState(false);
  const rafRef = useRef(0);
  const lastTsRef = useRef(0);
  const timeRef = useRef(0);
  const loopRef = useRef(true);
  const durationRef = useRef(configuredDuration);
  const timelineRef = useRef<HTMLDivElement>(null);
  const audioElsRef = useRef<HTMLAudioElement[]>([]);
  const triggeredRef = useRef<Set<number>>(new Set());
  const finishedRef = useRef<Set<number>>(new Set());
  const currentSegRef = useRef(-1);
  const prevTimeRef = useRef(0);
  const narrateRef = useRef(false);

  useEffect(() => { loopRef.current = loop; }, [loop]);
  useEffect(() => { durationRef.current = duration; }, [duration]);
  useEffect(() => { narrateRef.current = narrate; }, [narrate]);

  // Segment text = [title, ...message lines] — one voice clip per piece
  const segmentTexts = content
    ? [content.title, ...content.message.split(/\n\n|\n/).map(l => l.trim()).filter(Boolean)]
    : [];

  const stopAllNarration = () => {
    audioElsRef.current.forEach(a => { a.pause(); });
    triggeredRef.current.clear();
    finishedRef.current.clear();
    currentSegRef.current = -1;
  };

  // Generate (or reuse cached) narration — one clip per text piece
  const toggleNarrate = async () => {
    if (narrate) {
      setNarrate(false);
      stopAllNarration();
      return;
    }
    if (!audioElsRef.current.length && segmentTexts.length) {
      setNarrating(true);
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            segments: segmentTexts,
            tone: config.voice === 'custom' ? '' : config.tone,
            customVoice: config.voice === 'custom' ? customVoice : undefined,
          }),
        });
        if (!res.ok) throw new Error('tts failed');
        const data = await res.json();
        audioElsRef.current = (data.urls as string[]).map((url, idx) => {
          const a = new Audio(url);
          a.preload = 'auto';
          // Mark a piece done when its clip ends (or fails) so the timeline can advance
          a.addEventListener('ended', () => finishedRef.current.add(idx));
          a.addEventListener('error', () => finishedRef.current.add(idx));
          return a;
        });
      } catch {
        setNarrating(false);
        return;
      }
      setNarrating(false);
    }
    triggeredRef.current.clear();
    finishedRef.current.clear();
    currentSegRef.current = -1;
    setNarrate(true);
  };

  // Play each piece's clip exactly when its text appears
  useEffect(() => {
    const els = audioElsRef.current;
    if (!narrate || !els.length) return;

    // Loop / rewind detected — reset triggers so clips fire again
    if (currentTime < prevTimeRef.current - 0.05) {
      stopAllNarration();
    }
    prevTimeRef.current = currentTime;

    if (!isPlaying) {
      const cur = currentSegRef.current;
      if (cur >= 0 && !els[cur].paused) els[cur].pause();
      return;
    }

    const starts = segStartTimes(duration, els.length);
    for (let i = 0; i < els.length; i++) {
      if (currentTime >= starts[i] && !triggeredRef.current.has(i)) {
        const prev = currentSegRef.current;
        if (prev >= 0 && prev !== i) els[prev].pause();
        els[i].currentTime = 0;
        els[i].play().catch(() => {});
        currentSegRef.current = i;
        triggeredRef.current.add(i);
      }
    }

    // Resume the active clip if it was paused (e.g. after a pause press)
    const cur = currentSegRef.current;
    if (cur >= 0 && els[cur].paused && !els[cur].ended) {
      els[cur].play().catch(() => {});
    }
  }, [currentTime, isPlaying, narrate, duration]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => { audioElsRef.current.forEach(a => a.pause()); };
  }, []);

  const tick = useCallback(function frame(timestamp: number) {
    if (!lastTsRef.current) lastTsRef.current = timestamp;
    const delta = (timestamp - lastTsRef.current) / 1000;
    lastTsRef.current = timestamp;

    const dur = durationRef.current;
    let next = timeRef.current + delta;

    // While narrating, hold the timeline just before the next piece until the
    // current piece's voice clip has finished, so new text never cuts it off.
    if (narrateRef.current) {
      const els = audioElsRef.current;
      const cur = currentSegRef.current;
      if (cur >= 0 && cur < els.length) {
        const nextStart = segStartTimes(dur, els.length)[cur + 1];
        if (nextStart !== undefined && next >= nextStart && !finishedRef.current.has(cur)) {
          next = nextStart - 0.01;
        }
      }
    }

    if (next >= dur) {
      const els = audioElsRef.current;
      const cur = currentSegRef.current;
      // Hold at the end until the final voice clip finishes, so narration is never cut off.
      const waitingForVoice = narrateRef.current && cur >= 0 && cur < els.length && !finishedRef.current.has(cur);
      if (waitingForVoice) {
        timeRef.current = dur - 0.01;
        setCurrentTime(dur - 0.01);
      } else if (loopRef.current) {
        timeRef.current = 0;
        setCurrentTime(0);
      } else {
        timeRef.current = dur;
        setCurrentTime(dur);
        setIsPlaying(false);
        return;
      }
    } else {
      timeRef.current = next;
      setCurrentTime(next);
    }

    rafRef.current = requestAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (isPlaying) {
      lastTsRef.current = 0;
      rafRef.current = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(rafRef.current);
  }, [isPlaying, tick]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const togglePlay = () => {
    // If stopped at the very end, a play press restarts from the top
    if (!isPlaying && timeRef.current >= durationRef.current) {
      timeRef.current = 0;
      setCurrentTime(0);
    }
    lastTsRef.current = 0;
    setIsPlaying(p => !p);
  };

  const replay = () => {
    timeRef.current = 0;
    setCurrentTime(0);
    lastTsRef.current = 0;
    setIsPlaying(true);
  };

  const changeDuration = (d: number) => {
    setDuration(d);
    durationRef.current = d;
    timeRef.current = 0;
    setCurrentTime(0);
    lastTsRef.current = 0;
    setIsPlaying(true);
  };

  const handleTimelineClick = (e: React.MouseEvent) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const newTime = ratio * durationRef.current;
    timeRef.current = newTime;
    setCurrentTime(newTime);
    lastTsRef.current = 0;
  };

  const goBack = () => {
    document.body.style.overflow = '';
    useAppStore.setState({ phase: 'configuring' });
  };

  const handleShare = async () => {
    if (shareUrl) {
      setShowShare(true);
      return;
    }
    // The movie was pooled at generate time — share its URL (serves a random variant).
    if (movieUrl) {
      setShareUrl(`${window.location.origin}${movieUrl}`);
      setShowShare(true);
      return;
    }
    if (!content || !image) return;

    setSaving(true);
    try {
      const res = await fetch('/api/creation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl: image.publicUrl,
          title: content.title,
          message: content.message,
          form_note: content.form_note,
          recipe,
          language: selectedLanguage,
          link: link || undefined,
          linkLabel: linkLabel || undefined,
          duration,
          tone: config.voice === 'custom' ? '' : config.tone,
          customVoice: config.voice === 'custom' ? customVoice : undefined,
          focus: content.focus,
          email: user?.email || 'anonymous',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const fullUrl = `${window.location.origin}${data.shareUrl}`;
        setShareUrl(fullUrl);
        setShowShare(true);
      }
    } catch { /* ignore */ }
    setSaving(false);
  };

  const copyLink = () => {
    if (shareUrl) navigator.clipboard.writeText(shareUrl);
  };

  if (!content || !image) return null;

  const lines = content.message.split(/\n\n|\n/).filter(Boolean);
  const scale = duration / BASE_DURATION;
  const s = (n: number) => n * scale;
  const shots = computeShots(lines.length, content.focus);
  const cam = computeCamera(currentTime, duration, shots);
  const camCss = cameraStyles(cam);
  const imageOpacity = getLayerOpacity(currentTime, 0, s(26), duration);
  const titleOpacity = getLayerOpacity(currentTime, s(2), s(11), s(13));
  const titleSlide = Math.max(0, 1 - Math.min(1, (currentTime - s(2)) / 1.5)) * 30;
  const formNoteOpacity = getLayerOpacity(currentTime, s(22), s(27), duration);
  const creditOpacity = getLayerOpacity(currentTime, s(26), duration - 1, duration);
  const ctaOpacity = getLayerOpacity(currentTime, s(16), duration, duration + 5);

  const sec = Math.floor(currentTime);
  const timeStr = `0:${String(sec).padStart(2, '0')} / 0:${String(duration).padStart(2, '0')}`;
  const progress = (currentTime / duration) * 100;

  return (
    <div className="fixed inset-0 z-50 bg-[#0a0e1a] select-none">
      {/* Image layer */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ opacity: imageOpacity * 0.45, transition: 'opacity 0.3s' }}
      >
        <img
          src={image.publicUrl}
          alt=""
          className="w-full h-full object-cover"
          style={{ transform: camCss.transform, transformOrigin: camCss.transformOrigin }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0e1a] via-[#0a0e1a]/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0e1a]/60 to-transparent" />
      </div>

      {/* Spotlight — brightens the object the current line is about, dims the rest */}
      <div className="absolute inset-0 pointer-events-none" style={{ background: camCss.spotlight, opacity: imageOpacity }} />

      {/* Title layer */}
      <div
        className="absolute bottom-[35%] left-[6%] right-[20%] pointer-events-none"
        style={{ opacity: titleOpacity, transform: `translateY(${titleSlide}px)` }}
      >
        <h1
          className="font-serif font-light italic text-white leading-[1.05] tracking-tight"
          style={{
            fontSize: 'clamp(28px, 6vw, 72px)',
            fontVariationSettings: '"opsz" 144',
            textShadow: '0 2px 30px rgba(0,0,0,0.5)',
          }}
        >
          {content.title}
        </h1>
      </div>

      {/* Message layer */}
      <div className="absolute top-[15%] sm:top-[18%] left-[5%] sm:left-[6%] right-[5%] sm:right-[12%] max-w-[640px] pointer-events-none">
        {lines.map((line, i) => {
          const lineStart = s(9) + i * s(2.2);
          const lineEnd = lineStart + (duration - s(9) - s(5));
          const lineOpacity = getLayerOpacity(currentTime, lineStart, Math.min(lineEnd, s(25)), s(28));
          const lineSlide = Math.max(0, 1 - Math.min(1, (currentTime - lineStart) / 1.2)) * 18;

          return (
            <p
              key={i}
              className="font-serif font-light text-white/90 mb-4 sm:mb-5 leading-relaxed"
              style={{
                fontSize: 'clamp(15px, 2.2vw, 22px)',
                opacity: lineOpacity,
                transform: `translateY(${lineSlide}px)`,
                textShadow: '0 1px 20px rgba(0,0,0,0.4)',
              }}
            >
              {line}
            </p>
          );
        })}
      </div>

      {/* Form note */}
      <div className="absolute bottom-[14%] left-[5%] sm:left-[6%] pointer-events-none" style={{ opacity: formNoteOpacity }}>
        <p className="font-serif italic text-white/50 text-[clamp(12px,1.4vw,16px)] mb-2">
          &mdash; {content.form_note}
        </p>
        {recipe && (
          <p className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.18em] text-white/25">
            {recipe}
          </p>
        )}
      </div>

      {/* CTA button */}
      {link && (
        <div
          className="absolute bottom-[24%] sm:bottom-[26%] left-[5%] sm:left-[6%]"
          style={{ opacity: ctaOpacity, pointerEvents: ctaOpacity > 0.5 ? 'auto' : 'none' }}
        >
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3
                       bg-[#d05a3a] hover:bg-[#e07050] text-white
                       font-mono text-[12px] uppercase tracking-[0.16em] rounded-sm
                       transition-all duration-200 hover:scale-[1.03]"
            style={{ boxShadow: '0 4px 24px rgba(208,90,58,0.4)' }}
          >
            {linkLabel || t('cinema.cta')}
          </a>
        </div>
      )}

      {/* Credit */}
      <div className="absolute bottom-[14%] right-[5%] sm:right-[6%] text-right pointer-events-none" style={{ opacity: creditOpacity }}>
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">Subtext</p>
      </div>

      {/* Top actions */}
      <div className="absolute top-4 sm:top-5 left-4 sm:left-5 right-4 sm:right-5 flex justify-between items-center z-10">
        <button
          onClick={goBack}
          className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-white/50
                     hover:text-white transition-colors duration-200 cursor-pointer py-1"
        >
          {t('cinema.back')}
        </button>
        <div className="flex items-center gap-4">
          <button
            onClick={toggleNarrate}
            disabled={narrating}
            className={`font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em]
                       transition-colors duration-200 cursor-pointer py-1 flex items-center gap-1.5
                       disabled:opacity-50
                       ${narrate ? 'text-[#e07050]' : 'text-white/50 hover:text-white'}`}
            title={t('cinema.narrate')}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              {narrate && <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />}
              {narrate && <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />}
            </svg>
            {narrating ? t('cinema.narrating') : t('cinema.narrate')}
          </button>
          <button
            onClick={() => setLoop(l => !l)}
            className={`font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em]
                       transition-colors duration-200 cursor-pointer py-1 flex items-center gap-1.5
                       ${loop ? 'text-[#e07050]' : 'text-white/50 hover:text-white'}`}
            title={loop ? t('cinema.loopOn') : t('cinema.loopOff')}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M17 2l4 4-4 4" />
              <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
              <path d="M7 22l-4-4 4-4" />
              <path d="M21 13v1a4 4 0 0 1-4 4H3" />
            </svg>
            {loop ? t('cinema.loopOn') : t('cinema.loopOff')}
          </button>
          <button
            onClick={handleShare}
            disabled={saving}
            className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-white/50
                       hover:text-white transition-colors duration-200 cursor-pointer py-1
                       disabled:opacity-30"
          >
            {saving ? 'Saving…' : 'Share'}
          </button>
          <button
            onClick={replay}
            className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-white/50
                       hover:text-white transition-colors duration-200 cursor-pointer py-1"
          >
            {t('cinema.replay')}
          </button>
        </div>
      </div>

      {/* Share modal */}
      {showShare && shareUrl && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="bg-[#1a1b22] border border-white/10 rounded-lg p-6 sm:p-8 max-w-sm w-[90%] text-center animate-[fadeIn_0.3s_ease]">
            <h3 className="font-serif italic text-white text-[20px] mb-5">Share this reading</h3>

            <div className="flex justify-center mb-5">
              <QRCode url={shareUrl} />
            </div>

            <div className="flex items-center gap-2 mb-5">
              <input
                readOnly
                value={shareUrl}
                className="flex-1 bg-white/5 border border-white/10 text-white/80 text-[13px] font-mono
                           px-3 py-2.5 rounded focus:outline-none"
              />
              <button
                onClick={copyLink}
                className="px-4 py-2.5 bg-white/10 border border-white/10 text-white text-[11px]
                           font-mono uppercase tracking-[0.14em] rounded cursor-pointer
                           hover:bg-white/20 transition-colors duration-200"
              >
                Copy
              </button>
            </div>

            <button
              onClick={() => setShowShare(false)}
              className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/40
                         hover:text-white transition-colors duration-200 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Bottom controls */}
      <div className="absolute bottom-0 left-0 right-0 flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3 sm:py-4 bg-[#0a0e1a]/80 backdrop-blur-sm z-10">
        <button
          onClick={togglePlay}
          className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full
                     bg-white/10 hover:bg-white/20 transition-colors duration-200 cursor-pointer shrink-0"
        >
          {isPlaying ? (
            <svg width="12" height="12" viewBox="0 0 14 14" fill="white">
              <rect x="2" y="1" width="3.5" height="12" rx="0.5" />
              <rect x="8.5" y="1" width="3.5" height="12" rx="0.5" />
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 14 14" fill="white">
              <path d="M3 1.5L12 7L3 12.5V1.5Z" />
            </svg>
          )}
        </button>

        <div
          ref={timelineRef}
          onClick={handleTimelineClick}
          className="flex-1 h-8 flex items-center cursor-pointer group"
        >
          <div className="w-full h-[3px] group-hover:h-[5px] bg-white/15 rounded-full overflow-hidden transition-all duration-200">
            <div
              className="h-full rounded-full transition-none"
              style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #d05a3a, #e07050)' }}
            />
          </div>
        </div>

        <div className="font-mono text-[10px] sm:text-[11px] text-white/40 tabular-nums min-w-[60px] text-right shrink-0">
          {timeStr}
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {DURATION_OPTIONS.map((d) => (
            <button
              key={d}
              onClick={() => changeDuration(d)}
              className={`font-mono text-[9px] sm:text-[10px] tracking-[0.1em] px-1.5 py-1 rounded cursor-pointer
                         transition-colors duration-200
                         ${duration === d ? 'text-[#e07050]' : 'text-white/35 hover:text-white/70'}`}
            >
              {d}s
            </button>
          ))}
        </div>

        <button
          onClick={reset}
          className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.14em] text-white/40
                     hover:text-white transition-colors duration-200 cursor-pointer shrink-0"
        >
          New
        </button>
      </div>
    </div>
  );
}
