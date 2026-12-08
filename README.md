# 모아온 미니앱

앱 설치 없이 토스에서 바로 여는 미니앱을 한곳에 모은 허브 페이지입니다.

- 공개 주소: https://primefinderno1-design.github.io/today-giveaway-data/
- 파일: `index.html` 한 장 + `icons/` (webp 4장). 외부 폰트·스크립트·트래커 없음.

## 지금 올라간 곳

`primefinderno1-design/moaon-apps` 저장소를 만들 수 있는 권한이 없어, 같은 계정의 공개
저장소 `today-giveaway-data`의 **`gh-pages` 브랜치**로 배포했습니다. `main`(경품 데이터
`events.json`·`announcements.json`)은 건드리지 않습니다.

`moaon-apps` 저장소가 생기면 아래처럼 옮기면 됩니다.

```bash
git remote set-url origin https://github.com/primefinderno1-design/moaon-apps.git
git push -u origin main
git push origin main:gh-pages      # gh-pages 브랜치를 푸시하면 Pages가 자동으로 켜집니다
```

그 뒤 `today-giveaway-data`의 `gh-pages` 브랜치는 지우면 됩니다.

## 새 미니앱 추가하기

1. 아이콘을 `icons/`에 144×144 webp로 저장합니다.
2. 출시된 앱이면 `.stack` 안에 아래 카드를 추가합니다.

```html
<a class="card" href="토스-공식-링크" target="_blank" rel="noopener noreferrer">
  <img class="ico" src="icons/파일명.webp" width="56" height="56" alt="앱이름 아이콘">
  <div class="body">
    <div class="name">앱이름</div>
    <div class="desc">한 줄 소개</div>
  </div>
  <span class="chev" aria-hidden="true">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>
  </span>
</a>
```

3. 심사 중인 앱은 `class="card soon"` + `<span class="badge">토스 심사 중</span>`로 넣고
   `href` 없이 `<div>`로 둡니다. 출시되면 `<a href>`로 바꾸고 배지를 뺍니다.

## 배포

```bash
./deploy.sh "허브에 ○○ 앱 추가"
```

지금은 `gh-pages` 브랜치로만 밀립니다(같은 저장소의 `main`은 경품 데이터용이라 그대로 둡니다).
`moaon-apps` 저장소로 옮긴 뒤에는 `PUSH_MAIN=1 ./deploy.sh "..."`로 `main`도 함께 밀면 됩니다.
1~2분 뒤 주소에 반영됩니다.
