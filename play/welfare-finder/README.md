# 내숨은복지찾기 (welfare-finder-kr)

개인·가구가 실제로 신청할 수 있는 복지·생활혜택을 4단계(나이·가구·상황·관심)로 골라
맞춤 추천 + 예상 연간 최대 혜택 + 신청처·준비물·신청 순서까지 보여 주는 토스 미니앱.

- 웹: https://primefinderno1-design.github.io/moaon-apps/play/welfare-finder/
- 데이터: https://primefinderno1-design.github.io/moaon-apps/play/welfare-finder/data/benefits.json
- 토스 번들: `apps-in-toss/welfare-finder/welfare-finder-kr.ait` (AITBUNDL)
- 앱 ID: `welfare-finder-kr` · 표시명: `내숨은복지찾기`

## 복지 데이터 고치는 법 (재심사 없이 즉시 반영)

앱은 실행할 때마다 **원격 `data/benefits.json`을 먼저** 읽습니다(캐시 우회 `?t=`).
그래서 새 제도가 생기거나 금액이 바뀌면 **JSON만 고쳐 push**하면 토스 앱 재제출 없이 반영됩니다.

1. `data/benefits.json` 수정 (`items` 배열에 항목 추가·수정)
2. `python3 build-inline.py` — 오프라인 폴백(앱 안에 박히는 사본)을 같은 내용으로 갱신
3. `work/moaon-apps`에 커밋·push (GitHub Pages 1~2분)

`baseDate`를 바꾸면 앱 상단의 `기준일` 표시가 함께 바뀝니다.

### 항목 스키마

```json
{
  "id": "kpass",                     // 고유 ID
  "name": "모두의카드(K-패스) 교통비 환급",
  "cat": "교통·통신",                 // 교통·통신/주거·에너지/의료·건강/출산·양육/교육·배움/문화·여가/현금·환급/일자리
  "emoji": "🚌",
  "agency": "국토교통부 · 한국교통안전공단",
  "benefit": "월 15회 이상 타면 교통비 20~53% 환급",
  "detail": "대상과 내용 설명(2~3문장)",
  "value": 36,                       // 예상 연간 최대 혜택(만 원). 0이면 '금액 변동'
  "who": {
    "ageMin": 19, "ageMax": 99,      // 나이 범위(없으면 제한 없음)
    "household": ["single"],         // single/couple/kids/teens/singleparent/grandparent
    "situation": ["worker"],         // worker/jobseeker/student/caregiver/retired/lowincome/disabled/patient
    "income": true,                  // 소득·자격 심사가 있으면 true
    "tight": true                    // 수급자·차상위처럼 소득 기준이 좁으면 true(→ '해당되면' 목록)
  },
  "docs": ["신분증"],
  "period": "상시",
  "apply": { "online": "...", "offline": "...", "url": "https://...", "phone": "..." },
  "steps": ["...", "..."],
  "tip": "놓치기 쉬운 점",
  "source": "출처(기준일)"
}
```

## 광고

- 결과를 여는 버튼은 `[AD] 내 맞춤 복지 결과 보기` 하나뿐이고, 우회 버튼은 없습니다.
- 누르면 바로 전면 광고 → 종료 후 결과. 광고 그룹 ID는 `toss-adapter.js`의
  `AD_INTERSTITIAL_ID` 상수에 넣으면 켜집니다(빈 값이면 광고 없이 결과가 열림).
- 하단 배너는 쓰지 않습니다(전면 중심, 콘솔 수익 구조와 동일).

## 빌드

```sh
cd apps-in-toss/welfare-finder
./sync-dist.sh          # work/moaon-apps/play/welfare-finder → dist
npx ait build           # → welfare-finder-kr.ait (AITBUNDL)
```
