# Dox

**A calm word editor with an AI co-writer that edits your document live.**

Dox is a full-stack Next.js word processor built for `.docx` files. It pairs a
familiar Google Docs / Word style editor with a PostgreSQL-backed workspace
(optionally accelerated by Redis) and an AI assistant that rewrites the page in
place — visibly, reversibly, and only when you ask.

---

## Quick start

### With Docker Compose (Postgres + Redis + app)

```bash
docker compose up --build
```

Open **http://localhost:3000**.

### Local development

Start Postgres (and optionally Redis), then:

```bash
cd dox
cp .env.example .env.local   # set DATABASE_URL (and REDIS_URL if using Redis)
npm install
npm run dev
```

Tables and the demo workspace are created automatically on the first request.
Open **http://localhost:3000**.

### Test admin account

| Email | Password |
| --- | --- |
| `admin@dox.app` | `DoxAdmin123!` |

The login screen has a **“Sign in as demo admin”** button that fills these in for
you. The account is seeded with five demo documents, including a trashed one.

> Node.js **22+** is recommended. PostgreSQL is required; Redis is optional
> (the app falls back to PostgreSQL-only if Redis is unavailable).

---

## What you can do

### Writing and formatting

- Rich text editing with **TipTap / ProseMirror**: headings (H1–H4), bold,
  italic, underline, strikethrough, inline code, quotes, code blocks, dividers.
- **10 font families** including Source Serif, Lora, Playfair Display,
  Merriweather, Inter, JetBrains Mono, Georgia, Times New Roman, Arial, and
  Courier New. Sizes from 12–48px, 16 text colors, and 8 highlighter colors.
- Alignment, bullet / numbered / checklist lists, links, images (URL or upload),
  and resizable tables with row/column controls.
- Word count, character count, and reading time.
- Light / dark theme, responsive layout, and print-to-PDF styling.
- Autosave to PostgreSQL, with a save indicator and a manual “Save now” (⌘S).

### AI co-writer

The **Dox AI** panel sits on the right side of the editor. It supports two modes:

- **Document mode** (no selection): edits the whole page block by block.
- **Selection mode** (text selected): rewrites only the selected text, typed in
  live with a typewriter effect.

Each AI pass:

1. Reads the current document structure (or selection).
2. Produces a plan and small, block-level operations.
3. Applies changes **on the page**, flashing each edited block.
4. Saves a version snapshot first, so the whole edit can be reverted in one click.

Available edits include: improve, formal/professional, casual, shorten,
simplify, fix grammar, summary, conclusion, intro, outline, bullets, expand,
and translate.

### Documents

- Create blank pages or start from **templates** (brief, research notes, letter,
  meeting notes, checklist, and more).
- Search, sort by last edited / title / word count, star, duplicate, rename.
- Trash with restore or permanent delete.
- **Import `.docx`** (via Mammoth) and **export `.docx`** (via the `docx`
  package), preserving headings, lists, tables, links, and basic inline styles.
- Version history: the last 30 snapshots, manual snapshots, and one-click
  restore.

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `⌘/Ctrl + K` | Command palette (editor) / search (dashboard) |
| `⌘/Ctrl + N` | New document |
| `⌘/Ctrl + S` | Save now |
| `⌘/Ctrl + J` | Toggle the Dox AI panel |
| `⌘/Ctrl + B/I/U` | Bold / italic / underline |
| `Esc` | Close the AI panel or dialog |

---

## AI engines

Dox AI requires a connected provider. Signed-in users can open **Settings**
(`/app/settings`) to pick a provider — OpenAI, Google Gemini, Groq, or
Anthropic Claude — and save their own API key, with an optional model override.
Keys are encrypted at rest, never returned to the browser in full, and cached
settings are invalidated on save.

To connect a workspace-wide OpenAI-compatible model instead, create `.env.local`:

```bash
DOX_AI_BASE_URL=https://api.openai.com/v1
DOX_AI_API_KEY=sk-...
DOX_AI_MODEL=gpt-4o-mini
# Optional label shown in the editor:
DOX_AI_PROVIDER=OpenAI
```

The older `OPENAI_*` variables still work; `DOX_AI_*` takes priority.

Any compatible endpoint works (OpenAI, Azure-compatible gateways, local
servers such as Ollama / LM Studio / llama.cpp with an OpenAI adapter). Local
endpoints do not need an API key. If the model call fails, Dox tells you the
provider did not respond so you can check your key or model in Settings.

#### Using a light model (LFM2.5)

