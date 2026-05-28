// Renders a self-contained cinematic movie as a single HTML document:
// the background image and every voice clip are embedded as base64 data URIs,
// so the file plays with no server, framework, or network access.

import type { FocusBox } from './types';

export interface MovieHtmlPiece {
  kind: 'title' | 'line';
  text: string;
  start: number;
  audio: string | null; // base64 data URI, or null when narration is unavailable
}

export interface MovieHtmlInput {
  title: string;
  formNote: string;
  duration: number;
  image: string; // base64 data URI
  pieces: MovieHtmlPiece[];
  focus?: FocusBox[]; // one object box per message line — drives the cinematic camera
  link?: string;
  linkLabel?: string;
}

// JSON embedded in a <script> must not contain a literal </script> or a lone "<".
function safeJson(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderMovieHtml(input: MovieHtmlInput): string {
  const data = safeJson({
    duration: input.duration,
    pieces: input.pieces,
    focus: input.focus || [],
    link: input.link || null,
    linkLabel: input.linkLabel || null,
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${escapeHtml(input.title)}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { height: 100%; background: #0a0e1a; overflow: hidden; }
  body { font-family: Georgia, 'Times New Roman', serif; color: #fff; -webkit-user-select: none; user-select: none; }
  #stage { position: fixed; inset: 0; }
  #bg { position: absolute; inset: 0; overflow: hidden; opacity: 0; transition: opacity .3s; }
  #bg img { width: 100%; height: 100%; object-fit: cover; transform-origin: center; }
  #bg .grad-b { position: absolute; inset: 0; background: linear-gradient(to top, #0a0e1a, rgba(10,14,26,.4) 50%, transparent); }
  #bg .grad-l { position: absolute; inset: 0; background: linear-gradient(to right, rgba(10,14,26,.6), transparent); }
  #spot { position: absolute; inset: 0; pointer-events: none; opacity: 0; }
  #title { position: absolute; left: 6%; right: 20%; bottom: 35%; opacity: 0;
           font-style: italic; font-weight: 300; line-height: 1.05; letter-spacing: -.01em;
           font-size: clamp(28px, 6vw, 72px); text-shadow: 0 2px 30px rgba(0,0,0,.5); }
  #lines { position: absolute; top: 16%; left: 6%; right: 12%; max-width: 640px; }
  #lines p { opacity: 0; margin-bottom: 1.1rem; font-weight: 300; line-height: 1.7; color: rgba(255,255,255,.9);
             font-size: clamp(15px, 2.2vw, 22px); text-shadow: 0 1px 20px rgba(0,0,0,.4); }
  #note { position: absolute; left: 6%; bottom: 13%; opacity: 0; font-style: italic;
          color: rgba(255,255,255,.5); font-size: clamp(12px,1.4vw,16px); }
  #cta { position: absolute; left: 6%; bottom: 24%; opacity: 0; }
  #cta a { display: inline-flex; align-items: center; padding: 12px 24px; background: #d05a3a; color: #fff;
           text-decoration: none; font-family: ui-monospace, monospace; font-size: 12px; text-transform: uppercase;
           letter-spacing: .16em; border-radius: 2px; box-shadow: 0 4px 24px rgba(208,90,58,.4); }
  #credit { position: absolute; right: 6%; bottom: 13%; font-family: ui-monospace, monospace; font-size: 10px;
            text-transform: uppercase; letter-spacing: .18em; color: rgba(255,255,255,.3); }
  #play { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
          background: rgba(10,14,26,.6); cursor: pointer; z-index: 10; backdrop-filter: blur(2px); }
  #play div { width: 76px; height: 76px; border-radius: 50%; background: rgba(255,255,255,.12);
              display: flex; align-items: center; justify-content: center; }
  #play svg { margin-left: 6px; }
  #play.hidden { display: none; }
</style>
</head>
<body>
<div id="stage">
  <div id="bg"><img id="bgimg" alt="" /><div class="grad-b"></div><div class="grad-l"></div></div>
  <div id="spot"></div>
  <h1 id="title"></h1>
  <div id="lines"></div>
  <div id="note">&mdash; ${escapeHtml(input.formNote)}</div>
  <div id="cta"></div>
  <div id="credit">Subtext</div>
