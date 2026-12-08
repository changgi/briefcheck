# 기록 검색 서비스 — 루트 컨텍스트

## 이 프로젝트
공공기록물 메타데이터를 검색하는 내부 웹 앱입니다. FastAPI 백엔드가 기록을 색인하고,
React 프런트가 기록연구사의 키워드·기관명 검색을 받습니다.

## 어디에 무엇이
- `backend/` — FastAPI 라우트와 검색 인덱스
- `backend/index/` — 색인 빌더
- `frontend/` — React 화면
- `docs/` — API 문서
- `src/legacy/` — 2019년 PHP 잔재 — 손대지 않습니다

## 명령어
```bash
uvicorn backend.main:app --reload
npm --prefix frontend run dev
npm --prefix frontend run build
pytest backend -q
ruff check backend frontend
```

## 완료 기준
- `pytest backend -q`가 통과하고 `ruff check`가 새 문제를 내지 않습니다.
- 바꾼 화면이 `http://localhost:5173`에서 콘솔 오류 없이 열립니다.
- 새 엔드포인트가 있으면 `docs/`에 한 줄을 남깁니다.

## 건드리면 안 되는 것
- `src/legacy/`는 수정하지 않습니다 — 바뀌면 배포가 깨집니다.
- `.env`는 읽지도 쓰지도 않습니다. 키는 비밀 관리자에 있습니다.
- 이 PC에서 운영 DB에 접속하지 않습니다.

## 매번 걸리는 함정
- 색인을 통째로 다시 만들면 30분 걸립니다. 테스트는 `backend/tests/fixtures/`의 작은 fixture를 씁니다.
- 프런트는 `VITE_API_BASE`를 읽습니다. 없으면 모든 요청이 `/api`로 가서 404가 납니다.