[LFM2.5-1.2B](https://huggingface.co/LiquidAI/LFM2.5-1.2B-Instruct-GGUF) is a
good fit for Dox: ~0.7 GB at Q4, 32K context, and fast on an ordinary CPU.
Run it with llama.cpp and point Dox at it:

```bash
llama serve -hf LiquidAI/LFM2.5-1.2B-Instruct-GGUF \
  --temp 0.1 --top-k 50 --repeat-penalty 1.05
```

```bash
DOX_AI_BASE_URL=http://localhost:9931/v1
DOX_AI_MODEL=LFM2.5-1.2B-Instruct
DOX_AI_PROVIDER=LFM 2.5
DOX_AI_TEMPERATURE=0.1
```

Selection edits are the sweet spot for a 1.2B model. Whole-document rewrites
work too, but keep pages modest (the server skips unusually large documents).

### Database and cache

Dox stores all users, sessions, documents, and versions in PostgreSQL. Set:

```bash
DATABASE_URL=postgresql://user:password@host:5432/database
# Optional:
DATABASE_SSL=true      # also auto-enabled for ?sslmode=require URLs
DATABASE_POOL_MAX=10
```

Redis is optional and fail-open. When `REDIS_URL` is set, Dox caches session
lookups, document reads, and dashboard document lists, and invalidates them on
writes:

```bash
REDIS_URL=redis://localhost:6379
# Managed Redis with a password / API token and TLS:
# REDIS_URL=rediss://default:YOUR_PASSWORD_OR_TOKEN@your-host:6379
```

To reset the workspace, point `DATABASE_URL` at a fresh database (or drop the
tables); the next request recreates and seeds the demo account.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router, React 19) |
| Editor | TipTap 2 / ProseMirror |
| Styling | Tailwind CSS v4, custom design tokens |
| Animation | Framer Motion |
| UI primitives | Radix UI, Sonner, Lucide |
| Database | PostgreSQL (`pg`) with schema auto-migration and seeding |
| Cache | Redis (`ioredis`), optional and fail-open |
| Auth | scrypt password hashing, hashed session tokens, HTTP-only cookie |
| Word files | `docx` (export), `mammoth` + TipTap HTML (import) |
| Typeface | Instrument Serif, Source Serif 4, Inter, Lora, Playfair Display, Merriweather, JetBrains Mono |

### Project structure

```text
src/
  app/
    page.tsx                 landing page
    login/, signup/          auth pages
    app/                     protected dashboard
    app/doc/[id]/            editor workspace
    api/
      auth/                  login, signup, logout, me
      docs/                  list/create, get/update/delete
      docs/[id]/versions/    history
      docs/[id]/export/      .docx export
      docs/[id]/ai/          AI edits
      docs/import/           .docx import
      ai/status/             active engine info
  components/
    landing/                 hero, features, fonts, quotes, footer
    auth/                    split auth shell and form
    dashboard/               sidebar, doc grid, templates, import
    editor/                  toolbar, AI panel, history, palette, workspace
    ui/                      buttons, dialogs, menus, badges, theme toggle
  lib/
    db.ts                    PostgreSQL pool, schema, seed
    cache.ts                 optional Redis cache helpers
    settings.ts              per-user AI provider settings (encrypted keys)
    auth.ts                  sessions and password auth
    docs.ts                  document/version queries
    content.ts               plain text and word counts
    templates.ts             starter templates
    demo-content.ts          seeded documents
    docx-export.ts           DOCX generation
    ai/                      provider metadata, LLM adapters, diffing, HTML helpers
    editor/                  TipTap extensions, fonts, AI applicator
```

### How live AI edits work

The server converts the editor JSON to HTML, plans edits, and returns a list of
operations:

```ts
type AiOp = { from: number; to: number; html: string | null };
```

`from` / `to` are **top-level block indices** (`from === to` inserts, `null`
deletes). The client applies them in descending order, recomputing block
positions after each change, so the page never jumps or loses its place. Each
changed block gets an `ai-flash` animation. Selection rewrites are streamed
character-by-character.

The schema used by the server (`src/lib/ai/editor-html.ts`) must stay aligned
with the client extensions in `src/lib/editor/extensions.ts`.

---

## Scripts

```bash
npm run dev        # development server on :3000
npm run build      # production build + type check
npm run start      # serve the production build
npm run clean      # remove .next
```

---

## Notes and limitations

- Images inserted by upload are stored as base64 data URLs inside the document
  JSON. Keep files modest in size.
- Dox AI needs a connected provider: add an API key in Settings or configure a
  workspace-wide `DOX_AI_*` endpoint.
- Sessions last 30 days and are stored hashed; signing out removes the session.
- No analytics or third-party calls are made unless you connect an AI provider.

### Deployment

Dox is ready to deploy as a single Node.js service alongside managed PostgreSQL
(Neon, Supabase, RDS, etc.) and optional Redis (Upstash, ElastiCache, etc.).

1. Set `DATABASE_URL` (and optionally `REDIS_URL`) on your host.
2. Build and start:

```bash
npm ci
npm run build
npm run start
```

Or build the included container image (installs Chromium for PDF export):

```bash
docker build -t dox .
docker run -p 3000:3000 -e DATABASE_URL=... -e REDIS_URL=... dox
```

Built for people who care about sentences.
