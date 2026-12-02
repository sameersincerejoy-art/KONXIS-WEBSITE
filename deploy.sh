#!/bin/bash
# Sync root files to public/ then deploy to Cloudflare Workers
# Usage: ./deploy.sh
# Requires: CLOUDFLARE_API_TOKEN in environment

set -e

echo "==> Syncing root files to public/ ..."
# PDF downloads are linked from the homepage and case studies; keep them in the
# deployed assets directory or both download links return 404.
cp -R downloads public/
cp -R assets public/

for file in \
  styles.css brand.css editorial.css main.js index.js wrangler.toml \
  robots.txt sitemap.xml \
  index.html 404.html about.html contact.html capabilities.html \
  industries.html case-studies.html insights.html glossary.html faq.html \
  privacy.html terms.html \
  product-development.html design-consultancy.html manufacturing-problem-solving.html \
  critical-parts-development.html mechanical-failure-analysis.html structural-analysis.html \
  fatigue-analysis.html \
  vibration-analysis.html composite-structural-analysis.html fea-model-review.html \
  industrial-equipment-analysis.html automotive-structural-analysis.html \
  aerospace-structural-analysis.html heavy-equipment-analysis.html \
  why-fea-results-can-be-misleading.html what-makes-a-simulation-trustworthy.html \
  when-nonlinear-analysis-is-needed.html
do
  cp "$file" public/
done
echo "    done."

echo "==> Deploying to Cloudflare ..."
npx wrangler@4 deploy
