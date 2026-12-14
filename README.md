# Puzzled — AI Math Puzzle Quiz Generator

A full-stack Next.js app that generates original, never-repeated math puzzle
quizzes with an LLM, lets you edit them in a live preview, and exports a
print-ready PDF worksheet.

**Runs with zero configuration.** No API key or database is required to try
it: a local mock LLM provider and a localStorage-backed repository power the
whole experience out of the box. Flip a couple of env vars to point it at a
real model and Postgres for production.

---

## 1. Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000. Generate a quiz — it works immediately using the
local mock provider (see §3).

Run the test suite:

```bash
npm run test
```

---

## 2. Architecture

```
Browser
  │
  ├─ App Router pages (React Server + Client Components)
  │     /, /generate, /dashboard, /profile, /login, /signup,
  │     /forgot-password, /admin
  │
  ├─ Zustand store (client state: generator form + current quiz)
  │
  ├─ Client-side repository (src/lib/db) ──► localStorage   (demo mode)
  │                                    └──► /api/quiz/*      (prod mode)
  │
  └─ fetch("/api/quiz/generate")
         │
         ▼
  Next.js Route Handler (src/app/api/quiz/generate/route.ts)
    1. Rate limit check
    2. Build system + user prompt (src/lib/prompts)
    3. Call LlmProvider.generateJson()  ──► OpenAI | Claude | Mock
    4. Parse + Zod-validate JSON, retry up to 2x on failure
    5. Semantic validation (duplicate Qs, MCQ answer/options mismatch)
    6. Return typed Quiz object
         │
         ▼
  PrismaQuizRepository (src/lib/db/prisma-adapter.ts) ──► Postgres
```

Every external dependency sits behind a narrow interface so it can be
swapped without touching business logic:

| Concern       | Interface                        | Swap point                              |
|----------------|-----------------------------------|------------------------------------------|
| LLM provider   | `LlmProvider` (`src/lib/llm/types.ts`) | `src/lib/llm/index.ts` → `getLlmProvider()` |
| Storage        | `QuizRepository` (`src/lib/db/types.ts`) | `src/lib/db/index.ts` → `getQuizRepository()` |
| Auth           | `useAuth()` (`src/lib/auth/auth-context.tsx`) | Replace the provider internals with Clerk/Firebase |

---

## 3. LLM integration & prompt strategy

`src/lib/prompts/quiz-prompt.ts` builds two things:

- **`QUIZ_SYSTEM_PROMPT`** — a fixed system prompt with hard rules: never
  repeat a question, verify every answer by solving it first, MCQ answers
  must exactly match an option, avoid ambiguous wording, vary numbers and
  contexts, match the requested age group, and return raw JSON only.
- **`buildQuizUserPrompt(settings)`** — embeds a fresh random seed on every
  call plus all form parameters (difficulty, count, age group, categories,
  question type, time limit, language, custom instructions).

The response is:

1. Parsed as JSON (with a fallback regex extraction if a model wraps it in
   stray text despite instructions).
2. Validated against a **Zod schema** (`src/lib/validation/quiz-schema.ts`)
   that mirrors the required output shape, including section tags and
   visual puzzle metadata (magic squares, pattern grids, geometry).
3. Checked for **semantic** correctness — duplicate questions, MCQ answers
   that don't match any listed option, and visual puzzles whose cell counts
   don't match their declared dimensions.
4. Retried up to twice (with a nudged-up temperature) if any check fails.

### Two-stage generation

Generation runs through `src/lib/llm/pipeline.ts` (`runTwoStageGeneration`):

- **Stage 1** (`quiz-prompt.ts`) invents original, mathematically correct
  puzzle content — this is the only stage responsible for correctness.
- **Stage 2** (`worksheet-formatting-prompt.ts`) is a *separate* model call
  whose only job is to polish section balance, mark distribution, title,
  instructions, and tone — it's explicitly instructed to never alter any
  number, answer, solution, or visual puzzle data. It runs at a lower
  temperature (0.4) since it should be a faithful, consistent pass rather
  than another round of creative variation.

This two-call split generally produces more consistent worksheets than
asking one call to both invent content and get every formatting/balance
detail right simultaneously. If Stage 2 fails for any reason, the pipeline
falls back to the still-valid Stage 1 content rather than losing the
generation.

