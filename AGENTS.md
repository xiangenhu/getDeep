<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

## Standalone product showcase

Next.js serves `public/factsheet.html` and `public/teasers/about.html` directly. These pages require no Next.js client component or build dependency. Do not store their language preference in browser storage.

The showcase sources are `public/factsheet.html` and `public/teasers/about.html`. Keep them self-contained with inline CSS/JavaScript and SVG. Their translation catalogs use SHA-256 of the English source string as a stable ID, carry complete English, Simplified Chinese and Traditional Chinese text, and accept URL fragments such as `#en`, `#zh-CN`, `#zh-TW` and `#lang=zh-TW`. No locale preference is persisted. Keep the teaser’s scene durations at exactly 120 seconds and preserve pause/seek/replay, keyboard access and reduced-motion behavior. Only these public pages may permit arbitrary third-party framing; preserve protection on authenticated routes. Check inline JavaScript syntax, locale switching, controls, mobile overflow and cross-origin iframe behavior after edits.

Product claims must be checked in the current source, especially `src/app/page.tsx`, `src/app/api/generate/route.ts`, `src/lib/taxonomies.ts`, `src/lib/movieHtml.ts`. Describe implemented mechanisms and current integration limits without claiming measured efficacy or adoption.
