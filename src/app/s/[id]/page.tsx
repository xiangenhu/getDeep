'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import type { FocusBox } from '@/lib/types';
import { BASE_DURATION, segStartTimes, computeShots, computeCamera, cameraStyles } from '@/lib/cinematics';

function getLayerOpacity(time: number, fadeIn: number, holdUntil: number, fadeOut: number): number {
  if (time < fadeIn) return 0;
  if (time < fadeIn + 1.5) return (time - fadeIn) / 1.5;
  if (time <= holdUntil) return 1;
  if (time <= fadeOut) return 1 - (time - holdUntil) / (fadeOut - holdUntil);
  return 0;
}

interface Creation {
  id: string;
  imageUrl: string;
  title: string;
  message: string;
  form_note: string;
  recipe: string;
  link?: string;
  linkLabel?: string;
  duration?: number;
  tone?: string;
  customVoice?: string;
  focus?: FocusBox[];
}

export default function SharedCreation() {
  const params = useParams<{ id: string }>();
  const [creation, setCreation] = useState<Creation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [narrate, setNarrate] = useState(false);
  const [narrating, setNarrating] = useState(false);
  const rafRef = useRef(0);
  const lastTsRef = useRef(0);
  const timeRef = useRef(0);
  const loopRef = useRef(true);
  const durationRef = useRef(BASE_DURATION);
  const timelineRef = useRef<HTMLDivElement>(null);
  const audioElsRef = useRef<HTMLAudioElement[]>([]);
  const triggeredRef = useRef<Set<number>>(new Set());
  const finishedRef = useRef<Set<number>>(new Set());
  const currentSegRef = useRef(-1);
  const prevTimeRef = useRef(0);
  const narrateRef = useRef(false);

  useEffect(() => { loopRef.current = loop; }, [loop]);
  useEffect(() => { narrateRef.current = narrate; }, [narrate]);

  const stopAllNarration = () => {
    audioElsRef.current.forEach(a => a.pause());
    triggeredRef.current.clear();
    finishedRef.current.clear();
    currentSegRef.current = -1;
  };

  const toggleNarrate = async () => {
    if (narrate) {
      setNarrate(false);
      stopAllNarration();
      return;
    }
    if (!audioElsRef.current.length && creation) {
      setNarrating(true);
      const segments = [creation.title, ...creation.message.split(/\n\n|\n/).map(l => l.trim()).filter(Boolean)];
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            segments,
            tone: creation.tone || '',
            customVoice: creation.customVoice || undefined,
          }),
        });
        if (!res.ok) throw new Error('tts failed');
        const data = await res.json();
        audioElsRef.current = (data.urls as string[]).map((url, idx) => {
          const a = new Audio(url);
          a.preload = 'auto';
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

  useEffect(() => {
    const els = audioElsRef.current;
    if (!narrate || !els.length) return;

    if (currentTime < prevTimeRef.current - 0.05) {
      stopAllNarration();
    }
    prevTimeRef.current = currentTime;

    if (!isPlaying) {
      const cur = currentSegRef.current;
      if (cur >= 0 && !els[cur].paused) els[cur].pause();
      return;
    }

    const starts = segStartTimes(durationRef.current, els.length);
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

    const cur = currentSegRef.current;
    if (cur >= 0 && els[cur].paused && !els[cur].ended) {
      els[cur].play().catch(() => {});
    }
  }, [currentTime, isPlaying, narrate]);

  useEffect(() => {
    return () => { audioElsRef.current.forEach(a => a.pause()); };
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/creation?id=${params.id}`);
        if (!res.ok) { setError('Reading not found.'); return; }
        const data = await res.json();
        durationRef.current = typeof data.duration === 'number' ? data.duration : BASE_DURATION;
        setCreation(data);
        setIsPlaying(true);
      } catch {
        setError('Failed to load reading.');
      }
    }
    if (params.id) load();
  }, [params.id]);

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

  const togglePlay = () => {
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

  const handleTimelineClick = (e: React.MouseEvent) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const newTime = ratio * durationRef.current;
    timeRef.current = newTime;
    setCurrentTime(newTime);
    lastTsRef.current = 0;
  };

  if (error) {
    return (
      <div className="fixed inset-0 bg-[#0a0e1a] flex items-center justify-center">
        <p className="font-serif italic text-white/50 text-[18px]">{error}</p>
      </div>
    );
  }

  if (!creation) {
    return (
      <div className="fixed inset-0 bg-[#0a0e1a] flex items-center justify-center">
        <div className="w-3 h-3 rounded-full bg-[#d05a3a] animate-pulse" />
      </div>
    );
  }

  const duration = creation.duration || BASE_DURATION;
  const scale = duration / BASE_DURATION;
  const s = (n: number) => n * scale;
  const lines = creation.message.split(/\n\n|\n/).filter(Boolean);
  const shots = computeShots(lines.length, creation.focus);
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
    <div className="fixed inset-0 bg-[#0a0e1a] select-none" style={{ fontFamily: 'system-ui, Georgia, serif' }}>
      {/* Image */}
      <div className="absolute inset-0 overflow-hidden" style={{ opacity: imageOpacity * 0.45 }}>
        <img src={creation.imageUrl} alt="" className="w-full h-full object-cover" style={{ transform: camCss.transform, transformOrigin: camCss.transformOrigin }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, #0a0e1a, rgba(10,14,26,0.4), transparent)' }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to right, rgba(10,14,26,0.6), transparent)' }} />
      </div>

      {/* Spotlight — brightens the object the current line is about, dims the rest */}
      <div className="absolute inset-0 pointer-events-none" style={{ background: camCss.spotlight, opacity: imageOpacity }} />

      {/* Title */}
      <div className="absolute bottom-[35%] left-[6%] right-[20%]" style={{ opacity: titleOpacity, transform: `translateY(${titleSlide}px)` }}>
        <h1 style={{ fontSize: 'clamp(32px, 6vw, 72px)', fontStyle: 'italic', fontWeight: 300, color: 'white', lineHeight: 1.05, letterSpacing: '-0.02em', textShadow: '0 2px 30px rgba(0,0,0,0.5)' }}>
          {creation.title}
        </h1>
      </div>

      {/* Message */}
      <div className="absolute top-[18%] left-[6%] right-[12%]" style={{ maxWidth: 640 }}>
        {lines.map((line, i) => {
          const lineStart = s(9) + i * s(2.2);
          const lineEnd = lineStart + (duration - s(14));
          const lineOpacity = getLayerOpacity(currentTime, lineStart, Math.min(lineEnd, s(25)), s(28));
          const lineSlide = Math.max(0, 1 - Math.min(1, (currentTime - lineStart) / 1.2)) * 18;
          return (
            <p key={i} style={{ fontSize: 'clamp(16px, 2.2vw, 22px)', color: 'rgba(255,255,255,0.9)', fontWeight: 300, lineHeight: 1.7, marginBottom: 20, opacity: lineOpacity, transform: `translateY(${lineSlide}px)`, textShadow: '0 1px 20px rgba(0,0,0,0.4)' }}>
              {line}
            </p>
          );
        })}
      </div>

      {/* Form note */}
      <div className="absolute bottom-[14%] left-[6%]" style={{ opacity: formNoteOpacity }}>
        <p style={{ fontStyle: 'italic', color: 'rgba(255,255,255,0.5)', fontSize: 'clamp(13px,1.4vw,16px)' }}>
          &mdash; {creation.form_note}
        </p>
      </div>

      {/* CTA button */}
      {creation.link && (
        <div className="absolute bottom-[24%] sm:bottom-[26%] left-[6%]"
          style={{ opacity: ctaOpacity, pointerEvents: ctaOpacity > 0.5 ? 'auto' : 'none' }}>
          <a href={creation.link} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-sm"
            style={{ background: '#d05a3a', color: 'white', fontFamily: 'monospace', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.16em', boxShadow: '0 4px 24px rgba(208,90,58,0.4)' }}>
            {creation.linkLabel || 'Watch now →'}
          </a>
        </div>
      )}

      {/* Credit */}
      <div className="absolute bottom-[14%] right-[6%] text-right" style={{ opacity: creditOpacity }}>
        <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.18em', fontFamily: 'monospace' }}>
          Subtext
        </p>
      </div>

      {/* Controls */}
      <div className="absolute bottom-0 left-0 right-0 flex items-center gap-4 px-6 py-4" style={{ background: 'rgba(10,14,26,0.8)', backdropFilter: 'blur(8px)' }}>
        <button onClick={togglePlay} className="w-9 h-9 flex items-center justify-center rounded-full cursor-pointer" style={{ background: 'rgba(255,255,255,0.1)' }}>
          {isPlaying ? (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="white"><rect x="2" y="1" width="3.5" height="12" rx="0.5"/><rect x="8.5" y="1" width="3.5" height="12" rx="0.5"/></svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="white"><path d="M3 1.5L12 7L3 12.5V1.5Z"/></svg>
          )}
        </button>
        <div ref={timelineRef} onClick={handleTimelineClick} className="flex-1 h-5 flex items-center cursor-pointer">
          <div className="w-full h-[3px] rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.15)' }}>
            <div className="h-full rounded-full" style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #d05a3a, #e07050)' }} />
          </div>
        </div>
        <div style={{ fontFamily: 'monospace', fontSize: 11, color: 'rgba(255,255,255,0.4)', minWidth: 70, textAlign: 'right' as const }}>
          {timeStr}
        </div>
        <button onClick={toggleNarrate} disabled={narrating} title="Narrate"
          className="cursor-pointer shrink-0 flex items-center disabled:opacity-50"
          style={{ color: narrate ? '#e07050' : 'rgba(255,255,255,0.4)' }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            {narrate && <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />}
            {narrate && <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />}
          </svg>
        </button>
        <button onClick={() => setLoop(l => !l)} title="Loop"
          className="cursor-pointer shrink-0 flex items-center"
          style={{ color: loop ? '#e07050' : 'rgba(255,255,255,0.4)' }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M17 2l4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" />
            <path d="M7 22l-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" />
          </svg>
        </button>
        <button onClick={replay} title="Replay"
          className="cursor-pointer shrink-0 flex items-center" style={{ color: 'rgba(255,255,255,0.4)' }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M1 4v6h6" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
        </button>
      </div>
    </div>
  );
}