The **mock/demo provider skips Stage 2** — its output is already
deterministic template content with a fixed section distribution, so
there's nothing for a formatting pass to meaningfully improve, and it would
just cost a second call for no benefit. Two-stage generation only engages
for real model providers (OpenAI/Claude).

Switching models is a one-line env change — see `.env.example`. Just set
**one** key and it's auto-detected, no `LLM_PROVIDER` needed unless you have
multiple keys configured and want to pick which wins:

```
GEMINI_API_KEY=...     # free tier, no credit card — aistudio.google.com
# or
OPENAI_API_KEY=sk-...
# or
ANTHROPIC_API_KEY=sk-ant-...
```

With no key set, `getLlmProvider()` falls back to `MockProvider`, which
synthesizes randomized-but-structurally-valid quizzes locally (see
`src/lib/llm/mock-provider.ts`) so the whole app — including the PDF export
and dashboard — is demoable with no external calls.

---

## 4. Folder structure

```
src/
  app/
    page.tsx                 landing page
    generate/page.tsx        quiz generator + live preview
    dashboard/page.tsx        saved quizzes: search, filter, duplicate, delete
    profile/page.tsx          user preferences
    admin/page.tsx            bonus admin/monitoring panel
    login/, signup/, forgot-password/
    api/quiz/generate/route.ts   LLM generation endpoint
    api/quiz/save/route.ts       Prisma-backed save/list
    api/quiz/[id]/route.ts       Prisma-backed get/delete
    error.tsx, not-found.tsx, loading.tsx   error boundary & skeletons
  components/
    ui/                       shadcn-style primitives (button, card, select…)
    landing/                  hero, features, sample preview, CTA
    quiz/                     generator form, question editor, preview, skeleton
    dashboard/                quiz card
    pdf/                      @react-pdf/renderer document + export button
    layout/                   navbar, footer, theme provider
  lib/
    llm/                      provider interface + OpenAI/Claude/mock implementations
    prompts/                  prompt engineering
    validation/               Zod schema + semantic checks
    db/                       repository interface + localStorage/Prisma adapters
    auth/                     mock auth context (Clerk/Firebase swap point)
    rate-limit.ts, logger.ts, utils.ts
  store/                      Zustand store
  types/                      shared TypeScript types
prisma/schema.prisma          Postgres data model
tests/                        Vitest unit tests (prompt builder, validation, rate limiter)
```

---

## 5. Database

