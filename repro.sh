#!/bin/sh
# Build the same source twice and compare the prerendered HTML.
set -eu
# A fixed key rules out the per-build random key.
export ASTRO_KEY="${ASTRO_KEY:-$(npx astro create-key 2>/dev/null | sed -n "s/^ASTRO_KEY=//p")}"
rm -rf out-a out-b
npx astro build >/dev/null && cp -R dist/client out-a
npx astro build >/dev/null && cp -R dist/client out-b
if diff -u out-a/index.html out-b/index.html; then
  echo "OK: identical output"
else
  echo "NG: prerendered HTML differs between two builds of the same source"
  exit 1
fi
