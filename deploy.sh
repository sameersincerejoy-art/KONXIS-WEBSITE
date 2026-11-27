#!/bin/bash
# Sync root files to public/ then deploy to Cloudflare Workers
# Usage: ./deploy.sh
# Requires: CLOUDFLARE_API_TOKEN in environment

set -e

echo "==> Syncing root files to public/ ..."
cp styles.css public/
cp brand.css public/
cp editorial.css public/
cp index.html public/
cp about.html public/
cp contact.html public/
cp capabilities.html public/
cp industries.html public/
cp case-studies.html public/
cp insights.html public/
cp fea-model-review.html public/
cp mechanical-failure-analysis.html public/
cp privacy.html public/
cp terms.html public/
cp 404.html public/
cp sitemap.xml public/
cp main.js public/
cp index.js public/
cp wrangler.toml public/
echo "    done."

echo "==> Deploying to Cloudflare ..."
npx wrangler@4 deploy
