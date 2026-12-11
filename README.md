# 모아온 미니앱

앱 설치 없이 토스에서 바로 여는 미니앱을 한곳에 모은 허브 페이지입니다.

- 공개 주소: https://primefinderno1-design.github.io/moaon-apps/
- 파일: `index.html` 한 장 + `icons/` (앱별 webp 아이콘). 외부 폰트·스크립트·트래커 없음.

## 배포 구조

- 이 저장소(`primefinderno1-design/moaon-apps`)의 **`main` 브랜치**를 그대로 올립니다.
  GitHub Pages 설정은 `Deploy from a branch` → `main` / `/ (root)`.
- 경품 데이터(`events.json`·`announcements.json`)는 별도 저장소
  `primefinderno1-design/today-giveaway-data`의 `main`에 있고, 앱은
  `raw.githubusercontent.com/.../main/events.json` 을 읽습니다. 이 저장소와는 무관합니다.
- 예전에 임시로 쓰던 `today-giveaway-data`의 `gh-pages` 브랜치는 2026-12-09에 정리했습니다.
  그 저장소의 Pages는 `main` / root로 돌려 두어 `events.json` 폴백 주소가 살아 있습니다.

## 화면 구성 (2026-12-10 토스 실행 중심 개편)

일반 방문자에게는 **토스로 보내는 것**이 목적이라, 토스에 출시된 앱은
`토스에서 열기` 버튼 하나만 크게 보여 주고 웹 버전 버튼은 숨깁니다.

| 구역 | 내용 |
|---|---|
| `토스에서 바로 실행` | 토스 출시 앱 4종. 카드마다 **`토스에서 열기` 단일 버튼**(공식 공유 링크). |
| `웹 전용 게임` | 토스에 없는 앱(전술 카드 체스)과 심사 중/미출시 앱(술자리게임파티·냉장고 한 칸). **`🌐 웹에서 바로 하기`** 버튼. |
| (테스트 모드 전용) | `말랑이 공방`·`영토 점령 전쟁`·`우리말 나드리`·`하루 5문제 상식 퀴즈`·`아침 기상 인증 일력` — 아직 토스 미등록이라 `?test=1`에서만 카드가 보입니다. |
| `토스에서 더 보기` | 다른 토스 앱(두레 Deal·이번주6·빽투더본) 링크 카드. |
| `함께 보기` | 모아온 생활 서비스 허브·네이버 블로그. |

### 테스트 모드 `?test=1`

<https://primefinderno1-design.github.io/moaon-apps/?test=1> 로 열면 모든 앱 카드에
`웹 테스트` 버튼이 함께 나와 웹 버전을 바로 확인할 수 있습니다. 주소에 `?test=1`이
없으면 `웹 테스트` 버튼은 `display:none`이라 일반 방문자에게는 보이지 않습니다.
(비밀번호 보호는 아니므로, 주소를 아는 사람은 쓸 수 있습니다.)

## 새 미니앱 추가하기

1. 아이콘을 `icons/`에 144×144 webp로 저장합니다.
2. **토스에 출시된 앱**은 `토스에서 바로 실행` 구역에 아래 카드를 추가합니다.
   웹 테스트 버튼(`test-only`)은 테스트 모드에서만 보입니다.

```html
<div class="play">
  <div class="top">
    <img class="ico" src="icons/파일명.webp" width="56" height="56" alt="앱이름 아이콘">
    <div class="body">
      <div class="name">앱이름</div>
      <div class="desc">한 줄 소개</div>
    </div>
  </div>
  <div class="acts">
    <a class="btn primary" href="토스-공식-링크" target="_blank" rel="noopener noreferrer">토스에서 열기</a>
    <a class="btn ghost test-only" href="./play/앱폴더/">웹 테스트</a>
  </div>
</div>
```

3. **토스에 없는 앱·심사 중 앱**은 `웹 전용 게임` 구역에 넣고, 버튼은
   `<a class="btn primary" href="./play/앱폴더/">🌐 웹에서 바로 하기</a>` 하나만 둡니다.
   심사 중이면 이름 옆에 `<span class="badge soft">토스 심사 중</span>`을 붙이고,
   출시되면 그 카드를 `토스에서 바로 실행` 구역으로 옮기며 `토스에서 열기` 버튼을 답니다.

## 배포

```bash
./deploy.sh "허브에 ○○ 앱 추가"
```

`main`으로 푸시하면 Pages가 자동으로 다시 올립니다. 1~2분 뒤
https://primefinderno1-design.github.io/moaon-apps/ 에 반영됩니다.
