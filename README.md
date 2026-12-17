# Portfolify — Resume to Portfolio Generator

Automatically transform an uploaded PDF resume into a responsive, publishable personal portfolio website with zero manual data entry.

**Live Deployment (Vercel):**
- **Backend API:** https://portfolio-builder-bice-xi.vercel.app/
- **API Health:** https://portfolio-builder-bice-xi.vercel.app/api/v1/health
- **Interactive OpenAPI Docs:** https://portfolio-builder-bice-xi.vercel.app/api/docs
- **Frontend App:** Deployable from `frontend/` with `VITE_API_URL=https://portfolio-builder-bice-xi.vercel.app`

---

## Key Features

- **Zero Manual Data Entry:** Upload a PDF resume and automatically extract structured profile data (name, headline, about, contact & links, education, experience, projects, technical skills, certifications, and achievements).
- **PDF Reading-Order & Hyperlink Extraction:** Uses `pdfjs-dist` to reconstruct lines in reading order and recover clickable link annotations (`GitHub`, `LinkedIn`, project demos) that are hidden behind anchor text.
- **AI Extraction + Deterministic Fallback:** Powered by Google Gemini (`gemini-2.5-flash`) structured JSON output with automatic fallback to a heading/regex heuristic parser if `GEMINI_API_KEY` is omitted or unavailable.
- **Anti-Hallucination Grounding:** Verifies extracted emails, phone numbers, URLs, and entity names against the raw PDF text before generating the portfolio—dropping unverified contact details and omitting empty sections cleanly.
- **Zero Signup Wall + Optional Accounts:** Visitors can drop a PDF on the landing page to generate a portfolio immediately via an automatic anonymous guest session (`POST /api/v1/auth/guest`), or sign up / log in (`Prisma ORM` + salted `scrypt` hashes + HS256 JWTs) to persist and manage multiple portfolios across sessions.
- **Persistent Dashboard & Live Preview:** Multi-device preview (`Desktop` / `Tablet` / `Mobile`), 3 switchable themes (`Linear Minimal`, `Editorial Mono`, `Modern Bento`), section visibility toggles, public `/p/:slug` server-rendered pages, and standalone HTML/ZIP download.

---

## Screenshots

| Landing & PDF Dropzone | Live AI Extraction Pipeline |
| :---: | :---: |
| ![Landing Page](screenshots/01-landing-page.png) | ![AI Processing](screenshots/02-ai-processing.png) |

| Portfolio Editor & Device Preview | Generated Public Portfolio |
| :---: | :---: |
| ![Portfolio Dashboard](screenshots/03-portfolio-dashboard.png) | ![Generated Portfolio](screenshots/04-generated-portfolio.png) |

---

## Architecture

```mermaid
flowchart LR
  U[React + Tailwind Frontend] -->|1. Signup / Login JWT| API[Express 5 API]
  U -->|2. POST /api/v1/resumes PDF| API
  API -->|3. Validate magic bytes + pages| PDF[pdfjs-dist Legacy]
  API -->|4. Store job + return 202| DB[(Supabase Postgres + Prisma ORM)]
  API -->|5. Enqueue job| Q[p-queue Worker / Inline on Vercel]
  Q -->|6. Extract text + link annotations| PDF
  Q -->|7. Structured parse / fallback| LLM[Gemini 2.5 Flash / Regex Fallback]
  Q -->|8. Grounding check + normalize| V[Verify & Normalize]
  V -->|9. Save Portfolio + ready| DB
  U -->|10. Poll status / load dashboard| API
  V2[Public Visitor /p/:slug] -->|11. SSR HTML + CSP| API
```

---

## Tech Stack

