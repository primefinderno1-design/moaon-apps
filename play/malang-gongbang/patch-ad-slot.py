#!/usr/bin/env python3
"""말랑이 공방 페이지에 토스 인앱 광고 자리(#adSlot)를 넣는다 (한 번만 실행).

· body.in-toss 일 때만 앱 높이를 --ad-h 만큼 줄여 하단 도구 바가 배너에 가리지 않게 한다.
· 일반 브라우저에서는 아무 변화 없음(슬롯 숨김).
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent
PAGE = ROOT / 'index.html'
html = PAGE.read_text(encoding='utf-8')

if 'id="adSlot"' in html:
    print('already patched')
    sys.exit(0)

css_anchor = "  :root{"
css = (
    "  /* ── 토스 인앱 광고 자리 (일반 브라우저에서는 숨김) ── */\n"
    "  #adSlot{position:fixed;left:0;right:0;bottom:0;z-index:40;display:none;"
    "justify-content:center;align-items:center;padding:2px 8px 4px;background:#F7EDDA}\n"
    "  #adSlot.on{display:flex}\n"
    "  body.in-toss{--safeT:var(--dk-safe-top,env(safe-area-inset-top,0px))}\n"
    "  body.in-toss .app{height:calc(100dvh - var(--ad-h))}\n"
    "  body.in-toss .splash{height:calc(100dvh - var(--ad-h))}\n\n"
)
assert html.count(css_anchor) == 1
html = html.replace(css_anchor, css + css_anchor, 1)

# 본문: .app 닫힌 뒤에 광고 슬롯 + 어댑터 스크립트
html_anchor = "</div>\n\n<script>\n"
assert html.count(html_anchor) == 1, html.count(html_anchor)
html = html.replace(
    html_anchor,
    '</div>\n\n<div id="adSlot"></div>\n\n'
    '<script src="toss-adapter.js"></script>\n<script>\n',
    1,
)

PAGE.write_text(html, encoding='utf-8')
print('patched', PAGE, PAGE.stat().st_size, 'bytes')
