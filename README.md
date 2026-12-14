# 모아온 미니앱

앱 설치 없이 토스에서 바로 여는 미니앱을 한곳에 모은 허브 페이지입니다.

- 주소: https://primefinderno1-design.github.io/moaon-apps/ (**비밀번호 잠금 · 정훈 님 전용**, 2026-12-14부터)
- 파일: `index.html` 한 장 + `icons/` (앱별 webp 아이콘). 외부 폰트·스크립트·트래커 없음.

## 잠금 구조 (2026-12-14)

허브는 **정훈 님만 보는 페이지**입니다. 외부에 주소를 알리지 않으며, 주소를 알아도 비밀번호 없이는 열리지 않습니다.

- 앱 목록·링크는 `index.html` 안에 **AES-GCM 암호문(base64)** 으로만 들어 있습니다. 페이지 소스를 열어도 앱 이름·주소는 나오지 않습니다.
- 비밀번호는 PBKDF2-SHA256 310,000회로 열쇠를 유도합니다. 맞히면 내용이 복호화되어 그려지고, 같은 기기에서는 localStorage(`moaon-hub-key-v1`)에 열쇠가 저장돼 다음부터는 바로 열립니다. 우측 하단 `🔒 잠금` 버튼을 누르면 저장이 지워집니다.
- 틀리면 "비공개 관리 페이지입니다"만 뜨고 앱 카드는 하나도 그려지지 않습니다.
- **`index.html` 을 직접 고치지 마세요.** 평문을 넣는 순간 잠금이 풀립니다. 평문 원본은 저장소 밖 `work/moaon-hub-src/source.html` 에 있고, `HUB_PIN=<비밀번호> python3 work/moaon-hub-src/build.py --deploy` 로 다시 굽습니다.

## 배포 구조

- 이 저장소(`primefinderno1-design/moaon-apps`)의 **`main` 브랜치**를 그대로 올립니다.
  GitHub Pages 설정은 `Deploy from a branch` → `main` / `/ (root)`.
- 경품 데이터(`events.json`·`announcements.json`)는 별도 저장소
  `primefinderno1-design/today-giveaway-data`의 `main`에 있고, 앱은
  `raw.githubusercontent.com/.../main/events.json` 을 읽습니다. 이 저장소와는 무관합니다.
- 예전에 임시로 쓰던 `today-giveaway-data`의 `gh-pages` 브랜치는 2026-12-09에 정리했습니다.
  그 저장소의 Pages는 `main` / root로 돌려 두어 `events.json` 폴백 주소가 살아 있습니다.

## 화면 구성 (2026-12-11 컴팩트 그리드 개편)
정훈 님 요청(`"전체다올려주고 일렬로 길게 있으니까 스크롤압박이 심하다"`)에 따라
1열 세로 나열을 그리드로 바꿨습니다. 토스 출시 앱과 웹 전용 게임을 **한 그리드**에 두고
위쪽 탭으로 종류를 골라 봅니다.

| 요소 | 내용 |
|---|---|
| 그리드 | 모바일 2열 · 560px 이상 3열 · 900px 이상 4열. 카드 = 아이콘 38~42px + 이름(2줄) + 소개(1~2줄) |
| 상단 고정 탭 | `전체 19` · `생활·혜택 5` · `퀴즈·운세 6` · `힐링·놀이 8` (스크롤해도 상단에 붙음, JS로 표시 전환) |
| 카드 모서리 표시 | `NEW`(2026-12-11 출시 7종) · `19`(만 19세 이상) · `웹`(웹 전용 게임) |
| 웹 바로가기 버튼 | 웹 버전이 있는 13종은 카드 아래 `웹` 버튼이 **기본으로** 보입니다 (2026-12-13 개편) |
| 함께 보기 | 생활 서비스 허브·네이버 블로그 (그리드 아래 2~4칸) |

토스에 출시된 앱은 카드 전체가 **토스 공식 링크**로 열리고, 웹 전용 게임 3종
(`영토 점령 전쟁`·`전술 카드 체스`·`냉장고 한 칸`)은 `./play/<앱>/`로 엽니다.

### 2026-12-13 전수 점검

토스 콘솔 `나의 앱 21`(운영 종료·미출시 5종 제외 = 출시 16종)과 허브 카드를 전수 대조해
`내숨은복지찾기`(`https://minion.toss.im/HXvzkrnx` · `play/welfare-finder/`)가 빠져 있던 것을
카드로 더했습니다. 출시 16종 + 웹 게임 3종 = 전체 19장, PC 900px 이상에서 4×4로 빈칸 없이 정렬됩니다.
출시 앱이 16종이라 그리드 열 수는 JS `data-fill`이 16 → 4열로 자동 선택합니다.

### 웹 바로가기 버튼 (2026-12-13 기본 노출)

정훈 님 요청(`"모아온 앱에 웹도 추가해서 이거 나만보는데 토스로만 볼려니 힘들다"`)에 따라,
웹 버전이 있는 13종 카드에는 카드 아래 `웹` 버튼이 주소와 상관없이 **항상** 보입니다.
누르면 `./play/<앱>/`가 새 화면이 아닌 같은 창에서 열립니다(카드 본문은 토스 링크).
예전 `?test=1` 테스트 모드(스크립트·`.testbar`·`display:none`)는 걷어냈습니다.
`두레 Deal`·`이번주6`·`빽투더본`은 `play/`에 웹 버전이 없어 토스 링크만 있습니다.

## 새 미니앱 추가하기

1. 아이콘을 `icons/`에 두거나 앱 폴더(`play/<앱>/assets/`)의 아이콘을 그대로 씁니다.
2. `.grid` 안에 카드 한 칸을 추가합니다. `data-cat`은 `life`·`quiz`·`play` 중 하나입니다.

```html
<div class="app" data-cat="life">
  <a class="main" href="토스-공식-링크" target="_blank" rel="noopener noreferrer">
    <img class="ico" src="icons/파일명.webp" width="38" height="38" alt="앱이름 아이콘">
    <span class="txt">
      <span class="name">앱이름</span>
      <span class="desc">한 줄 소개</span>
    </span>
  </a>
  <span class="chip">NEW</span>          <!-- 새로 출시했을 때만 -->
  <a class="web" href="./play/앱폴더/">웹</a>  <!-- 웹 버전이 있을 때만 -->
</div>
```

- 토스에 없는 앱·게임은 `data-cat`을 정하고 `href`를 `./play/앱폴더/`로, 칩은
  `<span class="chip web">웹</span>`을 씁니다.
- 카드에 칩이 붙으면 `.app`에 `has-chip` 클래스를 주어 이름 영역이 칩을 피하게 합니다.
- 카드를 추가·삭제하면 위 탭의 개수(`<span class="n">18</span>`)도 함께 고칩니다.

## 배포

```bash
./deploy.sh "허브에 ○○ 앱 추가"
```

`main`으로 푸시하면 Pages가 자동으로 다시 올립니다. 1~2분 뒤
https://primefinderno1-design.github.io/moaon-apps/ 에 반영됩니다.
