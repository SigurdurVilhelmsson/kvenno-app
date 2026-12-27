#!/bin/bash
#
# Who visits kvenno.app: fetch the visitor report and open it
#
# Usage: ./scripts/traffic.sh [--install [--recount]]
#
#   --install  set the report up on the server, or update it there; asks for the
#              sudo password once
#   --recount  and make the totals again from the logs, after a change in what is counted
#
# The report is a file on the server that only you can read. Nothing of it is on the
# web. See "Visitor numbers" in docs/DEPLOYMENT.md.

set -euo pipefail

SERVER="siggi@kvenno.app"
REPORT="/var/lib/kvenno-traffic/report.html"
LOCAL="$HOME/kvenno-traffic.html"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

case "$*" in
  "") ;;
  --install | "--install --recount")
    COPY="$(ssh "$SERVER" 'mktemp -d')"
    tar -C "$SCRIPT_DIR/traffic" -c . | ssh "$SERVER" "tar -C '$COPY' -x"
    # -t: sudo on the server asks for a password, and needs a terminal for that.
    ssh -t "$SERVER" "sudo bash '$COPY/install.sh' ${2:-}; done=\$?; rm -rf '$COPY'; exit \$done"
    ;;
  *)
    echo "❌ Unknown option: $*"
    echo "   Usage: ./scripts/traffic.sh [--install [--recount]]"
    exit 2
    ;;
esac

if ! ssh "$SERVER" "cat '$REPORT'" >"$LOCAL.new"; then
  rm -f "$LOCAL.new"
  echo "❌ There is no report on the server. Set it up with ./scripts/traffic.sh --install"
  exit 1
fi
mv "$LOCAL.new" "$LOCAL"
echo "📊 $LOCAL"

if command -v wslpath >/dev/null && command -v explorer.exe >/dev/null; then
  # explorer.exe answers 1 even when it opened the file.
  explorer.exe "$(wslpath -w "$LOCAL")" || true
elif command -v open >/dev/null; then
  open "$LOCAL"
elif command -v xdg-open >/dev/null; then
  xdg-open "$LOCAL"
fi
