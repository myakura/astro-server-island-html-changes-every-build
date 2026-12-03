#!/bin/sh
# Build the same source twice with one fixed ASTRO_KEY and compare the prerendered HTML.
set -eu

# Fix the key so that a per-build random key cannot explain a difference.
if [ -z "${ASTRO_KEY:-}" ]; then
  ASTRO_KEY=$(npx astro create-key 2>/dev/null | sed -n "s/^ASTRO_KEY=//p")
fi
if [ -z "${ASTRO_KEY}" ]; then
  echo "Could not create ASTRO_KEY" >&2
  exit 2
fi
export ASTRO_KEY
echo "ASTRO_KEY used for both builds: ${ASTRO_KEY}"

rm -rf out-a out-b
npx astro build >/dev/null && cp -R dist/client out-a
npx astro build >/dev/null && cp -R dist/client out-b

if diff -u out-a/index.html out-b/index.html; then
  echo "OK: identical output"
  exit 0
fi
node inspect.mjs out-a/index.html out-b/index.html
echo
echo "NG: prerendered HTML differs between two builds of the same source and the same ASTRO_KEY"
exit 1
