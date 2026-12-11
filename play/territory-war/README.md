# 영토 점령 전쟁 · Territory Wars

State.io 스타일 실시간 영토 점령 전략 게임. 웹 전용(비게임 아님 · 게임).

- 라이브: https://primefinderno1-design.github.io/moaon-apps/play/territory-war/
- 허브에는 `?test=1`에서만 노출 (`https://primefinderno1-design.github.io/moaon-apps/?test=1`)
- 파일: `index.html`(단일 파일 · 지도 데이터·엔진·UI 인라인), `toss-adapter.js`(토스 SDK 번들), `icon.svg`

## 게임 구성

- **6 스테이지**: 1 영남 쟁탈전(5) · 2 중부권 전선(8) · 3 한반도 통일(17 시·도) · 4 동아시아 패권(6) · 5 남미 대륙(10) · 6 유럽 전쟁(14)
- **지도**: 실제 행정경계 — 한국 시·도는 KOSTAT 2013(southkorea/southkorea-maps), 국가는 Natural Earth 50m. 메르카토르 투영 후 스테이지별 정규화 좌표.
  다시 만들려면 `work/territory-war-build/`에서 `python3 build_map.py && python3 build.py`.
- **조작**: 내 영토에서 다른 영토로 드래그(경유한 내 영토는 자동 다중 선택) → 병력 전량 출격. **목표 영토가 아군이어도 그대로 출격해 수비 병력을 보충(지원)** — 적/중립은 공격, 아군은 지원이며 숫자 위에 `+N`이 뜬다. 탭으로 내 땅을 고른 뒤 다른 내 땅을 탭해도 지원. 우측 하단 공수부대 게이지가 차면 탭 → 영토 탭으로 낙하산 병력 20~26 투하.
- **사출 연출(State.io 원작식)**: 1병력 = 1기, **2열 지그재그**(±8.5px)로 겹치지 않게 늘어서고, 25~30기를 약 2.25초에 걸쳐 내보낸다(간격 0.042~0.115초). 유닛이 한 기 떠날 때마다 출발지 병력이 1씩 실시간으로 줄고 생산은 계속된다. 출발·도착 모두 병력 배지 좌표를 쓰고, 비행 속도는 화면 115px/초(1.0~2.3초).
- **거점**: 포탑(육각 아이콘 + 점선 사거리, 지나가는 적 부대 요격) · 생산 2배(왕관 배지).
- **HUD**: 뒤로가기/일시정지, 실시간 세력 비율 게이지, 스테이지, 사운드 토글. 승리 시 별 1~3개(시간 기준)와 컨페티.
- **저장**: localStorage `territorywar.v1` (별·최고 기록·사운드·힌트 여부).

## 토스(.ait) 전환 메모

- `toss-adapter.js`는 토스 웹뷰에서만 동작한다. 세이프 에어리어는 `--safe-top/--safe-bottom` 변수로 전달되고, 뒤로가기는 `window.TerritoryWarBack()`이 처리한다. 햅틱은 `window.TerritoryWarNative.haptic()`.
- 광고 그룹 ID는 비어 있다. 콘솔 발급 후 `toss-adapter.js`의 `AD_BANNER_ID` / `AD_FULLSCREEN_ID`에 넣으면 하단 배너·전면 광고가 붙는다(현재 화면에 `#adSlot` 없음 → 배너는 표시되지 않음).
- GCRB 심의 후 `ait build` 대상. 게임물이므로 등급분류가 필요하다.
