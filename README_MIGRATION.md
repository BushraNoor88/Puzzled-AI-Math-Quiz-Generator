# Puzzled: migration to React + FastAPI + PostgreSQL

This package converts the Node/Prisma backend into a **FastAPI + SQLAlchemy + Pydantic + PostgreSQL** backend.
The React (Next.js) frontend stays; only the data layer of the frontend was swapped.

## What is inside

```
backend/                 NEW  FastAPI server
  app/main.py            app, CORS, error handlers, /api/v1/health
  app/config.py          settings from backend/.env
  app/database.py        SQLAlchemy engine/session
  app/models.py          User, Quiz, GenerationLog   (PostgreSQL tables)
  app/schemas.py         Pydantic schemas + validation (camelCase JSON, same as the frontend)
  app/auth.py            Clerk JWT verification (JWKS) + user provisioning
  app/errors.py          one error format: { "error": "..." }
  app/routers/           quizzes.py (CRUD), generations.py (AI), users.py (profile)
  app/services/          prompts, 2-stage pipeline, validators, rate limiter, LLM providers
  alembic/               database migration (0001_initial)
  tests/                 15 API tests (pytest)
src/lib/api-client.ts    NEW  API_URL + Clerk token helper
src/lib/db/api-adapter.ts NEW repository that talks to the backend (guests fall back to localStorage)
src/lib/db/index.ts      CHANGED  now returns ApiQuizRepository
src/app/generate/page.tsx CHANGED calls POST /api/v1/generations
.env.example             CHANGED  frontend variables only
cleanup.js               removes the old Node backend files
```

## 1. Apply the package

1. Copy everything from this folder into your project root, **replacing** files when asked.
2. Preview the clean-up, then run it:
   ```
   node cleanup.js --dry-run
   node cleanup.js
   npm install
   ```
   (It deletes `prisma/`, `src/app/api/`, `src/lib/llm|prompts|validation`, the old backend tests, and drops the
   `prisma`, `@prisma/client`, `openai`, `zod` dependencies.)

## 2. Run it

**PostgreSQL** (create the database once):
```
psql -U postgres -c "CREATE DATABASE mathquiz;"
```

**Backend** (Python 3.11+):
```
cd backend
python -m venv venv
venv\Scripts\activate          # Windows      (macOS/Linux: source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env         # macOS/Linux: cp .env.example .env   -> then edit .env
uvicorn app.main:app --reload
```
Open http://localhost:8000/docs for the interactive Swagger UI (good for screenshots).

In `backend/.env` set at least:
* `DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/mathquiz`
* `CLERK_JWKS_URL=https://YOUR-CLERK-DOMAIN/.well-known/jwks.json` (Clerk dashboard -> API Keys -> JWKS URL)
* optional: `CLERK_ISSUER` (your Clerk Frontend API URL) and an LLM key (`GEMINI_API_KEY` ...). With no key, the built-in
  mock provider generates quizzes, so the app works for demos.

Tables are created automatically on start (`AUTO_CREATE_TABLES=true`). To use migrations instead:
set `AUTO_CREATE_TABLES=false` and run `alembic upgrade head`.

**Frontend** (project root):
```
copy .env.example .env.local     # add your Clerk keys; NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```

## 3. API (all under /api/v1)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | /health | public | service + database status |
| POST | /generations | optional (rate limited, 15/min) | generate a quiz draft with the LLM |
| GET | /quizzes | required | list own quizzes (limit, offset, difficulty, q) |
| POST | /quizzes | required | create a quiz (409 if id exists) |
| GET | /quizzes/{id} | required, owner | read one quiz |
| PUT | /quizzes/{id} | required, owner | create-or-replace (what the UI's Save uses) |
| DELETE | /quizzes/{id} | required, owner | delete (204) |
| POST | /quizzes/{id}/duplicate | required, owner | copy a quiz |
| GET / PATCH / DELETE | /users/me | required | profile, preferences, delete account |

Errors always look like `{ "error": "message" }`: 401 no/invalid token, 404 not found **or not yours**, 422 validation,
429 rate limit (with `Retry-After`), 502 LLM failed after 3 attempts.

## 4. Tests

```
cd backend
pytest -q          # 15 tests: generation, validation, rate limit, CRUD, ownership, profile, cascade delete
cd .. && npm test  # remaining frontend tests (PDF/DOCX/formatting/dashboard)
```

## 5. Troubleshooting

* **CORS error in the browser** -> `FRONTEND_URL` in `backend/.env` must equal the address you open (e.g. `http://localhost:3000`).
* **401 "Authentication is not configured"** -> `CLERK_JWKS_URL` is empty.
* **401 "Invalid or expired token"** -> wrong Clerk instance (JWKS URL / issuer must match the keys in `.env.local`).
* **Dashboard is empty after login** -> old quizzes lived in the browser's localStorage; they are not copied to PostgreSQL. Generate and save a new one.
* **`psycopg` install problems on Windows** -> `pip install "psycopg[binary]"` (already in requirements.txt).

## 6. Requirement checklist (viva)

| Lab Terminal requirement | Where |
|---|---|
| React front end, components/props/state/hooks, fetch API | `src/components`, `src/app`, `src/lib/api-client.ts`, `src/lib/db/api-adapter.ts` |
| FastAPI REST API | `backend/app/routers/*` |
| PostgreSQL + ORM | `backend/app/models.py` (SQLAlchemy), `backend/alembic/` |
| Pydantic schemas + data validation | `backend/app/schemas.py`, `backend/app/services/validators.py` |
| CRUD | `backend/app/routers/quizzes.py`, `users.py` |
| Business logic | `backend/app/services/` (2-stage AI pipeline, retries, semantic validation, marks, rate limit) |
| Authentication / multiple users | `backend/app/auth.py` (Clerk JWT), ownership checks in `quizzes.py` |
