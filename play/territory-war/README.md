# 영토 점령 전쟁 · Territory Wars

State.io 스타일 실시간 영토 점령 전략 게임. 웹 전용(비게임 아님 · 게임).

- 라이브: https://primefinderno1-design.github.io/moaon-apps/play/territory-war/
- 허브에는 `?test=1`에서만 노출 (`https://primefinderno1-design.github.io/moaon-apps/?test=1`)
- 파일: `index.html`(단일 파일 · 지도 데이터·엔진·UI 인라인), `toss-adapter.js`(토스 SDK 번들), `icon.svg`

## 게임 구성

- **6 스테이지**: 1 영남 쟁탈전(5) · 2 중부권 전선(8) · 3 한반도 통일(17 시·도) · 4 동아시아 패권(6) · 5 남미 대륙(10) · 6 유럽 전쟁(14)
- **지도**: 실제 행정경계 — 한국 시·도는 KOSTAT 2013(southkorea/southkorea-maps), 국가는 Natural Earth 50m. 메르카토르 투영 후 스테이지별 정규화 좌표.
  다시 만들려면 `work/territory-war-build/`에서 `python3 build_map.py && python3 build.py`.
- **조작**: 내 영토에서 다른 영토로 드래그(경유한 내 영토는 자동 다중 선택) → 병력 60% 출격. 우측 하단 공수부대 게이지가 차면 탭 → 영토 탭으로 낙하산 병력 20~26 투하.
- **거점**: 포탑(육각 아이콘 + 점선 사거리, 지나가는 적 부대 요격) · 생산 2배(왕관 배지).
- **HUD**: 뒤로가기/일시정지, 실시간 세력 비율 게이지, 스테이지, 사운드 토글. 승리 시 별 1~3개(시간 기준)와 컨페티.
- **저장**: localStorage `territorywar.v1` (별·최고 기록·사운드·힌트 여부).

## 토스(.ait) 전환 메모

- `toss-adapter.js`는 토스 웹뷰에서만 동작한다. 세이프 에어리어는 `--safe-top/--safe-bottom` 변수로 전달되고, 뒤로가기는 `window.TerritoryWarBack()`이 처리한다. 햅틱은 `window.TerritoryWarNative.haptic()`.
- 광고 그룹 ID는 비어 있다. 콘솔 발급 후 `toss-adapter.js`의 `AD_BANNER_ID` / `AD_FULLSCREEN_ID`에 넣으면 하단 배너·전면 광고가 붙는다(현재 화면에 `#adSlot` 없음 → 배너는 표시되지 않음).
- GCRB 심의 후 `ait build` 대상. 게임물이므로 등급분류가 필요하다.
