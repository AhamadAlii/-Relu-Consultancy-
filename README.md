# 🏢 AI Company Research Assistant

A production-quality, full-stack AI research assistant with a ChatGPT-style interface. Enter a **company name** or **website URL** and it will automatically:

1. 🔎 Find the official website (via Serper.dev)
2. 🕷️ Crawl relevant pages (about, products, services, pricing, contact, careers…)
3. 🌐 Gather public data (profile, LinkedIn, Crunchbase, Wikipedia, news, competitors)
4. 🧠 Analyze everything with any **OpenRouter** model (streaming)
5. ⚔️ Identify competitors with reasons
6. 📄 Generate a professional, downloadable **PDF** report
7. 📤 Optionally deliver the report + applicant info to **Discord**

## ✨ Features

- **ChatGPT-style UI** — sidebar with conversations, streaming responses, live progress timeline
- **Any OpenRouter model** — searchable model selector fed by the live `/models` API
- **Real integrations** — no mock data; Serper.dev, OpenRouter, Cheerio crawler, Discord
- **Beautiful result cards** — company info, products, services, strengths/weaknesses, pain points, competitors
- **Crawl statistics** — pages visited/crawled, words extracted, AI token usage
- **Exports** — PDF, Markdown, JSON, copy-to-clipboard, re-run analysis
- **Dark / light mode**, glassmorphism, green accent, responsive, animated (Framer Motion)
- **Session caching** of crawl results, retry logic, robust error handling

## 🧱 Tech Stack

Next.js (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Framer Motion · Lucide · React Hook Form · React Markdown · Zustand · OpenRouter · Serper.dev · Cheerio + axios + robots-parser · @react-pdf/renderer · Discord REST API.

## 🚀 Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# then fill in OPENROUTER_API_KEY, SERPER_API_KEY (and optionally Discord)

# 3. Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 🔑 Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | ✅ | AI analysis + model list ([get key](https://openrouter.ai/keys)) |
| `SERPER_API_KEY` | ✅ | Company search + insights ([get key](https://serper.dev)) |
| `DISCORD_BOT_TOKEN` | optional | Bot token for report delivery (or enter in Settings) |
| `DISCORD_CHANNEL_ID` | optional | Target channel ID (or enter in Settings) |
| `NEXT_PUBLIC_APP_URL` | optional | Sent to OpenRouter as `HTTP-Referer` |

## 🗂️ Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── search/route.ts     # POST — find official website
│   │   ├── crawl/route.ts      # POST — crawl website
│   │   ├── research/route.ts   # POST — full streaming research pipeline (SSE)
│   │   ├── models/route.ts     # GET  — list OpenRouter models
│   │   ├── pdf/route.ts        # POST — generate PDF
│   │   └── discord/route.ts    # POST — send PDF to Discord
│   ├── settings/page.tsx       # Settings page
│   ├── layout.tsx              # Root layout (theme + sidebar)
│   └── page.tsx                # Main chat page
├── components/                 # UI + feature components
│   └── ui/                     # shadcn-style primitives
├── services/                   # serper, openrouter, crawler, pdf, discord
├── store/                      # Zustand stores (research + settings)
├── types/                      # Shared TypeScript types
└── lib/                        # Utilities
```

## 🔌 API Routes

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/search` | Resolve a company name to its official website |
| `POST` | `/api/crawl` | Crawl a website and extract content |
| `POST` | `/api/research` | Full pipeline, streamed as Server-Sent Events |
| `GET` | `/api/models` | List available OpenRouter models |
| `POST` | `/api/pdf` | Generate a PDF report |
| `POST` | `/api/discord` | Generate + send the PDF to Discord |

## 🤖 Discord Setup

1. Create an application + bot at the [Discord Developer Portal](https://discord.com/developers/applications).
2. Copy the **Bot Token** and enable the **Message Content** intent.
3. Invite the bot to your server with `Send Messages` + `Attach Files` permissions.
4. Enable Developer Mode in Discord, right-click your channel → **Copy Channel ID**.
5. Add the token + channel ID to `.env.local` **or** the in-app Settings page.

## ☁️ Deploy on Vercel

Push to a Git repo, import into Vercel, add the environment variables, and deploy. No database or auth required.

---

_Generated using AI Company Research Assistant._