</div>
<div id="play"><div><svg width="26" height="26" viewBox="0 0 14 14" fill="#fff"><path d="M3 1.5L12 7L3 12.5V1.5Z"/></svg></div></div>
<img id="src" alt="" style="display:none" src="${input.image}" />
<script>
(function () {
  var M = ${data};
  var bgimg = document.getElementById('bgimg');
  bgimg.src = document.getElementById('src').src;
  var bg = document.getElementById('bg');
  var titleEl = document.getElementById('title');
  var linesEl = document.getElementById('lines');
  var noteEl = document.getElementById('note');
  var ctaEl = document.getElementById('cta');
  var playBtn = document.getElementById('play');
  var spot = document.getElementById('spot');
  var dur = M.duration;

  // Cinematic camera + spotlight — mirrors src/lib/cinematics.ts. As each line
  // appears, the camera pushes in on the object it is about and a spotlight
  // brightens it while the rest of the frame dims.
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function smooth(p) { return p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p); }
  var WIDE = { cx: 0.5, cy: 0.5, zoom: 1.04, rx: 0.95, ry: 0.95, spot: 0 };
  function validBox(b) { return b && isFinite(b.x) && isFinite(b.y) && isFinite(b.w) && isFinite(b.h) && b.w > 0 && b.h > 0; }
  function boxToShot(b) {
    var w = clamp(b.w, 0.05, 1), h = clamp(b.h, 0.05, 1);
    var cx = clamp(b.x + w / 2, 0, 1), cy = clamp(b.y + h / 2, 0, 1);
    var zoom = clamp(0.66 / Math.max(w, h), 1.12, 1.85);
    return { cx: cx, cy: cy, zoom: zoom, rx: clamp(w * zoom * 0.85, 0.26, 0.6), ry: clamp(h * zoom * 0.85, 0.26, 0.62), spot: 1 };
  }
  var shots = [WIDE];
  for (var si = 1; si < M.pieces.length; si++) {
    var fb = M.focus && M.focus[si - 1];
    shots.push(validBox(fb) ? boxToShot(fb) : WIDE);
  }
  var starts = M.pieces.map(function (p) { return p.start; });
  function camera(t) {
    var trans = 1.5 * (dur / 30);
    var k = 0;
    for (var i = 0; i < starts.length; i++) { if (t >= starts[i]) k = i; }
    var prev = shots[Math.max(k - 1, 0)], cur = shots[k];
    var p = smooth((t - starts[k]) / trans);
    return {
      cx: lerp(prev.cx, cur.cx, p), cy: lerp(prev.cy, cur.cy, p),
      zoom: lerp(prev.zoom, cur.zoom, p) + (t / dur) * 0.05,
      rx: lerp(prev.rx, cur.rx, p), ry: lerp(prev.ry, cur.ry, p),
      spot: lerp(prev.spot, cur.spot, p)
    };
  }

  var audios = [];
  var lineEls = [];
  M.pieces.forEach(function (p, i) {
    audios.push(p.audio ? new Audio(p.audio) : null);
    if (p.kind === 'title') {
      titleEl.textContent = p.text;
    } else {
      var el = document.createElement('p');
      el.textContent = p.text;
      linesEl.appendChild(el);
      lineEls.push(el);
    }
  });

  if (M.link) {
    var a = document.createElement('a');
    a.href = M.link; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.textContent = M.linkLabel || 'Open';
    ctaEl.appendChild(a);
  }

  function fade(start, t, fadeDur) {
    if (t < start) return 0;
    if (t < start + fadeDur) return (t - start) / fadeDur;
    return 1;
  }

  var t = 0, last = 0, raf = 0, played = [], cur = -1;
  function reset() {
    audios.forEach(function (a) { if (a) { a.pause(); a.currentTime = 0; } });
    played = []; cur = -1; t = 0; last = 0;
  }

  function frame(ts) {
    if (!last) last = ts;
    t += (ts - last) / 1000; last = ts;
    if (t >= dur) {
      // Hold the end until the final voice clip finishes, so narration is never cut off.
      if (cur >= 0 && audios[cur] && !audios[cur].ended) { t = dur - 0.01; }
      else { reset(); }
    }

    var cam = camera(t);
    bg.style.opacity = String(fade(0, t, 1.5) * 0.45);
    bgimg.style.transform = 'scale(' + cam.zoom.toFixed(3) + ')';
    bgimg.style.transformOrigin = (cam.cx * 100).toFixed(2) + '% ' + (cam.cy * 100).toFixed(2) + '%';
    spot.style.opacity = String(fade(0, t, 1.5));
    spot.style.background = 'radial-gradient(ellipse ' + (cam.rx * 100).toFixed(1) + '% ' + (cam.ry * 100).toFixed(1) +
      '% at ' + (cam.cx * 100).toFixed(1) + '% ' + (cam.cy * 100).toFixed(1) +
      '%, rgba(255,255,255,' + (0.12 * cam.spot).toFixed(3) + ') 0%, rgba(255,255,255,0) 42%, rgba(10,14,26,0) 58%, rgba(10,14,26,' + (0.6 * cam.spot).toFixed(3) + ') 100%)';

    var li = 0;
    M.pieces.forEach(function (p, i) {
      var op = fade(p.start, t, 1.2);
      if (p.kind === 'title') titleEl.style.opacity = String(op);
      else { lineEls[li].style.opacity = String(op); li++; }
      if (t >= p.start && !played[i]) {
        played[i] = true;
        if (cur >= 0 && audios[cur]) audios[cur].pause();
        if (audios[i]) { audios[i].currentTime = 0; audios[i].play().catch(function(){}); cur = i; }
      }
    });
    noteEl.style.opacity = String(fade(dur * 0.7, t, 1.5) * 0.9);
    ctaEl.style.opacity = String(fade(dur * 0.5, t, 1.5));

    raf = requestAnimationFrame(frame);
  }

  playBtn.addEventListener('click', function () {
    playBtn.classList.add('hidden');
    reset();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  });
})();
</script>
</body>
</html>`;
}
