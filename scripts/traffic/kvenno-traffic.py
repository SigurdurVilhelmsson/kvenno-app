#!/usr/bin/env python3
"""The visitor report for kvenno.app: nginx's own log, through GoAccess.

    kvenno-traffic.py [--log PATTERN] [--shared] [--state DIR]

Installed by install.sh and run by kvenno-traffic.timer every 15 minutes. Each run reads what is
new in the log, adds it to the totals kept in DIR/db and writes DIR/report.html. The totals
outlive the log, which nginx's logrotate deletes after 14 days.

Two things happen to a line before GoAccess sees it:

- It is dropped unless it is a page, a PDF or a recording of this site. The site answers any
  address with its front page and a 200, so the log also holds the scripts and pictures each page
  loads and every scanner that asks for /wp-login.php.
- The visitor's address is replaced. Many visitors are students, and GoAccess 1.8.1 writes full
  addresses into its database even with --anonymize-ip. The stand-in is made from the address and
  a random number that is new every day and thrown away with the log. So a visitor is counted
  once a day, and nobody can be followed from one day to the next or be found afterwards.
"""

import argparse
import datetime
import glob
import gzip
import hashlib
import hmac
import json
import os
import re
import secrets
import subprocess
import sys

LOG = "/var/log/nginx/kvenno.app.access.log*"
STATE = "/var/lib/kvenno-traffic"

# Longer than logrotate keeps the log (14 days), so a day's lines always meet the same number.
SALT_DAYS = 20
# How long the totals are kept: a school year and a little more, so two autumns can be compared.
KEEP_DAYS = 500

LINE = re.compile(
    r'^(?P<ip>\S+) \S+ .+? \[(?P<time>[^\]]+)\] "GET (?P<path>\S+) [^"]*" '
    r'(?P<status>\d{3}) (?P<bytes>\d+) "(?P<referer>[^"]*)" "(?P<agent>[^"]*)"'
)
SECTION = re.compile(r"^/(efnafraedi|islenskubraut)(/|$)")
OWN = re.compile(r"^https?://(www\.)?kvenno\.app(/|$)")
# Programs that say what they are. GoAccess knows many of these but not the newer ones.
PROGRAM = re.compile(
    r"bot|crawl|spider|slurp|preview|scan|monitor|externalhit|meta-external|headless|lighthouse"
    r"|curl|wget|python|java/|go-http|okhttp|axios|node|libwww|httpx",
    re.IGNORECASE,
)

GOACCESS = [
    "goaccess",
    "-",
    "--no-global-config",
    "--no-progress",
    "--log-format=COMBINED",
    "--ignore-crawlers",
    "--unknowns-as-crawlers",
    "--persist",
    "--restore",
    f"--keep-last={KEEP_DAYS}",
    f"--max-items={KEEP_DAYS}",
    "--html-report-title=kvenno.app",
    '--html-prefs={"theme":"bright","perPage":20}',
    # Two columns that say the same on every line and push the page's name off the card.
    "--http-method=no",
    "--http-protocol=no",
    # Without a list of its own GoAccess calls PDFs and recordings pages.
    "--static-file=.pdf",
    "--static-file=.mp3",
    # HOSTS would list the stand-ins; the others are empty or say nothing here.
    *(
        f"--ignore-panel={panel}"
        for panel in (
            "HOSTS NOT_FOUND STATUS_CODES VIRTUAL_HOSTS REMOTE_USER CACHE_STATUS KEYPHRASES "
            "MIME_TYPE TLS_TYPE GEO_LOCATION REFERRERS"
        ).split()
    ),
]


def when(text):
    return datetime.datetime.strptime(text, "%d/%b/%Y:%H:%M:%S %z")


def page(path):
    """The page a request is for, one spelling for each, or None if it is not one."""
    path = path.split("?")[0]
    if path != "/" and not SECTION.match(path):
        return None
    name = path.rsplit("/", 1)[-1]
    if "." in name and not name.endswith((".html", ".pdf", ".mp3")):
        return None
    path = re.sub(r"(/index\.html|/+)$", "", path) or "/"
    # The page of a year has two addresses.
    return re.sub(r"^(/efnafraedi/[123]-ar)/games$", r"\1", path)


