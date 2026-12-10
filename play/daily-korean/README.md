# 우리말 나드리

하루 세 걸음, 1분이면 끝나는 우리말 산책. 토스 미니앱(비게임 · 교육/유틸) 출시용 웹앱.

- 라이브: https://primefinderno1-design.github.io/moaon-apps/play/daily-korean/
- 허브에는 `?test=1`에서만 노출 (`https://primefinderno1-design.github.io/moaon-apps/?test=1`)

## 무엇이 바뀌었나 (2026-12-11 히어로 애니메이션 · Animated WebP)

- 정적인 WebP를 CSS로 흔들던 종이인형식 배너를 걷어내고, 한옥 서재에 선 먹돌 훈장이 눈을 깜빡이고 미소 짓고 붓을 흔들며 고개를 끄덕이는 **AI 애니메이션 루프**를 넣었다.
- `<video autoplay loop muted playsinline>`는 안드로이드 인앱 웹뷰·모바일 브라우저·절전 모드·`prefers-reduced-motion`에서 자동재생이 막혀 정지 화면만 보이는 일이 있었다. 자동재생 정책을 타지 않는 **`<img>` + Animated WebP**(`hero-loop.webp`, 720×405·55프레임·12fps·4.6초·무한 루프·약 1.4MB)로 바꿔 열자마자 어디서든 움직인다.
- 영상 재생/일시정지 JS와 포스터를 걷어내 코드와 배터리 부담을 줄였다.
- 캐릭터를 누르면 말풍선·효과음·반짝임·파문은 그대로 동작한다.

## 무엇이 바뀌었나 (2026-12-10 전면 리뉴얼)

- 「오늘의 우리말 한 문제」 → **「우리말 나드리」**. 흰 폼 UI를 버리고 한지·쪽빛·청자·금박 팔레트와 전통 문양으로 다시 지었다.
- 하루 1문제 → **하루 세 걸음**: 1걸음 가벼운 맞춤법(2지선다) → 2걸음 헷갈리는 말(4지선다) → 3걸음 속담·우리말(4지선다).
- 정답마다 **붉은 낙관 도장**·꽃가루·화면 번짐·경쾌한 효과음(가야금/북/종, ON·OFF). 먹돌 훈장 마스코트가 정답·오답에 반응한다.
- 누적 점수로 **한글 등급**: 서당 입학 → 붓잡이 → 훈민 선비 → 집현전 학사 → 세종 장원.
- 3걸음이 끝나면 **장원급제 증서** 결과 카드 + 공유.
- 보기 순서는 날짜 시드로 섞여 매일 달라진다(정답 위치 고정 없음).

## 구성

| 파일 | 설명 |
|---|---|
| `index.html` | 화면 구조 (오늘 / 플레이 / 결과 / 등급 / 배움) |
| `assets/app.css` | 한지·금박 UI, 3D 버튼, 도장·꽃가루·진행 바 모션 |
| `assets/app.js` | 데일리 3문제, 점수·등급, 효과음(WebAudio), 공유, 오답 노트 |
| `assets/questions.js` | 문제 120개 (2지선다 78 + 4지선다 42) |
| `assets/hero-loop.webp` | 상단 히어로 루프 이미지 (Animated WebP, AI 애니메이션 720×405·55프레임·12fps·4.6초·무한 루프·약 1.4MB) |
| `assets/hero-study.webp` | 히어로 원화(한옥 서재) · 애니메이션 제작용 원본 |
| `assets/mascot-scholar.webp` · `mascot-cheer.webp` | 먹돌 훈장 마스코트 (기본·환호), 투명 배경 |
| `assets/award-scroll.webp` | 장원급제 족자 엠블럼 |
| `assets/serif-bold.woff2` · `serif-reg.woff2` | 제목용 명조(Gowun Batang, OFL) 서브셋 |
| `assets/icon.svg` | 앱 아이콘 |
| `toss-adapter.js` | 토스 네이티브 어댑터(안전영역·햅틱·광고·뒤로가기). 일반 브라우저에서는 no-op |

## 동작

- 한국 시간 0시 기준. 날짜 문자열 해시로 그날의 세 문제를 고르고, 같은 날엔 모두 같은 문제.
- 점수: 정답 10점 + 연속 보너스 5점씩, 하루 마치면 +5점. 연습은 정답당 6점.
- 등급: 0 / 50 / 160 / 360 / 720점.
- 기록은 `localStorage`의 `woorimal-nadri-v1`에만 저장된다(서버 없음).
  `days[YYYY-MM-DD] = {ids, picks, ok, score}`, `wrong[id] = 날짜`, `pts`, `sound`

## 확인용 주소

- `?reset=1` 기록 초기화
- `?date=YYYY-MM-DD` 다른 날짜의 세 걸음 미리보기
- `?tab=rank` · `?tab=learn` · `?tab=practice` 바로 열기

## 토스 출시 때 할 일

1. 앱인토스 콘솔에서 미니앱 등록(비게임 · 교육/유틸). 앱 이름 `우리말 나드리`.
2. `toss-adapter.js` 맨 위 `AD_BANNER_ID`(하단 배너) / `AD_FULLSCREEN_ID`(결과 전면)에 콘솔에서 발급받은 광고 그룹 ID를 넣는다. 비어 있으면 광고 영역을 만들지 않는다.
3. 출시 번들: `index.html` + `assets/` + `toss-adapter.js` (외부 CDN·폰트 의존 없음).
