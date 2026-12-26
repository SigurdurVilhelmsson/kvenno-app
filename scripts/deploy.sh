#!/bin/bash
#
# Deploy kvenno.app to production server
#
# Usage: ./scripts/deploy.sh [--dry-run] [--as-is]
#
#   --dry-run  build, and show what would be copied; nothing on the server changes
#   --as-is    ship this checkout as it stands, without getting the newest main first
#
# Prerequisites:
#   - SSH access to server (siggi@server)
#   - pnpm
#
# It gets the newest main from GitHub, installs the packages and builds, in that
# order, so what ships is main as it is on GitHub. No pull or pnpm install first.

set -euo pipefail

SERVER="siggi@kvenno.app"
WEB_ROOT="/var/www/kvenno.app"
BACKEND_DIR="/opt/kvenno-server"
BACKEND_PORT="8000"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
DIST_DIR="$ROOT_DIR/dist"
SERVER_DIR="$ROOT_DIR/server"

DRY_RUN=""
AS_IS=""
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN="--dry-run" ;;
    --as-is) AS_IS="yes" ;;
    *)
      # A mistyped --dry-run must not become a real deploy.
      echo "❌ Unknown option: $arg"
      echo "   Usage: ./scripts/deploy.sh [--dry-run] [--as-is]"
      exit 2
      ;;
  esac
done

if [ -n "$DRY_RUN" ]; then
  echo "🔍 DRY RUN MODE - nothing on the server will change"
fi

# Step 0: Get the newest main.
# The script used to ship whatever was checked out. On 2026-12-26 a deploy from
# a checkout nobody had pulled put the previous day's version up again: it
# built, passed the health check and said it was complete.
#
# Everything here refuses rather than repairs. Switching branch, stashing or
# dropping a commit is for the person whose work it is, and --as-is ships the
# checkout as it stands when that is what they want.
if [ -n "$AS_IS" ]; then
  echo "⚠️  --as-is: shipping this checkout as it stands, without getting the newest main."
else
  BRANCH="$(git -C "$ROOT_DIR" symbolic-ref --short -q HEAD || echo "no branch")"
  if [ "$BRANCH" != "main" ]; then
    echo "❌ This checkout is on $BRANCH, not main. Nothing was deployed."
    echo "   Run 'git switch main' first, or use --as-is to ship it as it stands."
    exit 1
  fi

  CHANGED="$(git -C "$ROOT_DIR" status --porcelain --untracked-files=no)"
  if [ -n "$CHANGED" ]; then
    echo "❌ This checkout has changes that are not committed. Nothing was deployed."
    echo "$CHANGED"
    echo "   Commit them, put them aside with 'git stash', or use --as-is to ship them."
    exit 1
  fi

  echo "⬇️  Getting the newest main from GitHub..."
  BEFORE="$(git -C "$ROOT_DIR" rev-parse HEAD)"
  # fetch and merge, not pull: a pull.rebase setting cannot change what this does.
  if ! git -C "$ROOT_DIR" fetch origin main; then
    echo "❌ Could not reach GitHub. Nothing was deployed."
    exit 1
  fi
  NEWEST="$(git -C "$ROOT_DIR" rev-parse FETCH_HEAD)"
  UNPUSHED="$(git -C "$ROOT_DIR" log --oneline "$NEWEST..HEAD")"
  if [ -n "$UNPUSHED" ]; then
    echo "❌ This checkout has commits that are not in main on GitHub. Nothing was deployed."
    echo "$UNPUSHED"
    echo "   Push them through a pull request, or use --as-is to ship them."
    exit 1
  fi
  if ! git -C "$ROOT_DIR" merge --ff-only --no-stat "$NEWEST"; then
    echo "❌ Could not bring this checkout up to main. Nothing was deployed."
    exit 1
  fi

  # What was fetched may have changed this script, so hand over to the copy that
  # is on disk now. It finds nothing new to fetch and goes on from here.
  if [ "$BEFORE" != "$NEWEST" ]; then
    exec "$BASH" "$SCRIPT_DIR/deploy.sh" "$@"
  fi
fi

COMMIT="$(git -C "$ROOT_DIR" log -1 --format='%h %s')"
echo ""
echo "🚀 Deploying kvenno.app at $COMMIT"

# Step 1: Install the packages the lockfile names. --frozen-lockfile, so an
# install never rewrites the lockfile and ships versions CI has not tested.
echo ""
echo "📥 Installing packages (pnpm install)..."
(cd "$ROOT_DIR" && pnpm install --frozen-lockfile)

# Step 2: Build the static site (dist/) and the backend (server/dist/).
# Deploying used to ship whatever an earlier `pnpm build` had left behind. On
# 2026-10-06 a deploy without one shipped the previous backend, and the health
# check below passed against it, so the fix it carried never went live.
echo ""
echo "🔨 Building (pnpm build)..."
(cd "$ROOT_DIR" && pnpm build)

if [ ! -d "$DIST_DIR" ]; then
  echo "❌ pnpm build did not produce dist/ — refusing to deploy."
  exit 1
