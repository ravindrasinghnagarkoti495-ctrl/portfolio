#!/usr/bin/env bash
# Copy the site files into dist/ and deploy them to Cloudflare Workers (worker "ravindra-portfolio").
# Runs in Docker, so Node doesn't need to be installed locally.
# Asks for the API token if it isn't already set.
set -euo pipefail

cd "$(dirname "$0")/.."

if [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
  read -r -s -p "Cloudflare API token: " CLOUDFLARE_API_TOKEN
  echo
  export CLOUDFLARE_API_TOKEN
fi

docker run --rm -it \
  -v "$PWD":/work \
  -w /work \
  -e CLOUDFLARE_API_TOKEN \
  node:22-bookworm-slim \
  sh -c 'rm -rf dist && mkdir dist && cp -R index.html css js IMG_0347.jpg resume.pdf dist/ && npx --yes wrangler@4 deploy'
