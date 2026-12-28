#!/usr/bin/env bash
# Which games a pull request touches, for the CI jobs that open every recorded screen of a game.
# Writes to $GITHUB_OUTPUT: `args`, one `--game <year>/<game>` for each, empty for all 34, which
# is what a change to shared code, the recorded paths or the build asks for; or `skip=true` when
# no game is touched.
#
# Usage: BASE_SHA=<commit> scripts/touched-games.sh
set -euo pipefail

changed=$(git diff --name-only "$BASE_SHA"...HEAD)
if grep -qE '^(packages/shared/|e2e/|scripts/|apps/games/shared-vite-config\.ts|package\.json|pnpm-lock\.yaml)' <<<"$changed"; then
  echo "args=" >>"$GITHUB_OUTPUT"
  exit 0
fi
games=$(sed -nE 's#^apps/games/([0-9]-ar/[^/]+)/.*#\1#p' <<<"$changed" | sort -u)
if [ -z "$games" ]; then
  echo "skip=true" >>"$GITHUB_OUTPUT"
  echo "No game changed, so there is nothing to open." >>"$GITHUB_STEP_SUMMARY"
else
  echo "args=$(sed 's/^/--game /' <<<"$games" | tr '\n' ' ')" >>"$GITHUB_OUTPUT"
fi
