# 기록 검색 서비스 — root context

## What this is
An internal search app for public-records metadata. A FastAPI backend indexes the records and a React
front end lets a records officer search by keyword and agency name.

## Where things live
- `backend/` — FastAPI routes and the search index
- `backend/index/` — index builder
- `frontend/` — React screens
- `docs/` — API documentation
- `src/legacy/` — leftover PHP code from 2019; do not touch

## Commands
```bash
uvicorn backend.main:app --reload
npm --prefix frontend run dev
npm --prefix frontend run build
pytest backend -q
ruff check backend frontend
```

## Done means
- `pytest backend -q` passes and `ruff check` reports no new issues.
- The changed screen loads at `http://localhost:5173` with no console error.
- `docs/` has one line describing any new endpoint.

## Boundaries
- Never edit `src/legacy/` — deploys break when it changes.
- Never read or write `.env`. Keys live in the secret manager.
- Never connect to the production database from this machine.

## Gotchas that repeat
- Rebuilding the whole index takes 30 minutes. Tests must use the small fixture in `backend/tests/fixtures/`.
- The front end reads `VITE_API_BASE`; without it every request goes to `/api` and 404s.
