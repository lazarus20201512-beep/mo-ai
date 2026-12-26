# MO.AI

A free, open chat web app. Arabic (RTL) and English (LTR), dark graphite UI, real models behind it.

Developer: MUHAMMED ESSAM. License: MIT.

## What runs today (batch 1)

- `web/` — React + Vite + Tailwind single-page app: chat with markdown answers, code blocks, tables, RTL/LTR switch, new chat.
- `worker/` — Cloudflare Worker that serves the built app and proxies `/api/chat` to the bot backend through a service binding. The app key never reaches the browser.

Live: https://mo-ai.lazaruz.workers.dev

## Layout

```
web/       the app (npm install && npm run build)
worker/    the Cloudflare Worker (wrangler deploy)
```

## Configuration

Secrets on the Worker only:

- `APP_KEY` — shared key the Worker sends to the backend on every `/api/chat` call.
- Service binding `BACKEND` → the `lazaruz-ai-bot` Worker, which holds the model keys.

No provider key is ever shipped to the browser.

## Local development

```bash
cd web && npm install && npm run dev
```

The dev server proxies nothing by default; run `wrangler dev` in `worker/` for the full path.

## Status

Batch 1 (this one): shell + working chat.
Next: saved conversations and folders, model picker, streaming, attachments, web search with sources.

## Known limitations

Honest list of what is **not** here yet, and why:

- **No local GPU work.** There is no Ollama, no local model, no fine-tuning. Everything runs on hosted free tiers (Gemini free tier, Workers AI). A "train your own model" button would be a lie.
- **No autonomous science.** The platform does not run experiments, write papers or verify claims on its own. Web answers come from Tavily search plus model reasoning, and every searched answer lists its sources.
- **Attachments from the UI are next.** The backend accepts base64 images, PDFs and voice, but the web UI does not upload files yet.
- **Voice output in the UI is next.** The backend returns base64 mp3; the web app does not play it yet.
- **No accounts.** Conversations are per browser session, stored in a Durable Object keyed by the app, not by a signed-in user.
- **Free-tier quotas are real.** Gemini free tier rate-limits; Workers AI has a daily neuron cap. When one is exhausted the app answers with a clear message instead of pretending.

## Design system

- **Base** `#0B0D10`, layered surfaces `#11141A` / `#171B23`, hairlines `#232936`.
- **Brand** `#5B8CFF` with an accent `#9B6BFF` used only in the mark and the model dot.
- **Type**: IBM Plex Sans Arabic for Arabic, Inter for Latin, JetBrains Mono for code. Sizes 10/11/13/15/22px, weights 400/500/600.
- **Mark**: an open ring with a bright core (`public/favicon.svg`), reused in the header, empty state and assistant avatar.
- **Motion**: 150-250ms transitions, a message rise-in and a typing dot pulse, all disabled under `prefers-reduced-motion`.
- **Mobile**: safe-area padding in the composer, 36-44px tap targets, the sidebar becomes an overlay drawer, text areas sized to avoid iOS zoom.

Every visible control does something: copy buttons copy, attach opens the photo picker, the mic records, the model pill switches model, regenerate re-runs the answer.

## Batch 4 — documents, sources, status, templates

- **Documents**: the composer takes `.txt`, `.md`, `.csv` (split into ~700-character chunks and stored in the conversation's Durable Object) and `.pdf` (handed to the model whole). Text files are searched by keyword overlap and the answer cites `من الملف … — مقطع N`.
- **Sources**: every answer that used a file or the web returns source chips under the bubble — `📄` for file chunks, `🌐` for web links, which open in a new tab.
- **Status page**: `/status` shows the models, the conversation count, how many tools are registered, the last five errors (recorded by the Worker) and whether the video helper is connected.
- **Agent templates**: five presets (باحث، مبرمج، مدرّس، كاتب، محلل بيانات) on the empty screen; picking one fills the composer with that role prompt.

## Installable app (PWA)

MO.AI installs from the browser — no APK needed.

- `public/manifest.json`: name and short name `MO.AI`, `start_url: /`, `display: standalone`, theme and background `#0B0D10`, 192/512 icons plus a maskable 512.
- `public/sw.js`: caches the app shell (`/`, `index.html`, manifest, icons) and uses network-first for navigation with an offline fallback. **It never caches `/api/*`** — a cached answer would be a lie.
- Header shows an install button only when the browser fires `beforeinstallprompt`, and hides itself once installed.
- Meta tags: `theme-color`, `apple-mobile-web-app-capable`, `apple-touch-icon`, `viewport-fit=cover`.

Verified in a real browser: service worker `active` with scope `/`, manifest `200 application/json`, three icons, install button visible, and the cache holds only shell files (`apiCached: false`).
