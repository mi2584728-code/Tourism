#!/usr/bin/env bash
# release.sh — البناء والنشر في خطوة واحدة. أي خطوة تفشل، النشر ما بيحصلش.
# الاستخدام: bash scripts/release.sh "رسالة الكوميت"
set -euo pipefail

MSG="${1:-تحديث الموقع}"

echo "١) بناء الصفحات"
node scripts/build-places.mjs
node scripts/build-govs.mjs
node scripts/build-brief.mjs
node scripts/build-timeline.mjs
node scripts/build-credits.mjs
node scripts/build-missing-data.mjs
node scripts/build-photos.mjs
node scripts/build-content-log.mjs
node scripts/build-tickets.mjs
node scripts/build-status.mjs
node scripts/build-rejected.mjs
node scripts/build-map.mjs

echo "٢) البناء المضغوط"
node scripts/build-min.mjs

echo "٣) الفحوصات"
node scripts/check-links.mjs
node scripts/check-content.mjs
node scripts/check-contrast.mjs
node scripts/check-coords.mjs
node scripts/check-weight.mjs
node scripts/check-build.mjs
python3 scripts/check-fonts.py

echo "٤) الكوميت"
git add -A
git commit -q -m "$MSG"

echo "٥) النشر"
TOKEN="$(cat /home/sandbox/.vault/github-push-token-mi2584728-code-598800/password)"
git push -q "https://x-access-token:${TOKEN}@github.com/mi2584728-code/Tourism.git" main

echo "✓ اتنشر: $(git log --oneline -1)"
echo "الصفحات بتتحدّث على Pages بعد ٤٠-٩٠ ثانية — اتأكد من اللينك قبل ما تقول خلص."
