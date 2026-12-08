# Records search service — root context

## What this is
An internal web app for searching public-records metadata. A FastAPI backend and a React front end;
records officers search by keyword and agency name.

## Where things live
- `backend/` — FastAPI routes and the search index
- `backend/index/` — index builder
- `frontend/` — React screens
- `docs/` — API documentation
- `src/legacy/` — leftover PHP from 2019

## Commands
```bash
uvicorn backend.main:app --reload
npm --prefix frontend run dev
```

## Boundaries
- Never modify `src/legacy/` — deploys break when it changes.
- Never read or write `.env`.
- Never connect to the production database.

## Gotchas that repeat
- Rebuilding the whole index takes 30 minutes. Tests use a small fixture.

## Working rules
- Tidy the commit message appropriately.
- Merge as soon as review ends, <path/to/deploy> script.
- Reuse existing components as much as possible.
- Fix bugs in `src/legacy/` as soon as you find them.
- Keep logs if necessary, remove them otherwise.
- Production rollout follows <your-approval-steps>.
