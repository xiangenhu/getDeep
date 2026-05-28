// Cinematic camera + spotlight math shared by the React players.
// Given the per-line focus boxes from the LLM, it produces, for any point in
// time, where the "camera" should sit (pan/zoom) and how to shape the spotlight
// that brightens the focal object while dimming the rest of the frame.
//
// NOTE: the baked standalone movie (src/lib/movieHtml.ts) reimplements this same
// logic in plain JS so shared movies behave identically with no imports. Keep the
// two in sync when changing the feel.

import type { FocusBox } from './types';

export const BASE_DURATION = 30;

// On-screen appearance time of each segment ([title, ...message lines]).
// Mirrors the text fade-in cues in the players.
export function segStartTimes(dur: number, count: number): number[] {
  const sc = dur / BASE_DURATION;
  return Array.from({ length: count }, (_, i) => (i === 0 ? 2 : 9 + (i - 1) * 2.2) * sc);
}

export interface Shot {
  cx: number; // focal center x (0..1)
  cy: number; // focal center y (0..1)
  zoom: number; // camera scale (>= 1)
  rx: number; // spotlight horizontal radius (fraction of frame width)
  ry: number; // spotlight vertical radius (fraction of frame height)
  spot: number; // spotlight strength (0 = whole frame lit, 1 = full spotlight)
}

export type Camera = Shot;

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(p: number): number {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  return p * p * (3 - 2 * p);
}

// Establishing shot: whole image, centered, barely-there spotlight.
const WIDE: Shot = { cx: 0.5, cy: 0.5, zoom: 1.04, rx: 0.95, ry: 0.95, spot: 0 };

function isValidBox(b: FocusBox | null | undefined): b is FocusBox {
  return (
    !!b &&
    [b.x, b.y, b.w, b.h].every((n) => typeof n === 'number' && Number.isFinite(n)) &&
    b.w > 0 &&
    b.h > 0
  );
}

function boxToShot(b: FocusBox): Shot {
  const w = clamp(b.w, 0.05, 1);
  const h = clamp(b.h, 0.05, 1);
  const cx = clamp(b.x + w / 2, 0, 1);
  const cy = clamp(b.y + h / 2, 0, 1);
  // Smaller objects get pushed in harder so they fill the frame.
  const zoom = clamp(0.66 / Math.max(w, h), 1.12, 1.85);
  const rx = clamp(w * zoom * 0.85, 0.26, 0.6);
  const ry = clamp(h * zoom * 0.85, 0.26, 0.62);
  return { cx, cy, zoom, rx, ry, spot: 1 };
}

// Build one shot per segment: shots[0] is the title's wide establishing shot,
// shots[i>0] frames the object that message line i-1 is about.
export function computeShots(lineCount: number, focus?: FocusBox[] | null): Shot[] {
  const shots: Shot[] = [WIDE];
  for (let i = 0; i < lineCount; i++) {
    const b = focus?.[i];
    shots.push(isValidBox(b) ? boxToShot(b) : { ...WIDE });
  }
  return shots;
}

// Where the camera/spotlight should be at time t. Glides between consecutive
// shots over a short window, with a slow continuous push-in for life.
export function computeCamera(t: number, dur: number, shots: Shot[]): Camera {
  if (!shots.length) return { ...WIDE };
  const starts = segStartTimes(dur, shots.length);
  const sc = dur / BASE_DURATION;
  const trans = 1.5 * sc;

  let k = 0;
  for (let i = 0; i < starts.length; i++) {
    if (t >= starts[i]) k = i;
  }

  const prev = shots[Math.max(k - 1, 0)];
  const cur = shots[k];
  const p = smoothstep((t - starts[k]) / trans);
  const drift = (t / dur) * 0.05;

  return {
    cx: lerp(prev.cx, cur.cx, p),
    cy: lerp(prev.cy, cur.cy, p),
    zoom: lerp(prev.zoom, cur.zoom, p) + drift,
    rx: lerp(prev.rx, cur.rx, p),
    ry: lerp(prev.ry, cur.ry, p),
    spot: lerp(prev.spot, cur.spot, p),
  };
}

// CSS for the focal image (transform) and the spotlight overlay (gradient).
export function cameraStyles(cam: Camera): {
  transform: string;
  transformOrigin: string;
  spotlight: string;
} {
  const cx = (cam.cx * 100).toFixed(2);
  const cy = (cam.cy * 100).toFixed(2);
  const dark = (0.6 * cam.spot).toFixed(3);
  const lift = (0.12 * cam.spot).toFixed(3);
  const spotlight =
    `radial-gradient(ellipse ${(cam.rx * 100).toFixed(1)}% ${(cam.ry * 100).toFixed(1)}% at ${cx}% ${cy}%, ` +
    `rgba(255,255,255,${lift}) 0%, rgba(255,255,255,0) 42%, rgba(10,14,26,0) 58%, rgba(10,14,26,${dark}) 100%)`;
  return {
    transform: `scale(${cam.zoom.toFixed(3)})`,
    transformOrigin: `${cx}% ${cy}%`,
    spotlight,
  };
}
