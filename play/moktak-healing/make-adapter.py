#!/usr/bin/env python3
"""목탁·염주 108배 힐링 — 토스 네이티브 어댑터 생성.

`daily-quiz/toss-adapter.js`(토스 SDK 4.0.0-beta.0 번들 포함)를 바탕으로
목탁 앱용 어댑터를 만든다.

- 하단 배너 없음 → **전면 광고(새 글귀) + 리워드 광고(마음 처방전·스킨 해금)**
- 목탁 앱의 `window.MoktakHealing.showRewardAd(cb)` 브리지와 정확히 맞춘다.
  콜백은 `{ isRewarded: true|false }` 를 받는다(앱 코드가 res.isRewarded 를 읽음).
- 일반 브라우저에서는 `window.__appsInTossConstants` 가 없어 아무 일도 하지 않는다.
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT.parent / 'daily-quiz' / 'toss-adapter.js'
OUT = ROOT / 'toss-adapter.js'

REWARD_ID = 'ait.v2.live.bf90d2f8569549b8'   # 콘솔(서이유통 70099) 발급: 목탁염주_마음처방전(리워드)
FULLSCREEN_ID = 'ait.v2.live.8b41aab2b16e4aae'   # 콘솔(서이유통 70099) 발급: 목탁_전면(전면형, 2026-12-12)

src = SRC.read_text(encoding='utf-8')

# 1) 머리말
src = src.replace(
    '// ── 하루 5문제 상식 퀴즈 · 토스 네이티브 어댑터 ───────────────────\n'
    '// 토스 호스트 안에서만 동작한다. 일반 브라우저·미리보기에서는 아무 일도 하지 않는다.\n'
    '// 광고 그룹 ID는 앱인토스 콘솔(서이유통) > 광고에서 발급한 뒤 아래에 채우면 켜진다.',
    '// ── 목탁·염주 108배 힐링 · 토스 네이티브 어댑터 ──────────────────\n'
    '// 토스 호스트 안에서만 동작한다. 일반 브라우저·미리보기에서는 아무 일도 하지 않는다.\n'
    '// 하단 배너 없음 · 전면 광고(새 글귀) + 리워드 광고(마음 처방전·목탁 스킨 해금).',
)

# 2) 광고 ID — 전면 + 리워드
src = src.replace(
    "  var AD_FULLSCREEN_ID = 'ait.v2.live.36919448c1764ff4';   // 하루5문제_결과전면 — 결과 직전 전면 광고\n"
    "  var AD_REWARD_ID     = 'ait.v2.live.2da24a2d3c984785';   // 하루5문제_힌트부활 — 힌트·연습 부활 보상형",
    f"  var AD_FULLSCREEN_ID = '{FULLSCREEN_ID}';   // 목탁_전면 (2026-12-12 콘솔 발급 · 구글 반영 중)\n"
    f"  var AD_REWARD_ID     = '{REWARD_ID}';   // 목탁염주_마음처방전 (리워드)",
)

# 3) 앱이 읽는 adBlocked 플래그
src = src.replace(
    '    resultAdReady: function () { return false; },\n    showRewardAd: null,',
    '    resultAdReady: function () { return false; },\n    adBlocked: false,\n    showRewardAd: null,',
)

# 4) 보상 콜백 — 앱은 res.isRewarded 를 읽는다
src = src.replace(
    "      if (!loaded || !AD_REWARD_ID || !GM || !live(GM.showAppsInTossAdMob)) { done(false); preload(); return; }",
    "      if (!loaded || !AD_REWARD_ID || !GM || !live(GM.showAppsInTossAdMob)) { done({ isRewarded: false }); preload(); return; }",
)
src = src.replace(
    '        called = true; loaded = false;\n        done(!!ok);\n        setTimeout(preload, 600);',
    '        called = true; loaded = false;\n        done({ isRewarded: !!ok });\n        setTimeout(preload, 600);',
)

# 5) 전역 이름
src = src.replace('window.DailyQuiz = api;', 'window.MoktakHealing = api;')

assert 'window.MoktakHealing = api;' in src
assert REWARD_ID in src
assert FULLSCREEN_ID in src
assert 'isRewarded: !!ok' in src
assert 'window.DailyQuiz' not in src

OUT.write_text(src, encoding='utf-8')
print('wrote', OUT, OUT.stat().st_size, 'bytes')
