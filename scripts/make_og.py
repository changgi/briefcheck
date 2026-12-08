#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""공유 카드(og.png 1200×630)와 아이콘을 만든다.

화면과 같은 팔레트(교정지·먹·숲색)를 쓰고, 외부 이미지 없이 Pillow 로만 그린다.
실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
ASSETS.mkdir(exist_ok=True)

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (244, 242, 234)
CARD = (255, 253, 247)
INK = (22, 27, 31)
INK2 = (44, 54, 68)
MUT = (70, 80, 94)
FAINT = (99, 92, 77)
RULE = (214, 208, 191)
GREEN = (30, 61, 52)
OK = (29, 97, 70)
SIGNAL = (168, 52, 31)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size): return _font(FONT_SANS, size)
def sans_b(size): return _font(FONT_SANS_B, size)
def serif_b(size): return _font(FONT_SERIF_B, size)
def mono(size): return _font(FONT_MONO, size)


def og_card() -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 40):
        d.line([x, 0, x, H], fill=(238, 235, 225), width=1)
    for y in range(0, H, 40):
        d.line([0, y, W, y], fill=(238, 235, 225), width=1)
    d.rectangle([0, 0, W, 10], fill=GREEN)

    d.rounded_rectangle([64, 54, 118, 108], radius=12, fill=GREEN)
    d.text((74, 70), "BC", font=mono(24), fill=(243, 247, 243))
    d.text((132, 62), "Briefcheck", font=sans_b(30), fill=INK)
    d.text((132, 96), "지시문 검사", font=sans(20), fill=MUT)

    d.text((64, 168), "지시문이", font=serif_b(58), fill=INK)
    d.text((64, 236), "실행되는지", font=serif_b(56), fill=GREEN)
    d.line([64, 314, 210, 314], fill=SIGNAL, width=5)
    d.text((64, 334), "여섯 축 · 차단 항목 · 빠진 섹션의 골격", font=sans(22), fill=INK2)
    d.text((64, 372), "문서를 고쳐 쓰지 않고, 붙여넣은 글은 브라우저를 떠나지 않습니다", font=sans(19), fill=MUT)

    x, y, w, h = 660, 140, 476, 400
    d.rounded_rectangle([x, y, x + w, y + h], radius=16, fill=CARD, outline=RULE, width=2)
    d.line([x, y + 46, x + w, y + 46], fill=RULE, width=1)
    d.text((x + 20, y + 12), "CLAUDE.md · 표본", font=sans_b(18), fill=INK)
    d.text((x + w - 150, y + 15), "36줄 · 440토큰", font=sans(13), fill=FAINT)

    d.rounded_rectangle([x + 20, y + 64, x + 84, y + 128], radius=12, fill=(253, 246, 227), outline=(210, 186, 120), width=2)
    d.text((x + 38, y + 78), "C", font=serif_b(36), fill=(122, 92, 10))
    d.text((x + 100, y + 70), "67.5", font=serif_b(46), fill=INK)
    d.text((x + 200, y + 88), "/ 100", font=mono(16), fill=FAINT)
    d.text((x + 100, y + 130), "적용 전 수정 필요 — 차단 3건", font=sans_b(16), fill=SIGNAL)

    axes = [("목적", 1), ("구조", 1), ("실행", 1), ("검증", 0), ("경계", 1), ("함정", 1)]
    ay = y + 172
    for i, (name, on) in enumerate(axes):
        cx = x + 24 + (i % 3) * 146
        cy = ay + (i // 3) * 30
        d.ellipse([cx, cy + 3, cx + 10, cy + 13], fill=OK if on else SIGNAL)
        d.text((cx + 18, cy - 1), name, font=sans(16), fill=INK2 if on else SIGNAL)

    rows = [("미확정 표식", "2"), ("상충하는 지시", "1"), ("모호한 표현", "5")]
    ry = y + 250
    d.line([x + 20, ry - 10, x + w - 20, ry - 10], fill=RULE, width=1)
    for name, val in rows:
        d.text((x + 22, ry), name, font=sans(17), fill=INK2)
        d.text((x + w - 46, ry), val, font=mono(18), fill=INK2)
        ry += 34

    d.line([x, y + h - 46, x + w, y + h - 46], fill=RULE, width=1)
    d.text((x + 22, y + h - 34), "축 5 / 6", font=sans_b(15), fill=INK2)
    d.text((x + 160, y + h - 34), "차단 3", font=sans_b(15), fill=SIGNAL)
    d.text((x + 270, y + h - 34), "전송 0", font=sans_b(15), fill=INK2)

    img.save(ROOT / "og.png", optimize=True)
    print("og.png", img.size)


def icon(size: int) -> Image.Image:
    im = Image.new("RGB", (size, size), GREEN)
    d = ImageDraw.Draw(im)
    pad = size * 0.24
    for k in range(3):
        yy = pad + k * size * 0.19
        w = size * (0.44 - 0.06 * k)
        d.rounded_rectangle([pad, yy, pad + w, yy + size * 0.075], radius=size * 0.037, fill=(206, 216, 206))
    # 체크
    d.line([(size * 0.56, size * 0.62), (size * 0.66, size * 0.72), (size * 0.82, size * 0.5)], fill=(240, 200, 120), width=max(3, int(size * 0.08)), joint="curve")
    return im


def icons() -> None:
    im = icon(180)
    im.save(ASSETS / "apple-touch-icon.png", optimize=True)
    im.resize((32, 32), Image.LANCZOS).save(ASSETS / "favicon-32.png", optimize=True)
    im.resize((192, 192), Image.LANCZOS).save(ASSETS / "icon-192.png", optimize=True)
    print("icons ok")


def favicon_svg() -> None:
    (ASSETS / "favicon.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Briefcheck">'
        '<rect width="64" height="64" rx="13" fill="#1e3d34"/>'
        '<rect x="15" y="17" width="28" height="5" rx="2.5" fill="#ced8ce"/>'
        '<rect x="15" y="29" width="22" height="5" rx="2.5" fill="#ced8ce"/>'
        '<rect x="15" y="41" width="15" height="5" rx="2.5" fill="#ced8ce"/>'
        '<path d="M35 44l6 6 10-13" fill="none" stroke="#f0c878" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
        "</svg>\n",
        encoding="utf-8",
    )
    print("favicon.svg ok")


if __name__ == "__main__":
    og_card()
    icons()
    favicon_svg()