def referer(path, sent):
    """Where the visitor came from. A link from one page of the site to another does not say."""
    # Facebook marks its links with fbclid, and its app often says nothing else.
    if "fbclid=" in path and "facebook" not in sent:
        return "https://www.facebook.com/"
    return "-" if OWN.match(sent) else sent


def count(line, salts, now):
    """The line GoAccess is given for this line of the log, or None if it is not counted."""
    match = LINE.match(line)
    if not match or match["status"] not in ("200", "206", "304"):
        return None
    if match["agent"] in ("", "-") or PROGRAM.search(match["agent"]):
        return None
    where = page(match["path"])
    if where is None:
        return None
    # A piped log is resumed by its time, so a second that is not over yet waits for the next run.
    moment = when(match["time"])
    if moment > now - datetime.timedelta(seconds=2):
        return None
    salt = salts.setdefault(moment.date().isoformat(), secrets.token_hex(16))
    digest = hmac.new(bytes.fromhex(salt), match["ip"].encode(), hashlib.sha256).hexdigest()
    visitor = "fd00:" + ":".join(digest[i : i + 4] for i in range(0, 28, 4))
    return (
        f'{visitor} - - [{match["time"]}] "GET {where} HTTP/1.1" {match["status"]} '
        f'{match["bytes"]} "{referer(match["path"], match["referer"])}" "{match["agent"]}"\n'
    )


def read(pattern):
    """Every line of the log and the older files logrotate keeps beside it, oldest first."""
    for name in sorted(glob.glob(pattern), key=os.path.getmtime):
        opener = gzip.open if name.endswith(".gz") else open
        with opener(name, "rt", encoding="utf-8", errors="replace") as file:
            yield from file


def ours(lines):
    """The lines of this site in a log it shares with others, which does not name the site.

    The sections are this site's alone, but every site has a front page. This site's was opened
    by a browser that also asked for something from a page here.
    """
    lines = list(lines)
    here = set()
    for line in lines:
        match = LINE.match(line)
        if match and OWN.match(match["referer"]):
            here.add((match["ip"], match["agent"]))
    for line in lines:
        match = LINE.match(line)
        if match and (page(match["path"]) != "/" or (match["ip"], match["agent"]) in here):
            yield line


def main():
    parser = argparse.ArgumentParser(description="Update the visitor report for kvenno.app.")
    parser.add_argument("--log", default=LOG, help=f"the log files (default {LOG})")
    parser.add_argument("--state", default=STATE, help=f"totals and report (default {STATE})")
    parser.add_argument("--shared", action="store_true", help="the log holds other sites too")
    options = parser.parse_args()

    os.umask(0o077)
    database = os.path.join(options.state, "db")
    os.makedirs(database, exist_ok=True)
    now = datetime.datetime.now(datetime.timezone.utc)

    salt_file = os.path.join(options.state, "salts.json")
    salts = {}
    if os.path.exists(salt_file):
        with open(salt_file) as file:
            salts = json.load(file)
    oldest = (now - datetime.timedelta(days=SALT_DAYS)).date().isoformat()
    salts = {day: salt for day, salt in salts.items() if day >= oldest}

    log = ours(read(options.log)) if options.shared else read(options.log)
    lines = [counted for line in log if (counted := count(line, salts, now))]
    with open(salt_file + ".new", "w") as file:
        json.dump(salts, file)
    os.replace(salt_file + ".new", salt_file)
    if not lines:
        print("No visits in the log yet, so there is nothing to report.")
        return 0

    report = os.path.join(options.state, "report.html")
    fresh = os.path.join(options.state, "new.html")
    run = subprocess.run(
        [*GOACCESS, f"--db-path={database}", f"--output={fresh}"],
        input="".join(lines),
        text=True,
        capture_output=True,
    )
    if run.returncode != 0 or not os.path.exists(fresh):
        print(run.stdout + run.stderr, file=sys.stderr)
        return 1
    os.replace(fresh, report)
    print(f"Report written to {report}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