fi

# Step 3: Build and validate the backend bundle — before anything is shipped.
# Nothing reaches the server until we know both halves are deployable;
# otherwise a bad backend leaves the site on a new frontend against an old API.
#
# Use `pnpm deploy` to produce a standalone, self-contained bundle of the
# server package (with node_modules and a resolved lockfile) — no workspace
# context or `pnpm install` needed on the production host.
#
# The bundle directory lives inside the repo. pnpm 9.15's `deploy` resolved the
# bundle's node_modules/.bin one directory too shallow when the target sat
# outside the workspace: a /tmp target mapped onto root-owned /home and failed
# with `EACCES: mkdir '/home/tmp'` (exit 243), and a target under $HOME silently
# wrote the bins one level up. pnpm 12 (pinned in package.json since 2026-09-29)
# was verified with this in-repo target; there is no reason to move it.
BUNDLE_DIR="$ROOT_DIR/.deploy-bundle"
rm -rf "$BUNDLE_DIR"
trap 'rm -rf "$BUNDLE_DIR"' EXIT

echo ""
echo "📦 Building standalone backend bundle in $BUNDLE_DIR..."
pnpm --filter kvenno-server deploy --prod "$BUNDLE_DIR"

# Guard: the systemd unit runs `node dist/index.js`, and the rsync below uses
# --delete. Shipping a bundle without dist/ would remove the working build on
# the host and leave the service crash-looping, so refuse before touching it.
# `pnpm deploy` copies the package as-is; it does not run the build.
if [ ! -f "$BUNDLE_DIR/dist/index.js" ]; then
  echo "❌ Backend bundle is missing dist/index.js — refusing to deploy."
  echo "   pnpm build did not compile the backend (server/dist/index.js)."
  exit 1
fi

# Step 4: Deploy frontend
#
# $WEB_ROOT must be owned by the deploying user with group www-data, set up
# once with:
#
#   sudo chown -R <deploy-user>:www-data /var/www/kvenno.app
#   sudo find /var/www/kvenno.app -type d -exec chmod 2775 {} +
#
# Group-write alone is NOT enough: rsync -a sets permissions and mtimes on the
# entries it touches, and chmod/utimes require *ownership*, not write access.
# Against a www-data-owned tree this fails with "Operation not permitted" on
# the first existing directory it updates. --chmod below keeps new entries at
# 2775/664; the setgid bit keeps group www-data on everything rsync creates,
# so nginx can always read.
echo ""
echo "📄 Deploying frontend to $WEB_ROOT..."
rsync -avz --delete ${DRY_RUN:+"$DRY_RUN"} \
  --chmod=D2775,F664 \
  --exclude='.git' \
  --exclude='node_modules' \
  "$DIST_DIR/" "$SERVER:$WEB_ROOT/"

# Step 5: Deploy backend
echo ""
echo "⚙️  Deploying backend to $BACKEND_DIR..."
rsync -avz --delete ${DRY_RUN:+"$DRY_RUN"} \
  --exclude='.env' \
  "$BUNDLE_DIR/" "$SERVER:$BACKEND_DIR/"

# Step 6: Restart backend
if [ -z "$DRY_RUN" ]; then
  echo ""
  echo "🔄 Restarting backend..."
  # -t allocates a terminal: sudo on the host requires a password, and without
  # a tty it fails with "a terminal is required to read the password".
  ssh -t "$SERVER" "sudo systemctl restart kvenno-backend"

  # No permission step: rsync --chmod above already sets the modes, and there is
  # deliberately no chown back to www-data:www-data — that would take ownership
  # away from the deploying user and break the next run's rsync.

  # Verify the backend actually came back up. Checked on the host against the
  # backend port (nginx only proxies /api/, so a public /health request returns
  # the SPA with HTTP 200 even when the backend is dead). The Origin header is
  # optional for a GET; production requires one only on other methods.
  echo ""
  echo "🩺 Checking backend health..."
  HEALTH_STATUS="000"
  for _ in $(seq 1 10); do
    HEALTH_STATUS=$(ssh "$SERVER" \
      "curl -s -o /dev/null -w '%{http_code}' -H 'Origin: https://kvenno.app' http://127.0.0.1:$BACKEND_PORT/health" 2>/dev/null || echo "000")
    [ "$HEALTH_STATUS" = "200" ] && break
    sleep 3
  done

  if [ "$HEALTH_STATUS" != "200" ]; then
    echo "❌ Backend health check failed (HTTP $HEALTH_STATUS)"
    echo "   Recent service logs:"
    ssh -t "$SERVER" "sudo journalctl -u kvenno-backend -n 30 --no-pager" || true
    exit 1
  fi
  echo "   ✅ Backend healthy (HTTP 200)"

  echo ""
  echo "✅ Deployment complete: $COMMIT"
  echo "   Frontend: https://kvenno.app/"
  echo "   Backend:  http://127.0.0.1:$BACKEND_PORT/health"
else
  echo ""
  echo "🔍 Dry run complete - no changes made"
fi
