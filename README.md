# School Result Automation System (SRAS)

SRAS is a single-school, teacher-first web platform for reviewing OCR-extracted marks and producing school-approved, editable Excel result workbooks. The source of truth for the product is [SRAS_V1_Implementation_Plan.md](SRAS_V1_Implementation_Plan.md).

## Current status

The foundation is being built. It currently provides a FastAPI service with versioned health endpoints and a Next.js application shell. Academic data, authentication, OCR, and report generation will be added in the implementation-plan order.

## Local setup

1. Copy `.env.example` to `.env` and change all placeholder secrets.
2. Start the stack: `docker compose up --build`.
3. Open `http://localhost:3000` for the web app.
4. Check the API: `http://localhost:8000/api/v1/health/live`.

## Local commands without Docker

API:

```bash
cd apps/api
python3 -m venv .venv
.venv/bin/pip install -e '.[dev]'
.venv/bin/uvicorn app.main:app --reload --port 8000
```

Web:

```bash
cd apps/web
npm install
npm run dev
```

## Repository layout

- `apps/api` — FastAPI backend.
- `apps/web` — Next.js TypeScript frontend.
- `docs` — architecture decisions and operational documentation.
- `infra` — deployment infrastructure (added in the deployment phase).
- `fixtures` — sanitized, non-production test data only.

Never commit real student information, original mark-register images, production secrets, or generated reports.
