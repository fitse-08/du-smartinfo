# DU-SmartInfo

University information portal with an AI-powered, Retrieval-Augmented-Generation (RAG) based chatbot for Dilla University.

Final year project, Department of Computer Science, Dilla University, 2026/27.
Advisor: Mr. Adisu M.

## About the project

Students often have to visit several offices to find routine information such as admission rules, registration procedures or the academic calendar. DU-SmartInfo gives them one public website where **only information approved by the system administrator is published**, and a chatbot that answers questions **only from that approved information**, shows its sources, and refers the student to the responsible office when it does not know.

One system, two parts that depend on each other:

- **Portal:** department and office administrators submit information; the system administrator approves it or rejects it with a reason. Only approved content is public.
- **Chatbot (RAG):** retrieves the best-matching approved passages and has a language model write an answer from them alone.

## Current status

**Phase I: frontend prototype running on mock data.**

| Area | Status |
|---|---|
| Public home page | Working (mock data) |
| Departments and offices directory with search and filters | Working (mock data) |
| Quick finder (`Ctrl+K`) | Working |
| Department / office pages | Working (mock data) |
| Staff sign-in at `/login` with protected dashboards | Working (mock data) |
| Department dashboard, administrator pages | In progress |
| Staff registration (staff ID, department, email verification) | Planned |
| Django REST API and PostgreSQL | Planned (Phase II) |
| RAG chatbot | Planned (Phase II) |

All data in the prototype is sample data. Nothing in it is official university information.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, React Router, Bootstrap and React-Bootstrap |
| Backend (planned) | Python, Django, Django REST Framework |
| Database (planned) | PostgreSQL with pgvector |
| AI (planned) | Pre-trained multilingual embedding model, hosted language-model API |
| Tooling | Git and GitHub, ESLint, GitHub Actions (planned) |

Architecture: layered monolith with a REST API (presentation, API, business, data), plus one external language-model service.

## Getting started

Prerequisites: Node.js 20 or newer, npm, Git.

```bash
git clone https://github.com/du-smartinfo/du-smartinfo.git
cd du-smartinfo/frontend
cp .env.example .env
npm install
npm run dev
```

Open the address printed in the terminal (usually http://localhost:5173).

Other commands (run inside `frontend/`):

```bash
npm run lint     # check code style
npm run build    # production build into dist/
```

### Staff sign-in (prototype)

Staff pages are not linked from the public menu. Open `/login` directly (for example http://localhost:5173/login).

| Username | Role | Password |
|---|---|---|
| `registrar`, `cs`, `cafe` | Department or office administrator | `demo1234` |
| `admin` | System administrator | `demo1234` |

These are mock accounts for the prototype only.

## Environment variables

| Name | Where | Purpose |
|---|---|---|
| `VITE_USE_MOCK` | `frontend/.env` | `true` uses the built-in sample data; `false` calls the real API (Phase II) |

Copy `.env.example` to `.env`. Never commit real keys or passwords.

## Project structure

```
du-smartinfo/
  frontend/
    src/
      api/          API functions and mock data
      auth/         sign-in state and route protection
      components/   shared components (layout, unit card, quick finder)
      pages/        public, auth, dept and admin pages
      styles/       theme (green and white)
      utils/        helpers
  backend/          Django project (Phase II)
  docs/             report, diagrams, schedule
```

## Team

| Name | Role | ID |
|---|---|---|
| Fitsum Gezahegn | Frontend: public site, staff sign-in, department dashboard | |
| Yasin Mohammed | Frontend: system administrator pages | |
| Bahiru Gebeyehu | Backend and AI (to be confirmed) | |
| Wuhib Tsegaye | Backend and AI (to be confirmed) | |
| Tensay Terefe | Backend and AI (to be confirmed) | |

## Team workflow

- `main` always works. Each task is developed on its own branch (for example `feat/admin-review-queue`) and merged through a pull request reviewed by a teammate.
- Commit messages follow `feat: ...`, `fix: ...`, `docs: ...`, `chore: ...`.
- Lint and build must pass before merging.
- Every member commits under their own GitHub account.

## Roadmap

- **Phase I:** requirements, design, repository and CI, working frontend on mock data, report chapters 1 to 4.
- **Phase II:** login and roles, content management and approval workflow, knowledge base and retrieval, RAG chatbot with refusal and referral, testing, deployment, final report.