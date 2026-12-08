#!/usr/bin/env bash
# 모아온 미니앱 허브 배포 스크립트.
# moaon-apps 저장소의 main 브랜치로 배포합니다(GitHub Pages: Deploy from a branch → main / (root)).
set -euo pipefail
cd "$(dirname "$0")"
MSG="${1:-허브 업데이트 $(date '+%Y-%m-%d %H:%M')}"
git add -A
git commit -m "$MSG" || echo "변경 없음"
git push origin main
echo "푸시 완료 — 1~2분 뒤 https://primefinderno1-design.github.io/moaon-apps/ 에 반영됩니다."