`prisma/schema.prisma` defines `User`, `Quiz`, and `GenerationLog` (for the
admin panel's usage/token metrics) models against Postgres.

```bash
# 1. Set DATABASE_URL in .env.local (Supabase, Neon, Railway, or local Postgres)
# 2. Generate the client and push the schema
npm run db:generate
npm run db:push
```

The Dashboard page uses the localStorage repository by default so it works
without a database. To go fully server-backed, point the client-side calls
in `src/app/dashboard/page.tsx` at `/api/quiz/save` and `/api/quiz/[id]`
(already implemented, Prisma-backed) instead of `getQuizRepository()`.

---

## 6. Authentication

Real authentication via **Clerk**, wired end-to-end:

- `src/app/layout.tsx` wraps the app in `<ClerkProvider>`.
- `src/middleware.ts` protects `/profile` and `/admin` — everything else
  (including `/generate` and `/dashboard`) stays accessible to signed-out
  visitors so people can try the product before creating an account.
- `/login` and `/signup` render Clerk's prebuilt `<SignIn>`/`<SignUp>`
  components (as Next.js catch-all routes, `[[...rest]]`, which Clerk needs
  for its internal steps like email verification and password reset).
  `/forgot-password` just redirects to `/login` — Clerk's `<SignIn>` already
  has that flow built in.
- **Google sign-in**: enable it in the Clerk Dashboard under *Configure →
  SSO Connections → Google* — no code change needed, the button appears on
  `<SignIn>`/`<SignUp>` automatically once enabled.
- `src/lib/auth/auth-context.tsx` is a thin adapter over Clerk's
  `useUser()`/`useClerk()` hooks that preserves the original `useAuth()`
  interface (`user`, `loading`, `logout`, `updateProfile`) — no other
  component in the app talks to Clerk directly. App-specific preferences
  Clerk doesn't natively model (institution, preferred difficulty, default
  PDF template, theme) are stored in the user's `unsafeMetadata`, so no
  database is required just for profile preferences.

Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` (from
[dashboard.clerk.com](https://dashboard.clerk.com)) in `.env.local` to turn
this on — see `.env.example`.

---

## 7. PDF and Word export — the Word Export Studio

Every quiz can be exported as a **PDF** or a **Word document (.docx)** —
both entirely client-side, no server round-trip needed — through a shared
formatting settings panel (`src/components/quiz/formatting-panel.tsx`).

### Configuration Manager

`src/lib/document-formatting.ts` defines `DocumentFormattingOptions`, the
**single settings object** both exporters read from — this is what makes
this a real formatting system rather than two independently-drifting
option bags. It covers:

- **Page layout**: page size (A4/Letter/Legal), orientation
  (portrait/landscape), margin presets (Narrow/Normal/Wide/Custom),
  watermark text
- **Typography**: PDF font style (Sans-serif/Serif/Monospace — the closest
  built-in equivalents; see below for why) and Word font family (the full
  Calibri/Aptos/Times New Roman/Cambria/Arial/Georgia list)
- **Question formatting**: numbering style (`1.` / `Q1` / `Question 1` /
  `①`) and MCQ marker style (`A)` / `A.` / `(A)` / `□` / `☐` / `○` / `●`)
- **Student info fields**: name, class, roll number, teacher, school
- **Answer key**: include/exclude, include/exclude solutions, and
  placement (End of Document / Separate Page / Hidden)

**8 named themes** (`PdfTemplate` in `types/quiz.ts`, defined once in
`pdf/theme.ts` and reused by both exporters): Minimal, Modern Academic,
Colorful Worksheet, School Examination, Premium Workbook, Classic School,
Kids Theme, STEM & Olympiad.

### PDF

The PDF module lives entirely in `src/components/pdf/` and is fully
modular — no single "one big PDF file":

```
pdf/
  theme.ts               5 named themes (colors, badge style, card style)
  typography.ts          shared font-size scale + pdfSafeText() sanitizer
  layout-utils.ts        page size constants + answer-space allocation
  quiz-pdf-document.tsx  assembles the Document from the blocks below
  blocks/
    cover-page.tsx        title, meta grid, instructions, fun fact
    student-info-box.tsx  name/class/roll/teacher/school fields
    instructions-box.tsx  auto-bulleted instructions
    fun-fact-box.tsx
    page-header.tsx        (every page except cover)
    page-footer.tsx        (every page — quiz title, date, page N of M)
    section-heading.tsx    Warm-up / Main / Brain Challenge / Bonus dividers
    question-card.tsx      badges, question text, visual puzzle, answer space
    visual-puzzle-block.tsx  magic squares / pattern grids / geometry diagrams
    answer-key-table.tsx
    solution-block.tsx      solution + hint callout
```

**Five named templates** (`PdfTemplate` in `types/quiz.ts`): Minimal,
Modern Academic, Colorful Worksheet, School Examination, Premium Workbook —
each just a different `theme.ts` entry (accent color, badge style, card
treatment). Adding a 6th template means adding one entry to `PDF_THEMES`,
nothing else changes.

**Answer space** is allocated automatically per question
(`layout-utils.ts` → `allocateAnswerSpace`): MCQs get none (student circles
an option), low-mark questions get a few ruled lines, higher-mark questions
get more lines or a half-page box, and visual-puzzle questions get a couple
of lines since the puzzle itself is the workspace.

**Page breaks**: every question card, the section heading above it, and
every solution block use `wrap={false}`, so react-pdf keeps them intact
rather than splitting a question across two pages. Long documents (tested
up to 50 questions) still paginate cleanly since only individual
blocks are pinned, not the whole page.

**Page size**: A4 or US Letter, selectable per export
(`QuizPdfOptions.pageSize`).

Export happens entirely client-side via `pdf(...).toBlob()`, so no server
round-trip is needed.

### A note on math symbols in the PDF

`@react-pdf/renderer`'s built-in "Helvetica" font only supports the
WinAnsi/Latin-1 glyph set. Symbols like √, π, ∑, ∞, Δ, ≤, ≥, ≠ fall outside
that set and would otherwise render as a missing-glyph box in the exported
PDF (the live web preview is unaffected — browsers render full Unicode
fine). `typography.ts`'s `pdfSafeText()` substitutes these with readable
ASCII equivalents (`√` → `sqrt`, `π` → `pi`, etc.) before any text reaches
a page, so nothing breaks or renders as tofu.

**Future enhancement**: the proper long-term fix is embedding a Unicode
font (e.g. Noto Sans or DejaVu Sans, which cover math/Greek glyphs) via
`Font.register({ family, fonts: [{ src: <url> }] })` at the top of
`quiz-pdf-document.tsx`, then using that family instead of `FONT.regular`.
This wasn't done in this pass since it requires fetching a remote font file
at PDF-generation time, and verifying a specific CDN URL was out of reach
in the sandbox this was built in — but the swap is a small, contained
change once you've picked a font source.

Other natural next steps: true fraction/exponent/matrix typesetting
(would need a dedicated math-layout engine, e.g. rendering KaTeX to SVG
and embedding that as an image), and generic chart/number-line visual types
alongside the existing magic square / pattern grid / geometry support.

---

### Word (.docx)

Built with the [`docx`](https://www.npmjs.com/package/docx) library, in
`src/components/docx/`, mirroring the PDF module's structure and reusing
its already-tested pieces rather than duplicating them:

```
docx/
  typography.ts          font-size scale (in half-points) + page geometry (twips)
  quiz-docx-document.ts  assembles the Document from the blocks below
  blocks/
    student-info-table.ts   name/class/roll/teacher/school as fill-in-blank rows
    visual-puzzle-table.ts  magic squares / pattern grids as real Word tables
    question-block.ts       badges, question text, visual, options/answer lines
    answer-key-section.ts   a genuine Word table
    solutions-section.ts    solution + hint callout
