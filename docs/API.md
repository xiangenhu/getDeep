# Subtext Movie API

Generate a narrated, cinematic "movie" from a single image and a JSON configuration,
in one request. The response includes the generated text, the cinematic highlight
regions, and a shareable URL to the playable movie.

> **Authentication:** This endpoint is currently **unauthenticated**. Anyone who can
> reach the server can call it and incur LLM + text-to-speech costs. **Gate it behind an
> API key, network policy, or gateway before exposing it publicly.**

### Live URLs

- **Interactive docs:** `GET /docs` — this reference rendered in the browser.
- **Machine-readable spec:** `GET /api.json` — OpenAPI 3.1, for third-party apps/agents and codegen.
- **The API endpoint:** `POST /api/v1/movie`.

---

## `POST /api/v1/movie`

Accepts a JSON body, bakes a movie (one LLM call + one TTS call per narration line),
and returns the result. Typical latency is a few seconds to ~30s depending on length.

`Content-Type: application/json`

### Request body

| Field | Type | Required | Description |
|---|---|---|---|
| `image` | object | **yes** | The source photo. Provide **either** `url` or `base64`. |
| `image.url` | string | — | Publicly fetchable image URL. The server downloads it. |
| `image.base64` | string | — | Base64-encoded image bytes. Plain base64 or a `data:` URI. |
| `image.mediaType` | string | — | Required with `base64` unless using a `data:` URI. One of `image/jpeg`, `image/png`, `image/webp`, `image/gif`. |
| `config` | object | no* | Steering profile (see [Config reference](#config-reference)). Missing fields use defaults. |
| `language` | string | no | Output language code. Default `en`. One of `en`, `zh`, `es`, `fr`, `ja`, `ar`, `de`, `ru`. |
| `duration` | number | no | Movie length in seconds. One of `30`, `45`, `60`. Default `30`. |
| `background` | string | no | Free-text context about the photo to deepen the reading. |
| `goal` | string | no | A purpose the message should move the viewer toward (used honestly, not as ad copy). |
| `customVoice` | string | no | A free-text voice/style description. **Required when** `config.voice` is `"custom"`. |
| `link` | string | no | Optional call-to-action URL shown in the movie. |
| `linkLabel` | string | no | Label for the CTA button. |
| `email` | string | no | Attribution string stored with the movie. Default `"api"`. |

\* `config` is optional; omitting it uses all defaults (`tone: reflective`, `context:
journal_entry`, `voice: none`, `audience.life_stage: adult`). Image constraints: max **8 MB**.

### Response `200`

```json
{
  "movieUrl": "https://your.app/m/3f2a…",
  "configHash": "3f2a…",
  "id": "a1b2c3d4e5f6",
  "title": "What the Light Remembers",
  "message": "First line of narration.\n\nSecond line.",
  "form_note": "as a brief reflection",
  "focus": [
    { "label": "her hands", "x": 0.31, "y": 0.42, "w": 0.22, "h": 0.18 },
    { "label": "the window", "x": 0.62, "y": 0.10, "w": 0.30, "h": 0.40 }
  ],
  "duration": 30,
  "language": "en",
  "recipe": "Reflective · Adult · Journal entry"
}
```

| Field | Description |
|---|---|
| `movieUrl` | Absolute, shareable URL to the playable movie (HTML). Open in a browser or `<iframe>`. |
| `configHash` | Pool key for this image + config. |
| `id` | The specific baked variant id. |
| `title` / `message` / `form_note` | The generated text. `message` lines are separated by `\n`. |
| `focus` | One bounding box per `message` line (normalized `0..1`, origin top-left). Drives the cinematic camera + spotlight. May be empty if the model returned none. |
| `duration` / `language` / `recipe` | Echoed settings (`recipe` is a human-readable label of the config). |

### Retrieving / embedding the movie

`movieUrl` (`/m/{configHash}`) serves the self-contained HTML player by default:

- **HTML** (default): `GET /m/{configHash}` — a standalone page; embed via `<iframe>`.
- **JSON**: `GET /m/{configHash}?format=json` — the raw movie data (for custom players).

> A `/m/{configHash}` URL serves a **random variant** of that config. For a unique
> image+config it has exactly one variant (the one you just baked). Calling the API again
> with the **same** image and config adds another variant under the same hash.

### Errors

All errors return `{ "error": "<message>" }`.

| Status | When |
|---|---|
| `400` | Bad JSON, missing `image`, invalid `image` type/size, invalid `config` id, bad `duration`, or `voice: "custom"` without `customVoice`. The message names the offending field and lists valid values. |
| `500` | Image upload, generation, or TTS failed. |

---

## Config reference

`config` is the steering profile. All fields are optional; provide the ids below.

```jsonc
{
  "tone":    "reflective",            // one id from "Tone"
  "context": "journal_entry",         // one id from "Context"
  "voice":   "none",                  // one id from "Voice", or "custom"
  "audience": {                        // each facet: an id, or null to omit
    "life_stage":  "adult",
    "role":        null,
    "inner_state": null,
    "relation":    null
  }
}
```

**Tone** (default `reflective`):
`meditative`, `reflective`, `reverent`, `devotional`, `mystical`, `numinous`,
`lyrical`, `aphoristic`, `prophetic`, `oracular`, `elegiac`,
`tender`, `consoling`, `encouraging`, `grateful`, `celebratory`,
`stoic`, `analytical`, `journalistic`, `neutral-descriptive`,
`sardonic`, `ironic`, `provocative`, `skeptical`, `absurdist`,
`instructive`, `mentoring`, `admonitory`

**Context** (default `journal_entry`):
`birth`, `graduation`, `wedding`, `retirement`, `funeral`, `anniversary`,
`morning_meditation`, `bedtime_reflection`, `mealtime_grace`, `commute`, `workday_bookend`,
`self_doubt`, `decision_crossroads`, `conflict`, `creative_block`, `achievement`, `failure`, `forgiveness`,
`greeting_card`, `social_caption`, `op_ed`, `journal_entry`, `sermon`, `toast`, `apology`,
`condolence`, `mantra`, `letter_younger_self`, `letter_future_self`, `classroom_opener`, `keynote_line`

**Audience** — each facet takes one id or `null`:
- `life_stage`: `child`, `adolescent`, `young_adult`, `adult`, `elder`
- `role`: `learner`, `teacher`, `leader`, `caretaker`, `artist`, `engineer_technical`, `clinician`, `stranger`, `self`
- `inner_state`: `grieving`, `anxious`, `joyful`, `doubting`, `ambitious`, `burned_out`, `in_transition`, `seeking`
- `relation`: `intimate`, `communal`, `public`, `cross_cultural`

**Voice** (default `none`):
`none`, `shakespeare`, `dickinson`, `hemingway`, `baldwin`, `angelou`, `wilde`, `morrison`, `woolf`,
`li_bai`, `du_fu`, `su_shi`, `lu_xun`, `yu_hua`,
`neruda`, `borges`, `garcia_marquez`, `mistral`,
`camus`, `saint_exupery`, `baudelaire`,
`basho`, `murakami`, `sei_shonagon`,
`rumi`, `gibran`, `darwish`,
`rilke`, `kafka`, `akhmatova`,
`achebe`, `tagore`, `rumi_en`,
`custom` — supply `customVoice` with a free-text style description.

> Some non-English voices write their output in their own language regardless of
> `language` (e.g. `li_bai` writes Chinese, `rumi` writes Persian).

---

## Examples

### Generate from an image URL

```bash
curl -X POST https://your.app/api/v1/movie \
  -H 'Content-Type: application/json' \
  -d '{
    "image": { "url": "https://example.com/photo.jpg" },
    "config": {
      "tone": "tender",
      "context": "toast",
      "voice": "none",
      "audience": { "life_stage": "adult", "relation": "intimate" }
    },
    "language": "en",
    "duration": 45,
    "background": "My sister'\''s 40th birthday dinner.",
    "link": "https://example.com/party",
    "linkLabel": "RSVP"
  }'
```

### Generate from base64

```bash
B64=$(base64 -w0 photo.png)
curl -X POST https://your.app/api/v1/movie \
  -H 'Content-Type: application/json' \
  -d "{\"image\":{\"base64\":\"$B64\",\"mediaType\":\"image/png\"},\"config\":{\"tone\":\"reflective\"}}"
```

### Node.js

```js
const res = await fetch('https://your.app/api/v1/movie', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    image: { url: 'https://example.com/photo.jpg' },
    config: { tone: 'lyrical', context: 'social_caption' },
    duration: 30,
  }),
});
const movie = await res.json();
console.log(movie.movieUrl); // -> embed in an <iframe>
```

---

## Notes

- **Cost & latency:** each call runs one vision LLM generation (Claude Opus 4.7) plus one
  TTS clip per narration line. Identical image **and** config reuse the same `configHash`
  pool folder but still bake a new variant per call.
- **Highlights:** `focus` boxes are the regions the movie spotlights as each line is
  narrated. They are best-effort regions from the vision model, not pixel-perfect cutouts.
- **Pre-flight (optional):** `POST /api/describe` (analyze an image) and `POST /api/suggest`
  (recommend a config from a description) can help build a `config` before generating.
