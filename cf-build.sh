#!/usr/bin/env bash
# Cloudflare Pages build for the main website (bibbidibobbidibonni.co.uk).
# Copies the site into dist/ without the admin site's source or Netlify-only files,
# and keeps only the redirect lines Cloudflare Pages understands (the domain-to-domain
# ones are Cloudflare Redirect Rules, and /quote/* and /q/* are functions/).
set -euo pipefail
rm -rf dist && mkdir dist
tar --exclude=./dist --exclude=./admin --exclude=./.git --exclude=./functions --exclude=./cf-lib --exclude=./_routes.json \
    --exclude=./netlify.toml --exclude=./cf-build.sh --exclude=./README.md -cf - . | tar -C dist -xf -
cp _routes.json dist/_routes.json
grep -vE '^\s*(https?://|/admin|/quote/\*|/q/\*)' _redirects > dist/_redirects
echo "Built: $(find dist -type f | wc -l) files"