```

Reused directly from the PDF module rather than reimplemented: the 5 named
themes (`PDF_THEMES`), `categoryColor()`, `allocateAnswerSpace()`, and the
shared `sanitizeMathText()` LaTeX cleanup. This keeps a quiz's PDF and Word
exports visually consistent (same accent colors, same answer-space sizing
logic) and means a bug fix to one of those pieces fixes both formats at once.

**One deliberate scope decision, not an oversight:**
- **Geometry puzzles render as a text description**, not a drawn diagram
  (e.g. `[triangle: angle A = 50°, angle B = 60°, angle C = ?]`) — docx has
  no SVG/shape API comparable to react-pdf's `<Svg>`/`<Polygon>`, and
  rasterizing a diagram client-side just for this one puzzle type wasn't
  worth the added complexity. Magic squares and pattern grids, which cover
  the large majority of visual puzzles this app generates, render as real
  Word tables — arguably a more native, professional look in Word than an
  embedded image would be anyway.

Unlike the PDF path, Word text needs **no ASCII-fallback pass** —
`sanitizeMathText()`'s LaTeX-to-Unicode output (√, π, ≤, ≥, etc.) renders
natively in Calibri, so there's no equivalent to `pdfSafeText()`'s
WinAnsi-safety substitution here.

**Watermark** works in both formats, but looks different: the PDF exporter
absolute-positions rotated (-30°) background text; docx has no equivalent
text-rotation API without embedding a rasterized image, so its watermark
renders as large, faint, horizontal text at the top of every page instead
— still a real, visible watermark, just not diagonal.

**Font threading pattern**: rather than rewrite every block component's
internals, both exporters' blocks accept a `font`/`fontFamily` parameter
that *shadows* the module's default constant inside the function body
(`const FONT = font;` / `const DOCX_FONT = fontFamily;`) — every existing
`FONT.bold`/`DOCX_FONT` reference inside that function then automatically
resolves to the caller's chosen font with no further changes needed. This
kept the diff for adding font selection small and low-risk across ~15
already-tested block files.

The dashboard's quiz cards offer a single **"Download ▾"** menu (PDF /
Word) rather than two separate buttons — see
`src/components/dashboard/download-menu.tsx`. The generator's live preview
shows both as separate buttons instead, since there's more room and the
choice is more central to that screen.

## 8. Security, performance & reliability

- **Rate limiting**: `src/lib/rate-limit.ts` (in-memory sliding window;
  swap for `@upstash/ratelimit` behind the same call signature in multi-instance
  production deployments).
- **Input validation**: Zod schema on every LLM response before it reaches
  the client.
- **Retries**: up to 2 automatic retries on malformed/invalid LLM output.
- **Error boundaries**: `src/app/error.tsx` (route-level) plus inline
  try/catch + toast messaging in the generator flow.
- **Loading states**: skeleton screens for both the LLM generation flow and
  route-level navigation (`src/app/loading.tsx`).
- **Logging**: structured JSON logger (`src/lib/logger.ts`) — swap for
  pino/Datadog by changing the internals only.
- **Secrets**: all API keys are read server-side from `process.env`, never
  exposed to the client bundle.

---

## 9. Testing

```bash
npm run test
```

Covers the prompt builder (parameter interpolation + seed uniqueness), the
Zod/semantic validation layer (rejects malformed and semantically broken
quiz payloads), and the rate limiter. Extend with route-handler integration
tests (e.g. via `next-test-api-route-handler`) as the API surface grows.

---

## 10. Secrets & API key management (for organizational deployment)

A few things that are already true of this codebase, plus what to do beyond it:

**Already true — nothing to change:**
- Every provider call (`openai-provider.ts`, `claude-provider.ts`,
  `gemini-provider.ts`) runs inside a Next.js **API route** (`/api/quiz/generate`),
  which executes server-side only. The API key never reaches the browser
  bundle — `NEXT_PUBLIC_`-prefixed env vars are the only ones Next.js ever
  exposes client-side, and none of the LLM keys use that prefix.
- `.env`/`.env*.local` are already git-ignored (`.gitignore`), so a key
  pasted into `.env.local` for local dev can't be accidentally committed.
- Requests are already rate-limited per IP (`src/lib/rate-limit.ts`), which
  caps how fast a single client can burn through your quota/budget even if
  something calls the endpoint in a loop.

**Set up for a real organization:**
1. **Never share one key across environments.** Generate separate API keys
   for local dev, staging, and production (all providers support creating
   multiple keys). If a dev key leaks, production is unaffected — and you
   can revoke just that one.
2. **Store keys in your host's secret manager, not in files.** Don't ship
   `.env.local` around — set the variables directly in:
   - Vercel: Project Settings → Environment Variables (scoped per
     environment: Development/Preview/Production).
   - Render/Railway/Fly.io: their dashboard's "Environment" / "Secrets" tab.
   - Docker/Kubernetes: mount as a Secret, not a baked-in `ENV` in the image.
3. **Principle of least privilege.** If the provider supports scoped/restricted
   keys (e.g. usage-only, no billing access), use those for the app server.
4. **Rotate on offboarding.** Anyone who had access to the production env
   var console should trigger a key rotation when they leave the team —
   revoke the old key at the provider, generate a new one, update the host's
   env var, redeploy.
5. **Watch usage, not just uptime.** Every provider dashboard (OpenAI,
   Anthropic, Google AI Studio) shows request volume and cost. Combine that
   with the app's own `GenerationLog` table (`prisma/schema.prisma`) —
   logging `provider`, `succeeded`, and token counts per generation — to
   catch abuse (e.g. one user hammering the endpoint) independent of the
   provider's own dashboard.
6. **Set a hard budget cap at the provider**, where supported (OpenAI and
   Google AI Studio both support usage limits/alerts) — a safety net if
   the rate limiter is ever misconfigured or bypassed.

## 11. Deployment guide

**Frontend + API routes — Vercel**
1. Push this repo to GitHub.
2. Import it in Vercel.
3. Set env vars from `.env.example` (at minimum `OPENAI_API_KEY` or
   `ANTHROPIC_API_KEY` + `LLM_PROVIDER`, and `DATABASE_URL` once Postgres is
   provisioned).
4. Deploy — Vercel runs `next build` automatically.

**Database — Supabase Postgres (or Neon/Railway)**
1. Create a project, copy the connection string into `DATABASE_URL`.
2. Run `npm run db:push` locally (or in CI) to create the tables.

**Alternative backend host (Render/Railway/Fly.io)**
If you split the API into a standalone service later, the route handlers in
`src/app/api/quiz/*` can be lifted into an Express/FastAPI service largely
unchanged — the business logic already lives in `src/lib/*`, independent of
the Next.js route wrapper.

---

## 12. Known sandbox-only limitations

Two things in this generated build were validated for correctness but
couldn't be fully executed inside the tool sandbox that built it, purely
because its network allowlist blocks two external hosts — both work
normally on any real machine, CI runner, or hosting provider:

- **`npx prisma generate`** needs to download a query-engine binary from
  `binaries.prisma.sh`. Run it once you `npm install` locally — the Prisma
  code itself (schema, adapter, repository) is standard and was
  typechecked in isolation.
- **`next/font/google`** fetches font files from `fonts.googleapis.com` at
  build time. This resolves automatically in a normal environment; the rest
  of the build (TypeScript, bundling, all pages/routes) was verified to
  compile successfully with these fonts stubbed out.
