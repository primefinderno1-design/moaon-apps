#!/usr/bin/env bash
# 모아온 미니앱 허브 배포: main 푸시 후 같은 내용을 gh-pages로 밀어 GitHub Pages를 갱신합니다.
set -euo pipefail
cd "$(dirname "$0")"
MSG="${1:-허브 업데이트 $(date +%Y-%m-%d\ %H:%M)}"
git add -A
git commit -m "$MSG" || echo "변경 없음"
git push origin main
git push origin main:gh-pages
echo "푸시 완료 — 1~2분 뒤 https://primefinderno1-design.github.io/today-giveaway-data/ 에 반영됩니다."
