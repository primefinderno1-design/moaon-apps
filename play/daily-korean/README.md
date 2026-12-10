# 오늘의 우리말 한 문제

매일 한 문제, 30초면 끝나는 우리말 퀴즈. 토스 미니앱(비게임 · 교육/유틸) 출시용 웹앱.

- 라이브: https://primefinderno1-design.github.io/moaon-apps/play/daily-korean/
- 허브에는 `?test=1`에서만 노출 (`https://primefinderno1-design.github.io/moaon-apps/?test=1`)

## 구성

| 파일 | 설명 |
|---|---|
| `index.html` | 화면 구조(오늘 / 연습 / 오답 3탭) |
| `assets/app.css` | Toss 스타일 라이트 UI |
| `assets/app.js` | 데일리 문제·스트릭·정답률·공유·연습·오답 로직 |
| `assets/questions.js` | 문제 78개 (맞춤법 31 · 표준어 12 · 띄어쓰기 10 · 속담 8 · 사자성어 8 · 순우리말 9) |
| `toss-adapter.js` | 토스 네이티브 어댑터(안전영역·햅틱·광고·뒤로가기). 일반 브라우저에서는 no-op |
| `assets/icon.svg` | 앱 아이콘(허브 카드용) |

## 동작

- 한국 시간 0시 기준으로 날짜를 계산하고, 날짜 문자열 해시로 그날의 문제를 고른다. → 같은 날엔 모두 같은 문제, 자정에 새 문제.
- 기록은 `localStorage`의 `daily-korean-v1`에만 저장된다(서버 없음).
  `days[YYYY-MM-DD] = {ok, pick, id}`, `wrong[id] = 날짜`
- 스트릭: 오늘(또는 어제)부터 거꾸로 이어진 참여 일수. 정답률·푼 문제 수는 데일리 응답만 집계.
- 공유 문구: 7일 그리드(🟩 정답 / 🟥 오답 / ⬜ 참여 전) + 연속·정답률 + 링크. `navigator.share`가 있으면 공유, 없으면 복사.

## 확인용 주소

- `?reset=1` 기록 초기화
- `?date=YYYY-MM-DD` 다른 날짜 문제 미리보기
- `?tab=practice` 연습 탭으로 바로 열기

## 토스 출시 때 할 일

1. 앱인토스 콘솔에서 새 미니앱 등록(비게임 · 교육/유틸).
2. `toss-adapter.js` 맨 위 `AD_BANNER_ID`(하단 배너) / `AD_FULLSCREEN_ID`(연습 결과 전면)에 콘솔에서 발급받은 광고 그룹 ID를 넣는다. 비어 있으면 광고 영역을 만들지 않는다.
3. 출시 번들: `index.html` + `assets/` + `toss-adapter.js` (외부 CDN·폰트 의존 없음).
