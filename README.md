# OPEN MIND AI

A free, open chat web app. Arabic (RTL) and English (LTR), dark graphite UI, real models behind it.

Developer: MUHAMMED ESSAM. License: MIT.

## What runs today (batch 1)

- `web/` — React + Vite + Tailwind single-page app: chat with markdown answers, code blocks, tables, RTL/LTR switch, new chat.
- `worker/` — Cloudflare Worker that serves the built app and proxies `/api/chat` to the bot backend through a service binding. The app key never reaches the browser.

Live: https://open-mind-ai.lazaruz.workers.dev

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
