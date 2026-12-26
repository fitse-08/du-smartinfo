# DU-SmartInfo

Dilla University public information portal with direct publishing by approved department staff, superadmin control over staff account registrations, and a grounded RAG chatbot (React/Vite + Django REST Framework + PostgreSQL/pgvector).

## Architecture

- **Frontend:** React 19, Vite, React Bootstrap, React Router (`frontend/`)
- **Backend:** Django 6.1, Django REST Framework, Session/CSRF auth (`backend/`)
- **Database:** PostgreSQL 16 with `pgvector` (`docker-compose.yml`)
- **RAG:** `intfloat/multilingual-e5-small` embeddings stored in `pgvector`, cosine-similarity retrieval strictly over published updates within their availability dates, concise answers (1–2 sentences, max ~60 words) with citations.

## Local Environment Setup

Copy `.env.example` to `.env` in the project root and set values locally (never commit `.env` or real API keys):

- `SECRET_KEY`: random Django secret key
- `DEBUG`: `True` for local dev, `False` for production
- `ALLOWED_HOSTS`: `localhost,127.0.0.1`
- `DATABASE_URL`: PostgreSQL connection URL (e.g. matching `docker-compose.yml`)
- `LLM_MODE`:
  - `llm` to use the existing Gemini integration (`google-genai`)
  - `extractive` for offline concise sentence selection (selects only the top 1–2 relevant sentences, never returns whole chunks)
- `LLM_API_KEY`: your Gemini API key (required when `LLM_MODE=llm` or for image OCR)
- `LLM_MODEL`: Gemini model name (e.g. `gemini-2.5-flash`)
- `EMBEDDING_MODEL`: `intfloat/multilingual-e5-small`
- `SIMILARITY_THRESHOLD`: e.g. `0.80`

## Running Locally

1. **Start PostgreSQL (pgvector):**
   ```bash
   docker compose up -d
   ```
2. **Apply database migrations (from `backend/`):**
   ```bash
   .venv/bin/python manage.py migrate
   ```
   Migration `0004_direct_publishing_and_idempotency` safely promotes old `pending` records submitted by **already-approved** staff accounts to published (`approved`), while leaving `rejected`, `draft`, `archived`, and unknown-owner records untouched.
3. **Create a superadmin account if needed:**
   ```bash
   .venv/bin/python manage.py createsuperuser
   ```
4. **Start Django backend:**
   ```bash
   .venv/bin/python manage.py runserver 8000
   ```
5. **Start React frontend (from `frontend/`):**
   ```bash
   npm install
   npm run dev
   ```

## Private Staff Routes & Publishing Rules

- **Staff sign-in:** `/login` (not linked in public navbar)
- **Staff registration:** `/register` (not linked in public navbar; accounts stay `pending` until reviewed by superadmin)
- **Superadmin dashboard:** `/admin` — manages **staff registration requests only** (approve/reject with optional reason). There is no per-document approval queue.
- **Department dashboard:** `/dept` — approved staff publish **News**, **Events**, or **Announcements** immediately under their **registered department** (enforced server-side), with optional availability start/end dates.
