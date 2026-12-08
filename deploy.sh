#!/usr/bin/env bash
# 모아온 미니앱 허브 배포 스크립트.
# 현재는 today-giveaway-data 저장소의 gh-pages 브랜치로 배포합니다(main은 경품 데이터용이라 건드리지 않음).
# moaon-apps 저장소로 옮긴 뒤에는 PUSH_MAIN=1 로 실행하면 main도 함께 밀립니다.
set -euo pipefail
cd "$(dirname "$0")"
MSG="${1:-허브 업데이트 $(date +%Y-%m-%d\ %H:%M)}"
git add -A
git commit -m "$MSG" || echo "변경 없음"
if [ "${PUSH_MAIN:-0}" = "1" ]; then git push origin main; fi
git push origin main:gh-pages
echo "푸시 완료 — 1~2분 뒤 허브 주소에 반영됩니다."
