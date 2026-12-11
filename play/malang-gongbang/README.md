# 말랑이 공방

바삭한 왁스 껍질을 깨고, 쭈욱 누르고, 토핑을 얹고, 오로라 펄을 섞는 촉감 ASMR. 말랑이 도감 12종.

- 라이브: https://primefinderno1-design.github.io/moaon-apps/play/malang-gongbang/
- 단일 파일(`index.html`) + 토스 어댑터(`toss-adapter.js`)

## 토스 출시 (2026-12-11 등록 완료)

- 콘솔 `서이유통`(70099) 비게임 `엔터테인먼트 > 토이·수집 > 힐링·ASMR 토이`, appName `malang-gongbang-kr`, 버전 `20261211-3`(검토 필요).
- 하단 배너 광고 `ait.v2.live.55e70001404b4fad` (`toss-adapter.js`의 `AD_BANNER_ID`).
- 리워드(보상형) 광고 `ait.v2.live.3908ca94f13e43a7` (`AD_FULLSCREEN_ID`, 2026-12-11 콘솔 발급 · 그룹명 `말랑이공방_말랑이해금`, 보상 "말랑이" 1개).
  - 도감 시트의 `[AD] 광고 보고 바로 해금하기` 카드와 잠긴 말랑이 타일을 누르면 **안내 모달**이 뜨고, 거기서 `[AD]` 버튼을 눌렀을 때만 광고가 나온다(자동 재생 없음).
  - 광고가 떠서 닫히면 `mg_ad_<id>`에 영구 해금을 저장한다. 광고를 못 불러오면 해금하지 않고 안내 토스트만 띄운다.
  - 무료 플레이(누적 만지기 해금·오늘의 스페셜)는 그대로 유지된다.
  - 일반 브라우저(토스 밖)에서는 `canAdUnlock()`이 false라 AD 카드가 보이지 않는다. `?adtest=1`을 붙이면 확인용 스텁으로 UI를 볼 수 있다.
- `#adSlot`은 `body.in-toss`일 때만 보이고, 배너 높이를 `--ad-h`로 실측해 `.app` 높이를 줄인다 → 하단 도구 바를 가리지 않는다. 일반 브라우저에서는 아무 변화 없음.
- `make-adapter.py` : 우리말 나드리 어댑터(토스 SDK 번들)를 말랑이용으로 변환
  - 주의: 변환 후 `toss-adapter.js`의 광고 블록(전면 ID·`showRewardAd`)은 손으로 채웠다. `make-adapter.py`를 다시 돌리면 그 부분이 되돌아가므로, 재생성 뒤에는 이 블록을 다시 넣어야 한다.
- `patch-ad-slot.py` : `index.html`에 광고 슬롯·스타일 1회 삽입
- 번들 빌드: `/workspace/apps-in-toss/malang-gongbang` (SDK 4.0.0-beta.0, `node_modules/.bin/ait build`)

> `toss-adapter.js`(약 458KB)는 일반 브라우저에서도 내려받지만 `__appsInTossConstants`가 없어 즉시 반환한다.
> 웹 로딩을 줄이고 싶으면 `<script src>`를 `window.__appsInTossConstants`일 때만 넣는 로더로 바꾸고 다시 빌드하면 된다.