| Layer | Technology | Why |
| :--- | :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS, React Router, `lucide-react` | Fast SPA bundle, utility-first responsive design tokens, clean routing |
| **Backend API** | Node.js 22+, Express 5, Zod, Helmet, CORS, Rate Limit | Lightweight REST API with strict schema validation and security headers |
| **ORM & Database** | Prisma ORM + PostgreSQL (Supabase) | Type-safe models (`User`, `Resume`, `Portfolio`), atomic transactions, migrations |
| **PDF Extraction** | `pdfjs-dist` (legacy Node build) | Extracts both reading-order text and PDF URI link annotations |
| **AI & Parsing** | `@google/genai` (`gemini-2.5-flash`) + Heuristic Regex Parser | Structured JSON schema output with graceful zero-key fallback |
| **Async Queue** | `p-queue` (in-process) | Bounded concurrency without Redis overhead (inline execution on Vercel serverless) |
| **Auth & Security** | `jose` (HS256 / JWKS), `node:crypto` (`scrypt`), `escapeHtml` | Salted password hashing, JWT verification, strict CSP, XSS-safe HTML themes |
| **API Docs & Tests** | Swagger UI (`openapi.yaml`), Vitest, Supertest, `pdf-lib` | Interactive `/api/docs` and automated unit + integration tests with synthetic PDFs |

---

## Implementation Approach

1. **Extraction (`backend/src/pipeline/extract.js` & `backend/src/lib/pdfjs.js`):** Lazily loads `pdfjs-dist` (with `pdf.worker.mjs` pre-registered and harmless canvas polyfill stubs for clean Vercel cold starts), validates `%PDF-` magic bytes and page limit (`<= 6`), groups PDF text items by Y-coordinate and sorts left-to-right by X, and extracts clickable `Link` annotations alongside nearby anchor text.
2. **Parsing (`backend/src/pipeline/parse.js`):** Sends `<resume>` text and `<links>` metadata to Gemini using a strict JSON response schema (with prompt-injection boundaries). Falls back automatically to `fallbackParser.js` if no Gemini key is set or an API error occurs.
3. **Grounding & Normalization (`verify.js` & `normalize.js`):** Ensures contact info exists in the source text/annotations, flags low-overlap entities, deduplicates skills case-insensitively, normalizes URLs, preserves multi-education entries, all contact links (`GitHub`, `LinkedIn`, `LeetCode`, `Website`), and positions of responsibility, and marks empty sections hidden so no blank sections render.
4. **Single-Source HTML Themes (`backend/src/shared/themes/`):** Pure JS theme renderers (`minimal`, `developer`, `editorial`) generate self-contained HTML with SEO/Open Graph/JSON-LD metadata, dark mode (`prefers-color-scheme`), print CSS, and strict XSS escaping for `/p/:slug` SSR and ZIP downloads.

---

## Repository Structure

```text
resume-builder/
├── backend/
│   ├── api/index.js                  # Explicit Vercel serverless (req, res) handler for Express
│   ├── vercel.json                   # Vercel framework: null, catch-all routes, 60s function timeout
│   ├── prisma/schema.prisma          # User, Resume, and Portfolio models
│   ├── supabase/migrations/          # SQL migrations (tables, RLS, storage, triggers)
│   ├── src/
│   │   ├── config/env.js             # Zod-validated environment configuration
│   │   ├── controllers/              # Auth, Health, Resumes, Portfolios, Public SSR, Account
│   │   ├── docs/openapi.yaml         # OpenAPI 3.0 spec served at /api/docs
│   │   ├── lib/                      # Prisma client, lazy pdfjs loader, memory store, Supabase, Pino logger
│   │   ├── llm/                      # Gemini provider + prompt builder
│   │   ├── middleware/               # JWT auth, Multer upload, PDF validator, Zod validator, rate limit
│   │   ├── pipeline/                 # extract -> parse -> verify -> normalize -> queue
│   │   ├── routes/                   # /api/v1/*, /api/docs, and /p/:slug
│   │   ├── services/                 # Business logic & Prisma queries
│   │   └── shared/                   # Shared Zod schemas, error codes, & pure HTML themes
│   └── tests/                        # Synthetic PDF fixtures + Vitest unit & integration tests
├── frontend/
│   ├── vercel.json                   # Vercel SPA rewrite configuration
│   ├── public/images/                # Static landing & preview assets
│   └── src/
│       ├── context/                  # Auth, resume upload, & portfolio state
│       ├── data/                     # Sample demo data & backend-to-UI mapper
│       ├── lib/                      # API client & optional Supabase client
│       ├── pages/                    # LandingPage, AuthPage, ProcessingScreen, PortfolioDashboard, GeneratedPortfolio
│       └── utils/                    # Standalone HTML export helper
├── .env.example                      # Environment variable template
├── eslint.config.js                  # Root ESLint flat config
└── package.json                      # Monorepo npm workspaces & scripts
```

