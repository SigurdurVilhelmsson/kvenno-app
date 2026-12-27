#!/usr/bin/env python3
"""The visitor report for kvenno.app: nginx's own log, through GoAccess.

    kvenno-traffic.py [--log PATTERN] [--shared PATTERN] [--state DIR]

Installed by install.sh and run by kvenno-traffic.timer every 15 minutes. Each run reads what is
new in the log, adds it to the totals kept in DIR/db and writes DIR/report.html. The totals
outlive the log, which logrotate deletes after 90 days on the server.

Two things happen to a line before GoAccess sees it:

- It is dropped unless it is a page, a PDF or a recording of this site. The site answers any
  address with its front page and a 200, so the log also holds the scripts and pictures each page
  loads and every scanner that asks for /wp-login.php.
- The visitor's address is replaced. Many visitors are students, and GoAccess 1.8.1 writes full
  addresses into its database even with --anonymize-ip. The stand-in is made from the address and
  a random number that is new every day and soon thrown away. So a visitor is counted once a
  day, and nobody can be followed from one day to the next or be found in the totals afterwards.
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

# A day's number is needed while lines of that day are still being read, and a little longer in
# case the timer has been stopped.
SALT_DAYS = 3
# How long the totals are kept: a school year and a little more, so two autumns can be compared.
KEEP_DAYS = 500

LINE = re.compile(
    r'^(?P<ip>\S+) \S+ .+? \[(?P<time>[^\]]+)\] "GET (?P<path>\S+) [^"]*" '
    r'(?P<status>\d{3}) (?P<bytes>\d+) "(?P<referer>[^"]*)" "(?P<agent>[^"]*)"'
)
SECTION = re.compile(r"^/(efnafraedi|islenskubraut)(/|$)")
OWN = re.compile(r"^https?://(www\.)?kvenno\.app(/|$)")
# Programs that say what they are. GoAccess knows many of these but not the newer ones. The last one
# does not say: a scraper that opens front pages from a new address each time, always as the same
# iPhone of 2019. It was half of all visitors when the report was set up.
PROGRAM = re.compile(
    r"bot|crawl|spider|slurp|preview|scan|monitor|externalhit|meta-external|headless|lighthouse"
    r"|curl|wget|python|java/|go-http|okhttp|axios|node|libwww|httpx"
    r"|iPhone OS 13_2_3 ",
    re.IGNORECASE,
)
# No page of the site is ever shown over plain http, so no browser can come from one. A program that
# follows the redirect to https says it does.
REDIRECTED = re.compile(r"^http://(www\.)?kvenno\.app(/|$)")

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
    if REDIRECTED.match(match["referer"]):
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


def read(pattern, since, shared):
    """The lines of the log and of the older files logrotate keeps beside it, oldest first.

    A file last written before `since` has nothing new. GoAccess itself passes over the lines it
    has counted in the others.
    """
    files = [(os.path.getmtime(name), name) for name in glob.glob(pattern)]
    for _, name in sorted(file for file in files if file[0] >= since):
        opener = gzip.open if name.endswith(".gz") else open
        with opener(name, "rt", encoding="utf-8", errors="replace") as file:
            yield from ours(file) if shared else file


def ours(lines):
    """The lines of this site in a log it shares with others, which does not name the site.

    The sections are this site's alone, but every site has a front page. This site's was opened
    by a browser that also asked for something from a page here.
    """
    lines = list(lines)
    here = set()
    for line in lines:
        match = LINE.match(line)
        if match and OWN.match(match["referer"]) and not REDIRECTED.match(match["referer"]):
            here.add((match["ip"], match["agent"]))
    for line in lines:
        match = LINE.match(line)
        if match and (page(match["path"]) != "/" or (match["ip"], match["agent"]) in here):
            yield line


def main():
    parser = argparse.ArgumentParser(description="Update the visitor report for kvenno.app.")
    parser.add_argument("--log", default=LOG, help=f"the log files (default {LOG})")
    parser.add_argument("--state", default=STATE, help=f"totals and report (default {STATE})")
    parser.add_argument("--shared", help="older log files that hold other sites too, read first")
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
    report = os.path.join(options.state, "report.html")
    since = os.path.getmtime(report) - 3600 if os.path.exists(report) else 0

    log = [*read(options.shared, since, True)] if options.shared else []
    log += read(options.log, since, False)
    lines = [counted for line in log if (counted := count(line, salts, now))]
    oldest = (now - datetime.timedelta(days=SALT_DAYS)).date().isoformat()
    salts = {day: salt for day, salt in salts.items() if day >= oldest}
    with open(salt_file + ".new", "w") as file:
        json.dump(salts, file)
    os.replace(salt_file + ".new", salt_file)
    if not lines:
        print("No visits in the log since the last report.")
        return 0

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
