#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""화면 실조작 검증 (Playwright) — 표본 → 필터 → 통과 표본 → 직접 입력 → 내보내기 → 영문판.

정적 서버를 이 프로세스 안에서 띄우고 실제 브라우저로 눌러 확인한다. 실패하면 종료코드 1.

사용법: python3 scripts/e2e_check.py [--headed] [--shots snapshots]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import pathlib
import re
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parents[1]
for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright  # noqa: E402

HANGUL = re.compile(r"[\uac00-\ud7af]")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(directory: pathlib.Path, port: int = 0):
    handler = functools.partial(Quiet, directory=str(directory))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", port), handler)
    httpd.allow_reuse_address = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--headed", action="store_true")
    ap.add_argument("--shots", default="")
    args = ap.parse_args()

    shots = pathlib.Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    httpd = serve(ROOT)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/index.html"

    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=not args.headed, args=["--disable-gpu", "--disable-dev-shm-usage"])
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        resp = page.goto(url, wait_until="load")
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)

        check("응답 200", resp is not None and resp.status == 200, str(resp.status if resp else "none"))
        check("h1 하나", page.locator("h1").count() == 1)
        check("표본 자동 검사 — 상태", "36줄" in page.inner_text("#input-status"), page.inner_text("#input-status"))
        check("점수 67.5", page.inner_text("#score") == "67.5", page.inner_text("#score"))
        check("등급 C", page.inner_text("#grade") == "C", page.inner_text("#grade"))
        check("게이트 — 차단 3건", "차단 3건" in page.inner_text("#gate"), page.inner_text("#gate"))
        check("건수 3 / 7 / 0",
              page.inner_text("#c-block") == "3" and page.inner_text("#c-warn") == "7" and page.inner_text("#c-info") == "0",
              f"{page.inner_text('#c-block')} / {page.inner_text('#c-warn')} / {page.inner_text('#c-info')}")
        check("축 6개 · 없음 1개",
              page.locator(".axis").count() == 6 and page.locator('.axis[data-on="0"]').count() == 1,
              f"{page.locator('.axis').count()} / {page.locator('.axis[data-on=\"0\"]').count()}")

        n_find = page.locator("#findings li").count()
        check("발견 10건", n_find == 10, str(n_find))
        check("차단 항목에 미확정 표식", "확인 필요" in page.inner_text("#findings"), "")
        check("상충 항목에 경로", "src/legacy" in page.inner_text("#findings"), "")

        page.click('.seg[data-sev="blocker"]')
        page.wait_for_timeout(300)
        check("필터 — 차단 3건", page.locator("#findings li").count() == 3, str(page.locator("#findings li").count()))
        page.click('.seg[data-sev="warn"]')
        page.wait_for_timeout(300)
        check("필터 — 주의 7건", page.locator("#findings li").count() == 7, str(page.locator("#findings li").count()))
        page.click('.seg[data-sev="all"]')
        page.wait_for_timeout(300)
        check("필터 — 전체 복귀", page.locator("#findings li").count() == 10, str(page.locator("#findings li").count()))

        check("축 표 6행", page.locator("#axis-table tbody tr").count() == 6)
        check("검증 축이 없음", "없음" in page.locator("#axis-table tbody tr:nth-child(4)").inner_text(),
              page.locator("#axis-table tbody tr:nth-child(4)").inner_text().replace("\n", " ")[:80])

        skel = page.inner_text("#skeleton")
        check("골격에 완료 기준", "완료 기준" in skel, skel[:60].replace("\n", " "))
        check("골격에 있는 축은 제외", "이 프로젝트" not in skel, "")

        n_sent = page.locator("#report-body li").count()
        check("보고서 10문장", n_sent == 10, str(n_sent))
        report = page.inner_text("#report-body")
        check("보고서에 문자·줄·토큰", "595자" in report and "36줄" in report and "440토큰" in report, "")
        check("보고서에 차단 수", "차단" in report and "3" in report, "")

        # 통과 표본
        page.click("#sample-good")
        page.wait_for_function("document.querySelector('#grade').textContent.trim() === 'A+'", timeout=20000)
        check("통과 표본 — A+", page.inner_text("#grade") == "A+", page.inner_text("#grade"))
        check("통과 표본 — 게이트 통과", "적용 가능" in page.inner_text("#gate"), page.inner_text("#gate"))
        check("통과 표본 — 차단 0", page.inner_text("#c-block") == "0", page.inner_text("#c-block"))
        check("통과 표본 — 골격 없음", "빠진 섹션이 없습니다" in page.inner_text("#skeleton"),
              page.inner_text("#skeleton")[:40])

        # 직접 입력 — 비밀값
        fake_key = "sk-ant-" + "a" * 20          # 검사기 시험용 가짜 값(실제 키 아님)
        page.fill("#brief-text", "# 프로젝트\n## 명령어\n```bash\nnpm test\n```\ntoken: " + fake_key + "\n")
        page.click("#run-btn")
        page.wait_for_timeout(600)
        body_text = page.inner_text("body")
        check("비밀값 — 차단으로 잡힘", "Anthropic" in page.inner_text("#findings"), "")
        check("비밀값 — 값이 화면에 없음", fake_key not in body_text, "")
        check("직접 입력 — 점수 갱신", page.inner_text("#score") not in ("—", "67.5"), page.inner_text("#score"))

        # 내보내기
        page.click("#sample-flawed")
        page.wait_for_function("document.querySelector('#grade').textContent.trim() === 'C'", timeout=20000)
        with page.expect_download() as dl:
            page.click("#export-skeleton")
        d1 = dl.value
        check("골격 .md 내려받기", d1.suggested_filename.endswith(".md"), d1.suggested_filename)
        with page.expect_download() as dl2:
            page.click("#export-merged")
        d2 = dl2.value
        check("원문 + 골격 내려받기", d2.suggested_filename == "brief-with-skeleton.md", d2.suggested_filename)
        with page.expect_download() as dl3:
            page.click("#export-report")
        d3 = dl3.value
        check("진단 .md 내려받기", d3.suggested_filename == "brief-diagnosis.md", d3.suggested_filename)

        page.click("#copy-skeleton")
        page.wait_for_timeout(400)
        check("복사 상태 문구", page.inner_text("#copy-status") != "", page.inner_text("#copy-status"))

        # 비우기
        page.click("#clear-btn")
        page.wait_for_timeout(400)
        check("비우기 — 점수 비움", page.inner_text("#score") == "—", page.inner_text("#score"))
        check("비우기 — 목록 비움", page.locator("#findings li").count() == 0)

        # 표본 복귀
        page.click("#load-sample")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '67.5'", timeout=20000)
        check("표본 다시 열기", page.inner_text("#score") == "67.5")

        if shots:
            page.screenshot(path=str(shots / "e2e-01-result-1920.png"))
        check("넘침 0 (1920)", page.evaluate("document.documentElement.scrollWidth") <= 1920,
              f"{page.evaluate('document.documentElement.scrollWidth')}px")

        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(600)
        check("넘침 0 (390)", page.evaluate("document.documentElement.scrollWidth") <= 390,
              f"{page.evaluate('document.documentElement.scrollWidth')}px")
        if shots:
            page.screenshot(path=str(shots / "e2e-02-result-390.png"), full_page=True)

        # 영문판
        page.set_viewport_size({"width": 1920, "height": 1080})
        page.goto(url + "?lang=en", wait_until="load")
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        check("영문판 lang=en", page.evaluate("document.documentElement.lang") == "en")
        check("영문판 h1 하나", page.locator("h1").count() == 1)
        check("영문판 축 이름", "Verification" in page.inner_text("#axis-bars"), page.inner_text("#axis-bars").replace("\n", " ")[:60])
        en_report = page.inner_text("#report-body")
        check("영문판 보고서에 한글 없음", not HANGUL.search(en_report), en_report[:70].replace("\n", " "))
        check("영문판 점수 계산됨", page.inner_text("#score") not in ("", "—"), page.inner_text("#score"))
        if shots:
            page.screenshot(path=str(shots / "e2e-03-en-1920.png"))

        check("콘솔 오류 0", not errors, "; ".join(errors[:2]))
        browser.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n  {passed}/{len(results)} 통과")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