---

## Local Setup & Execution

### Prerequisites
- Node.js `>= 20` and npm `>= 9`
- PostgreSQL database (Supabase Postgres or local Postgres)

### Steps
1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Fill in `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, and optionally `GEMINI_API_KEY`:
   > **No Gemini key?** Leave `GEMINI_API_KEY` empty—the heuristic regex parser runs automatically.

3. **Apply database migrations & generate Prisma Client**
   ```bash
   cd backend
   npx prisma db execute --file supabase/migrations/0001_init.sql --schema prisma/schema.prisma
   npx prisma db execute --file supabase/migrations/0002_auth_users.sql --schema prisma/schema.prisma
   npx prisma generate
   cd ..
   ```

4. **Run the application**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`
   - Swagger Docs: `http://localhost:5000/api/docs`
   - Health Check: `http://localhost:5000/api/v1/health`

---

## Environment Variables

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `PORT` | No | `5000` | Backend HTTP port |
| `NODE_ENV` | No | `development` | `development` \| `test` \| `production` |
| `WEB_ORIGIN` | No | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `PUBLIC_BASE_URL` | No | `http://localhost:5000` | Canonical base URL for `/p/:slug` links |
| `JWT_SECRET` | Yes | dev fallback | Secret key for signing 7-day auth JWTs |
| `DATABASE_URL` | Yes | — | Postgres pooled connection URL (percent-encode special chars in password) |
| `DIRECT_URL` | Yes | — | Direct Postgres connection URL for Prisma CLI migrations |
| `GEMINI_API_KEY` | No | — | Google Gemini API key (uses heuristic fallback when empty) |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Gemini model ID |
| `VITE_API_URL` | Vercel/Split | `""` | Backend base URL for frontend API requests (e.g. `https://your-api.vercel.app`) |
| `SUPABASE_URL` / `ANON` / `SERVICE_ROLE` | Optional | — | Optional Supabase Auth/Storage/Realtime integration |

---

## Deploying on Vercel

Deploy as **two Vercel projects** from this single GitHub repository (recommended for monorepos):

### 1. Deploy Backend (`Root Directory: backend`) — Live at `https://portfolio-builder-bice-xi.vercel.app`
1. Import the repository in Vercel and set **Root Directory** to `backend`.
2. Vercel uses [backend/vercel.json](backend/vercel.json) (`framework: null`, catch-all `routes` to `/api/index.js`, `maxDuration: 60`) and [backend/api/index.js](backend/api/index.js).
3. Add Environment Variables in Vercel Project Settings:
   - `NODE_ENV=production`
   - `DATABASE_URL` and `DIRECT_URL` (with URL-encoded password)
   - `JWT_SECRET` (random 32+ byte hex string)
   - `GEMINI_API_KEY` (optional)
   - `GEMINI_MODEL=gemini-2.5-flash`
   - `WEB_ORIGIN=https://<your-frontend>.vercel.app`
   - `PUBLIC_BASE_URL=https://portfolio-builder-bice-xi.vercel.app`
