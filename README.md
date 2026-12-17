# Portfolify / Folio — Resume to Portfolio Generator

Turn a PDF resume into a polished, publishable personal portfolio website with zero manual data entry.

## Architecture

```mermaid
flowchart LR
  U[Browser / React UI] -->|1. Silent Anon Auth| SA[Supabase Auth]
  U -->|2. POST /api/v1/resumes PDF| API[Express 5 API]
  API -->|3. Store private PDF| ST[(Supabase Storage)]
  API -->|4. Insert queued row| DB[(Supabase Postgres + Prisma ORM)]
  API -->|5. Enqueue job| Q[p-queue Worker]
  Q -->|6. Extract text + links| PDF[pdfjs-dist Legacy]
  Q -->|7. Structured parse / fallback| LLM[Gemini / Regex Fallback]
  Q -->|8. Grounding check + normalize| V[Verify & Normalize]
  V -->|9. Write portfolio + ready| DB
  DB -->|10. Realtime + Polling| U
  V2[Visitor /p/:slug] -->|11. SSR HTML + CSP| API
```

## Project Structure

Only `frontend/` and `backend/` workspaces live at the root:

```
resume-builder/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma             # Prisma ORM models mapped to public.resumes & public.portfolios
│   ├── src/
│   │   ├── config/env.js             # Zod-validated environment configuration
│   │   ├── lib/                      # Prisma ORM client, Supabase (Auth/Storage), & Pino logger
│   │   ├── middleware/               # JWKS auth, multer, PDF magic-byte/page validation, rate limit
│   │   ├── llm/                      # Provider abstraction + Gemini structured JSON prompt
│   │   ├── pipeline/                 # extract -> parse -> verify -> normalize -> queue
│   │   ├── shared/                   # Zod schemas, error codes, & pure HTML themes
│   │   ├── services/                 # Resume, Portfolio, and Account deletion services
│   │   ├── controllers/              # Thin Express controllers
│   │   ├── routes/                   # /api/v1/*, /api/docs, and /p/:slug
│   │   └── docs/openapi.yaml         # OpenAPI 3.0 specification
│   ├── supabase/
│   │   ├── migrations/0001_init.sql  # Tables, RLS policies, storage bucket, realtime, RPC
│   │   ├── seed.sql
│   │   └── config.toml
│   └── tests/                        # Synthetic PDF fixtures + unit & integration tests
└── frontend/                         # React + JavaScript + Tailwind + Supabase Auth/Realtime
```

## Quick Start (Local)

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   Fill in `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY`.
   Then generate the Prisma Client:
   ```bash
   npm run prisma:generate --workspace=backend
   ```
   > **No Gemini key?** Leave `GEMINI_API_KEY` blank (or set `LLM_MOCK=true`). The backend automatically falls back to the heading-based heuristic parser so the pipeline never dead-ends.

3. **Run Supabase migrations**
   - **Local Supabase:**
     ```bash
     supabase --workdir backend start
     supabase --workdir backend db reset
     ```
   - **Supabase Cloud:**
     ```bash
     supabase --workdir backend link --project-ref <your-project-ref>
     supabase --workdir backend db push
     ```
   - In the Supabase Dashboard under **Authentication → Providers**, make sure **Anonymous Sign-Ins** and **Google** (optional) are enabled.

4. **Start Backend + Frontend**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`
   - Swagger Docs: `http://localhost:5000/api/docs`
   - Health Check: `http://localhost:5000/api/v1/health`

## Testing & Verification

```bash
npm test      # Vitest unit & integration suite (uses synthetic PDFs in backend/tests/fixtures)
npm run lint  # ESLint (backend) + oxlint (frontend)
npm run build # Vite production build (frontend)
```

## Key Design Decisions & Security

- **Per-Request RLS Client:** Every authenticated request creates a Supabase client scoped with the caller's Bearer JWT (`clientForUser(jwt)`), verified via JWKS (`jose`) with `getUser` fallback. `SUPABASE_SERVICE_ROLE_KEY` is restricted to background worker and storage operations.
- **PDF Hyperlink Annotations:** `backend/src/pipeline/extract.js` extracts both reading-order text and clickable PDF link annotations (`page.getAnnotations()`), recovering GitHub/LinkedIn URLs hidden behind text labels.
- **Anti-Hallucination Grounding:** `backend/src/pipeline/verify.js` drops unverified contact details not present in the PDF text/links and flags low-overlap entity names in `meta.unverified`.
- **Single-Source HTML Themes & Strict CSP:** `backend/src/shared/themes/` renders self-contained HTML with `escapeHtml`, `http(s)/mailto/tel` protocol allowlisting, JSON-LD `Person` metadata, and strict `Content-Security-Policy` headers on `/p/:slug`.
- **PII-Free Logging:** `pino-http` logs request IDs and per-stage durations without logging raw resume text or personal data.

