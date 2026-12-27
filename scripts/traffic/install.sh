#!/bin/bash
#
# Set up the visitor report on the server. Run it from your own computer with
#
#   ./scripts/traffic.sh --install
#
# which copies this folder over and runs this file with sudo. Running it again is safe: it
# updates the program and the timer and leaves the totals alone.
#
#   --recount  make the totals again from the logs, after a change in what is counted. They then
#              reach only as far back as the logs do, 90 days.

set -euo pipefail

SITE="${SITE:-/etc/nginx/sites-available/kvenno.app}"
LOG="/var/log/nginx/kvenno.app.access.log"
PROGRAM="/usr/local/lib/kvenno-traffic"
STATE="/var/lib/kvenno-traffic"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OWNER="${SUDO_USER:-}"

case "${1:-}" in
  "" | --recount) ;;
  *)
    echo "❌ Unknown option: $1"
    exit 2
    ;;
esac
if [ "$(id -u)" != 0 ] || [ -z "$OWNER" ] || [ "$OWNER" = root ]; then
  echo "❌ Run this with sudo, from the account that is to read the report."
  exit 1
fi
if [ ! -f "$SITE" ]; then
  echo "❌ $SITE is not there. Name the site's nginx file with SITE=…"
  exit 1
fi

echo "📥 Installing GoAccess..."
if ! command -v goaccess >/dev/null; then
  apt-get update -q
  apt-get install -y -q goaccess
fi

install -d -m 755 "$PROGRAM"
install -m 755 "$HERE/kvenno-traffic.py" "$PROGRAM/"
install -d -o "$OWNER" -g "$(id -gn "$OWNER")" -m 700 "$STATE"

# Where this site's visits have been logged until now, for the first report.
BEFORE="$(sed -nE 's/^[[:space:]]*access_log[[:space:]]+(\/[^[:space:];]+).*/\1/p' "$SITE" |
  grep -vxF "$LOG" | head -1 || true)"
BEFORE="${BEFORE:-/var/log/nginx/access.log}"

# A log of the site's own. nginx's ordinary log does not say which site a line is for.
# The name ends in .log, so nginx's own logrotate rule covers it.
if ! grep -qF "$LOG" "$SITE"; then
  echo "📝 Giving kvenno.app a log of its own in $SITE..."
  # Made here, since nginx would make it readable by everyone.
  [ -e "$LOG" ] || install -o www-data -g adm -m 640 /dev/null "$LOG"
  # Not beside the site's file: nginx reads whatever is linked from sites-enabled.
  BACKUP="$STATE/nginx-site.before"
  cp -p "$SITE" "$BACKUP"
  sed -i "0,/^[[:space:]]*root \/var\/www\/kvenno\.app;/s||&\n    access_log $LOG;|" "$SITE"
  if ! grep -qF "$LOG" "$SITE" || ! nginx -t; then
    cp -p "$BACKUP" "$SITE"
    echo "❌ nginx did not take the change, so its file is as it was. Nothing is running yet."
    exit 1
  fi
  systemctl reload nginx
fi

if [ "${1:-}" = --recount ] && [ -e "$STATE/report.html" ]; then
  # Not while the timer is adding to them.
  systemctl stop kvenno-traffic.timer kvenno-traffic.service
  rm -rf "$STATE/before-recount"
  install -d -o "$OWNER" -g "$(id -gn "$OWNER")" -m 700 "$STATE/before-recount"
  mv "$STATE/db" "$STATE/report.html" "$STATE/salts.json" "$STATE/before-recount/"
fi

if [ ! -e "$STATE/report.html" ]; then
  echo "📊 Reading the visits already in the logs..."
  runuser -u "$OWNER" -G adm -- /usr/bin/python3 "$PROGRAM/kvenno-traffic.py" \
    --log "$LOG*" --shared "$BEFORE*" --state "$STATE"
fi

echo "⏱  Starting the timer..."
sed "s/@USER@/$OWNER/" "$HERE/kvenno-traffic.service" >/etc/systemd/system/kvenno-traffic.service
install -m 644 "$HERE/kvenno-traffic.timer" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now kvenno-traffic.timer
systemctl start kvenno-traffic.service

echo "✅ Done. The report is updated every 15 minutes."