4. Deploy and verify `https://portfolio-builder-bice-xi.vercel.app/` (`200 OK`) and `https://portfolio-builder-bice-xi.vercel.app/api/v1/health`.

> **Serverless Production Notes:**
> - On Vercel (`VERCEL=1`), `POST /api/v1/resumes` automatically runs the PDF pipeline inline before returning so serverless invocations never freeze mid-parse.
> - `backend/src/app.js` exports only `{ createApp }` (no default export) and `vercel.json` sets `"framework": null` so Vercel's zero-config Express detector never intercepts `/` directly; every route enters cleanly through `backend/api/index.js`.
> - `pdfjs-dist` is lazy-loaded inside `backend/src/lib/pdfjs.js` so cold starts on non-PDF routes emit zero `@napi-rs/canvas` polyfill warnings.

### 2. Deploy Frontend (`Root Directory: frontend`)
1. Import the same repository in Vercel as a second project and set **Root Directory** to `frontend`.
2. Framework Preset: **Vite** (`npm run build`, output `dist`).
3. Add Environment Variable:
   - `VITE_API_URL=https://portfolio-builder-bice-xi.vercel.app`
4. Deploy! [frontend/vercel.json](frontend/vercel.json) handles SPA client-side routing rewrites (`/auth`, `/dashboard`, `/processing`, `/portfolio`).

---

## API Summary & Error Codes

Full interactive OpenAPI documentation is available at `/api/docs`.

| Method & Path | Auth | Purpose |
| :--- | :---: | :--- |
| `GET /` | — | API service metadata & quick links (`200 OK`) |
| `GET /api/v1/health` | — | Uptime, Prisma DB reachability, LLM status |
| `POST /api/v1/auth/guest` | — | Create instant anonymous guest session & JWT |
| `POST /api/v1/auth/signup` | — | Register user & issue JWT |
| `POST /api/v1/auth/login` | — | Log in & issue JWT |
| `GET /api/v1/auth/me` | ✓ | Current authenticated user |
| `POST /api/v1/resumes` | ✓ | Upload PDF resume (async `202` locally, inline `200` on Vercel) |
| `GET /api/v1/resumes/:id` | ✓ | Pipeline status, timings, and `portfolioId` |
| `POST /api/v1/resumes/:id/retry` | ✓ | Re-queue failed resume |
| `GET /api/v1/portfolios` | ✓ | List user's portfolios |
| `GET /api/v1/portfolios/:id` | ✓ | Get portfolio JSON |
| `PATCH /api/v1/portfolios/:id` | ✓ | Update theme, slug, data, or section visibility |
| `POST /api/v1/portfolios/:id/publish` | ✓ | Publish portfolio to `/p/:slug` |
| `GET /api/v1/portfolios/:id/export` | ✓ | Download self-contained `.zip` (`index.html` + `README.txt`) |
| `GET /p/:slug` | — | Server-rendered HTML portfolio with strict CSP & SEO tags |

**Standard Error Envelope:** `{ "success": false, "error": { "code": "...", "message": "..." } }`
Codes: `NO_FILE` (400), `INVALID_FILE_TYPE` (415), `FILE_TOO_LARGE` (413), `TOO_MANY_PAGES` (422), `PDF_PARSE_FAILED` (422), `NO_EXTRACTABLE_TEXT` (422), `NOT_A_RESUME` (422), `UNAUTHORIZED` / `INVALID_CREDENTIALS` (401), `EMAIL_TAKEN` / `SLUG_TAKEN` (409), `VALIDATION_ERROR` (422), `RATE_LIMITED` (429).

---

## Testing & Verification

```bash
npm run lint   # ESLint (backend) + oxlint (frontend)
npm test       # Vitest unit & integration tests using synthetic PDFs
npm run build  # Vite production bundle
```

All test fixtures in `backend/tests/fixtures/` use synthetic, anonymized resumes generated via `pdf-lib`.
