#!/usr/bin/env python3
"""우리말 나드리 어댑터(토스 SDK 번들)를 말랑이 공방용으로 바꿔 toss-adapter.js 생성.

- 배너 광고 그룹 ID만 사용(전면 광고 없음 → 예고 없는 광고 없음)
- 토스 안에서 열리면 body.in-toss 를 붙이고, 배너 높이를 --ad-h 로 실측해
  앱(.app) 높이를 그만큼 줄인다 → 하단 도구 바를 배너가 가리지 않는다.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT.parent / 'daily-korean' / 'toss-adapter.js'
OUT = ROOT / 'toss-adapter.js'

src = SRC.read_text(encoding='utf-8')

# 1) 머리말
src = src.replace(
    '// ── 오늘의 우리말 한 문제 · 토스 네이티브 어댑터 ─────────────────',
    '// ── 말랑이 공방 · 토스 네이티브 어댑터 ───────────────────────────',
)

# 2) 광고 ID (배너만, 콘솔 발급값으로 채운다)
src = src.replace(
    "  var AD_BANNER_ID = '';        // 하단 배너 광고 그룹 ID",
    "  var AD_BANNER_ID = '__AD_BANNER_ID__';        // 하단 배너 광고 그룹 ID",
)

# 3) 토스 안 표시 + 배너 높이 실측
src = src.replace(
    "  var api = {\n    inToss: true,",
    "  try { document.body.classList.add('in-toss'); } catch (e) {}\n\n"
    "  /* 배너 높이를 재서 --ad-h 로 넘긴다 (앱 높이를 그만큼 줄임) */\n"
    "  function measureAd() {\n"
    "    try {\n"
    "      var el = document.getElementById('adSlot');\n"
    "      var h = el && el.classList.contains('on') ? Math.round(el.getBoundingClientRect().height) : 0;\n"
    "      document.documentElement.style.setProperty('--ad-h', h + 'px');\n"
    "    } catch (e) {}\n"
    "  }\n"
    "  window.addEventListener('resize', measureAd);\n"
    "  window.addEventListener('orientationchange', function () { setTimeout(measureAd, 120); });\n\n"
    "  var api = {\n    inToss: true,",
)

src = src.replace(
    "    function on() { if (slot) slot.classList.add('on'); }\n"
    "    function off() { if (slot) slot.classList.remove('on'); }",
    "    function on() { if (slot) slot.classList.add('on'); measureAd(); setTimeout(measureAd, 60); }\n"
    "    function off() { if (slot) slot.classList.remove('on'); measureAd(); }",
)

# 4) 전역 이름
src = src.replace('window.DailyKorean = api;', 'window.MalangGongbang = api;')

OUT.write_text(src, encoding='utf-8')
print('wrote', OUT, OUT.stat().st_size, 'bytes')
print('banner id placeholder:', '__AD_BANNER_ID__' in src)
