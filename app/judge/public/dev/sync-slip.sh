#!/bin/bash
# Copies the slip source, its signature drawer and the official badge into app/judge/public, so the deployed page
# serves them from its own origin. Run after any change to design/pitches/src/deposit-slip-hero.html or sig-path.js.
# Check mode (-c) exits 1 if a copy has drifted from its source.
set -euo pipefail
repo=$(cd "$(dirname "$0")/../../../.." && pwd)
pub=$repo/app/judge/public
pairs=(
  "design/pitches/src/deposit-slip-hero.html:slip/deposit-slip-hero.html"
  "design/pitches/src/sig-path.js:slip/sig-path.js"
  "design/brand/badge/svg/Badge_Light_Square_Logomark.svg:brand/badge/svg/Badge_Light_Square_Logomark.svg"
  "app/web/public/clock.js:clock.js"
)
drift=0
for pair in "${pairs[@]}"; do
  src=$repo/${pair%%:*}; dst=$pub/${pair#*:}
  if [ "${1:-}" = "-c" ]; then cmp -s "$src" "$dst" || { echo "drifted: ${pair#*:}"; drift=1; }
  else mkdir -p "$(dirname "$dst")"; cp "$src" "$dst"; echo "copied ${pair#*:}"; fi
done
exit $drift
