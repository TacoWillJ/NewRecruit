#!/usr/bin/env bash
# Publish a GitHub release of TacoWillJ/NewRecruit (New Recruit reads the latest release, not main).
# Usage: bash tools/publish-release.sh <release.json>
#   release.json: {"tag_name":"v3.X.Y","target_commitish":"main","name":"v3.X.Y - 11th Edition [NFLB]","body":"...","make_latest":"true"}
#   Keep it plain ASCII (an em dash once made the API silently create nothing).
# Prints the HTTP status (201 = created) and the release URL.
set -euo pipefail
[ -f "${1:-}" ] || { echo "usage: bash tools/publish-release.sh <release.json>" >&2; exit 2; }
TOKEN=$(printf "protocol=https\nhost=github.com\n\n" | git credential fill | sed -n 's/^password=//p')
OUT=$(mktemp)
CODE=$(curl -s -o "$OUT" -w "%{http_code}" -X POST \
  -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" \
  https://api.github.com/repos/TacoWillJ/NewRecruit/releases --data-binary @"$1")
echo "HTTP $CODE"
grep -m1 '"html_url"' "$OUT" || cat "$OUT"
rm -f "$OUT"
[ "$CODE" = 201 ]
