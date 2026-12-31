# Deployment Guide - kvenno.app

## Prerequisites

### Local

- Node.js >= 22 (`.nvmrc` names 26, as on the host; see [Server runtime](#server-runtime)
  for the full version map)
- pnpm >= 12 (`packageManager` in `package.json` names the exact version). Node 26
  comes without corepack, so install pnpm by itself: `npm install -g pnpm`
- SSH access to the production server

### Server

- Ubuntu 24.04
- nginx
- Node.js — see [Server runtime](#server-runtime) below
- pandoc (for the text and equations of .docx and .odt)
- libreoffice (for .docx and .odt → PDF conversion; Ubuntu's `libreoffice` package has both)
- systemd (for backend process management)

## Build

```bash
pnpm install    # Install all dependencies
pnpm build      # Build everything
```

`scripts/build-all.mjs` orchestrates:

1. Landing app → `dist/` (root + chemistry hub/year SPA routes)
2. 20 games → `dist/efnafraedi/{1-ar,2-ar,3-ar}/games/*.html`
3. Lab reports ×2 → `dist/efnafraedi/{2-ar,3-ar}/lab-reports/`
4. Íslenskubraut → `dist/islenskubraut/`
5. **Backend** (TypeScript → `server/dist/`)
6. Media assets → `dist/media/`

Two separate outputs: `dist/` is the static site, `server/dist/` is the compiled
backend. Both are gitignored.

> **The backend build is not optional.** The systemd unit runs
> `node dist/index.js`. Deploying without compiling first leaves the service
> crash-looping. `scripts/deploy.sh` runs `pnpm build` itself, and both deploy
> paths refuse to proceed if `dist/index.js` is missing from the bundle.

Skip flags for faster iteration: `--skip-landing`, `--skip-games`,
`--skip-lab-reports`, `--skip-islenskubraut`, `--skip-server`.

## Deploy

### Manual (primary path today)

```bash
./scripts/deploy.sh           # Newest main, install, build, then deploy to production
./scripts/deploy.sh --dry-run # The same, but only show what would be copied
./scripts/deploy.sh --as-is   # Deploy this checkout as it stands, without getting main
```

There is nothing to do first: no `git pull` and no `pnpm install`. The script:

1. Gets the newest `main` from GitHub, and goes on with the copy of itself that
   came with it. It stops, before anything is built or copied, if the checkout is
   on another branch, has changes that are not committed, or holds a commit that is
   not in `main` on GitHub. `--as-is` skips this step and ships what is checked out
2. Runs `pnpm install --frozen-lockfile`, so the versions are the ones CI tested
3. Runs `pnpm build`
4. Builds a standalone backend bundle via `pnpm --filter kvenno-server deploy --prod`
   (compiled `dist/` + resolved production `node_modules`, no workspace context
   needed on the host), and refuses to continue if it has no `dist/index.js`
5. Rsyncs `dist/` → `/var/www/kvenno.app/` (with `--delete`)
6. Rsyncs the bundle → `/opt/kvenno-server/` (with `--delete`, preserving `.env`)
7. Restarts the systemd service
8. Health-checks the backend and fails loudly with recent journal logs if it
   did not come back up

It ends by naming the commit it deployed. `--dry-run` does steps 1 to 4 for real and
changes nothing on the server.

> **Why it gets `main` itself.** Until 2026-12-26 it shipped whatever was checked out.
> That day a deploy from a checkout nobody had pulled put the day before's version up
> again: it built, passed the health check and said it was complete.
> `scripts/__tests__/deploy.test.ts` holds the script to the steps above.

### Automated — removed 2026-09-19

There is no deploy workflow. `.github/workflows/deploy.yml` existed from Feb 2026
until 2026-09-19 and **never deployed anything**: across 100 runs it recorded 0
successes, 35 failures and 64 skips. Every failure died at the same step, because
the four secrets it needed (`SSH_PRIVATE_KEY`, `DEPLOY_HOST`, `DEPLOY_USER`,
`DEPLOY_PATH`) were never created — `ssh-keyscan -H` got an empty host and printed
its usage block. It was deleted rather than fixed, on Siggi's call: `scripts/deploy.sh`
is the real path and always has been, and a permanently red Deploy badge on every
merge to `main` trains everyone to ignore the one signal that would matter if it
ever did work.

**If you reinstate it**, the missing secrets are only the first blocker. Two more
are waiting, both of which the manual script already documents:

1. **Passwordless sudo.** The old workflow ran `sudo systemctl restart` and `sudo chown`
   over a plain non-tty ssh. `scripts/deploy.sh` uses `ssh -t` precisely because sudo
   on the host prompts for a password and fails without a terminal. The deploy user
   needs a NOPASSWD sudoers entry, or the workflow needs another way in.
2. **The ownership models conflict.** The old workflow ended with
   `sudo chown -R www-data:www-data` on the web root. `scripts/deploy.sh` deliberately
   does not, and says why: that hands ownership away from the deploying user and breaks
   the _next_ run's rsync. A working automated deploy would therefore break the manual
   one. Pick one owner model and make both paths agree before turning anything on.

The deleted workflow is recoverable from git history if it is worth starting from.

## Server Configuration

### nginx

Checked in at `server/nginx-site.conf` — copy to
`/etc/nginx/sites-available/kvenno.app` and symlink into `sites-enabled/`.

**`scripts/deploy.sh` does not install it.** The script rsyncs `dist/` and the backend and
restarts the backend; it never touches nginx. So whenever `server/nginx-site.conf` changes, copy it
to the server yourself and run `sudo nginx -t && sudo systemctl reload nginx`. A change that only
lives in the repo — a redirect, a header, a CSP — is not live until you do. Check the live file's
name on the server first: `README.md` and this file have disagreed about it (`kvenno` against
`kvenno.app`), and that is listed in `docs/REVIEW-QUEUE.md` D2.

It serves the static site from `/var/www/kvenno.app`, proxies **`/api/` only**
to the backend on port 8000, redirects legacy year URLs (`/1-ar` →
`/efnafraedi/1-ar`), and applies per-location CSP headers.

> **`/health` is not proxied.** It lives on the backend but is not under
> `/api/`, so a public request for `https://kvenno.app/health` falls through to
> `try_files $uri /index.html` and returns the SPA with HTTP 200 — even when the
> backend is completely down. Never use it as an external health signal.

### Backend (systemd)

The unit file is checked in at `server/kvenno-backend.service` — install it to
`/etc/systemd/system/` rather than hand-writing one. It runs as `www-data` from
`/opt/kvenno-server`, executes `/usr/bin/node dist/index.js`, restarts always,
and applies systemd sandboxing (`ProtectSystem=strict`, `PrivateTmp`, etc.,
with `/tmp` writable for document conversion).

### Server runtime

**Production runs Node 26.15.1**, read on the host on 2026-12-25. It moved there
from Node 22 on 2026-12-23. Node 26 is the Active LTS line, with security
support until April 2029.

Node versions in play:

| Where           | Version | Why                                                 |
| --------------- | ------- | --------------------------------------------------- |
| Production host | 26.15.1 | system-wide `/usr/bin/node`, shared with other apps |
| CI (`ci.yml`)   | 26      | the host's major, so the tests run on what is live  |
| `.nvmrc`        | 26      | local development default                           |
| `engines.node`  | `>=22`  | floor; excludes EOL Node 20                         |

`ExecStart=/usr/bin/node` is **not version-pinned by this repo, and cannot be**:
that is the system-wide Node binary, shared with every other application on the
host. It is independent of `.nvmrc`, of the `engines` floor, and of the Node
version CI builds on, and `scripts/deploy.sh` ships a pre-built bundle rather
than installing against the declared engine, so a mismatch is not caught
automatically. Re-check after any host upgrade:

```bash
ssh siggi@kvenno.app '/usr/bin/node -v'
```

Give the full path. A login shell on the host finds an old copy under `~/.nvm`
first (22.22.2 on 2026-12-25), which `kvenno-backend.service` does not use.

`./scripts/deploy.sh` bundles the backend on whatever Node the operator has
locally, anything from 22 up, so the bundle's Node and the host's can differ.

**That gap is safe for this backend.** Nothing in the bundle is compiled against
a specific Node ABI. It holds one native addon since December 2026:
`@napi-rs/canvas`, an optional dependency of `pdfjs-dist`, which reads the lab
reports. That addon is N-API, so the Node major does not matter, but its binary
is for one operating system. **Build the bundle on Linux x64 with glibc**, as the
host is. The TypeScript target is ES2022, well within Node 22.

**If a dependency with a `node-gyp` build is ever added**, the bundle must be
built on the same Node major the host runs, or installed on the host instead of
rsynced.

#### Upgrading the host runtime

Because `/usr/bin/node` is shared, this is a whole-host decision, not a
kvenno-app one. Other applications on the box (e.g. `namsbokasafn-efni`,
`namsbokasafn-vefur`) run on the same binary and would move with it. Establish
what is actually coupled before changing anything:

```bash
# Is nodejs held or pinned to a major line?
apt-mark showhold | grep -i node
ls /etc/apt/sources.list.d/ | grep -i node
apt-cache policy nodejs

# Which services share the system node?
systemctl list-units --type=service | grep -i namsbokasafn
systemctl cat <service> | grep ExecStart   # /usr/bin/node, or a versioned path?
which -a node && ls -l /usr/bin/node
```

If every unit points at `/usr/bin/node`, all apps upgrade together. If any uses
a versioned path or an nvm shim, that app is independent.

The host is on Node 26, supported until April 2029, so no move is due before
then. Stay on 26.15.1 or later: earlier 26 releases have a critical flaw in
`JSON.parse` (CVE-2026-143945).

### Environment variables (`server/.env`)

Template at `server/.env.example`. Never committed; both deploy paths exclude
`.env` from rsync so the host copy survives deploys.

```bash
CLAUDE_API_KEY=sk-ant-...      # Anthropic API key (ANTHROPIC_API_KEY also accepted)
PORT=8000
NODE_ENV=production
FRONTEND_URL=https://kvenno.app
AZURE_TENANT_ID=...            # same value as VITE_AZURE_TENANT_ID
AZURE_CLIENT_ID=...            # same value as VITE_AZURE_CLIENT_ID
```

`AZURE_TENANT_ID` and `AZURE_CLIENT_ID` are **required since 2026-10-24**. The lab-report
endpoint (`/api/lab-reports/assess`) accepts only a request that
carries the signed-in user's Microsoft ID token, and the server checks it against these
(`server/src/lib/auth.ts`): the signature against the tenant's published keys, `aud` = the client
ID, `iss` and `tid` = the tenant, and `exp`. With either unset the endpoint answers 503, so a
host missing them breaks lab reports rather than leaving the Claude key open. The server fetches
the keys from `login.microsoftonline.com`, so the host needs outbound HTTPS there.
`AUTH_DISABLED=true` skips the check for local work beside `VITE_BYPASS_AUTH`, and is ignored when
`NODE_ENV=production`.

**`LAB_REPORTS_TEACHERS` decides who is a teacher** (since 2026-12-24): the teachers' sign-in
names or the object ids of their accounts, separated by commas or spaces. A teacher's answer from
`/api/lab-reports/assess` holds the suggested levels of the marking sheet and the reference the
criteria are judged by; a student's never does. With the list empty everyone is a student.
`server/.env.example` lists the other optional settings (`LAB_REPORTS_MODEL`,
`LAB_REPORTS_EFFORT`, `LAB_REPORTS_AT_ONCE`). The default model, Claude Opus 5.6, needs 30-day
data retention on the Anthropic account.

`FRONTEND_URL` is load-bearing beyond CORS convenience: in production the server
**rejects any `Origin` that does not match**, with HTTP 500. It also rejects a
**POST with no `Origin`**; a GET or HEAD with none is allowed, because a browser
sends none on a same-origin GET.

## Visitor numbers

```bash
./scripts/traffic.sh            # Fetch the visitor report and open it
./scripts/traffic.sh --install  # Set it up on the server, or update it there (once)
./scripts/traffic.sh --install --recount  # and make the totals again from the logs
```

There is no tracking on the pages: no script, no cookie, nothing sent to another company. The
report is made from the log nginx keeps anyway, by [GoAccess](https://goaccess.io/) on the server.
It shows visitors for each day, which pages, PDFs and recordings they opened, when, with what
browser, and which site sent them (Facebook, Google and so on).

`--install` needs the sudo password once. On the server it installs GoAccess, gives kvenno.app a log
of its own (one `access_log` line in the site's nginx file, which is tested before nginx reloads and
put back if nginx refuses it), reads the visits already in the old log, and starts
`kvenno-traffic.timer`, which updates the report every 15 minutes. `scripts/deploy.sh` does none
of this, so run `--install` again when something in `scripts/traffic/` changes, and add `--recount`
when the change is in what is counted: visits already in the totals stay as they were counted. A
recount reaches only as far back as the logs do, 90 days, and keeps the totals it replaces in
`/var/lib/kvenno-traffic/before-recount/`.

| On the server                                | What it is                                                        |
| -------------------------------------------- | ----------------------------------------------------------------- |
| `/var/log/nginx/kvenno.app.access.log`       | The log. logrotate deletes it after 90 days, as set on the server |
| `/usr/local/lib/kvenno-traffic/`             | The program, `scripts/traffic/kvenno-traffic.py`                  |
| `/var/lib/kvenno-traffic/report.html`        | The report, readable only by the one who installed it             |
| `/var/lib/kvenno-traffic/db/`                | The totals, kept for 500 days                                     |
| `journalctl -u kvenno-traffic` (with `sudo`) | What each run said                                                |

**No visitor's address is in the report or the totals.** Many visitors are students, and
GoAccess 1.8.1 (Ubuntu 24.04's) writes full addresses into its database even with
`--anonymize-ip`. So the program replaces each address before GoAccess sees it, by a stand-in made
with a random number that is new every day and thrown away a few days later.
`scripts/__tests__/traffic.test.ts` holds it to that. Do not put the report on the web.

**What the numbers do not say:**

- **A visitor is one address with one browser on one day.** A class on the school's network with the
  same kind of computer counts as one visitor. Its page views (`Hits`) are all counted.
- **Moving within the front pages or within Íslenskubraut loads nothing**, so only the first page
  opened there is seen. Every game, PDF and recording is a request of its own.
- **Bots that say they are bots are left out**, and so is every address the site does not have. One
  that passes itself off as a browser is counted, except one that can be told: a scraper that is
  always the same iPhone of 2019 (`iPhone OS 13_2_3`), about eight visitors a day and half of all
  visitors in the first report (2026-12-27).

## Verification

After deployment:

- [ ] Landing page: <https://kvenno.app/>
- [ ] Chemistry hub: `/efnafraedi/`
- [ ] Year hubs: `/efnafraedi/{1-ar,2-ar,3-ar,val,f-bekkir}/`
- [ ] Games load: `/efnafraedi/1-ar/games/molmassi.html`
- [ ] Lab reports: `/efnafraedi/{2-ar,3-ar}/lab-reports/` — sign in and analyse one report
      (once the page is unpaused and on the new endpoint). A 503 from `/api/lab-reports/assess`
      means `AZURE_TENANT_ID`/`AZURE_CLIENT_ID` or `ANTHROPIC_API_KEY` are missing from
      `server/.env`
- [ ] Íslenskubraut: `/islenskubraut/`
- [ ] Legacy redirect: `/1-ar/` → `/efnafraedi/1-ar/`
- [ ] Icelandic characters render correctly
- [ ] Mobile responsive layout works

Backend health — must be run **on the host**: nginx proxies `/api/` only, so a
public `/health` request returns the SPA. The `Origin` header is optional for a GET:

```bash
ssh siggi@kvenno.app \
  "curl -s -H 'Origin: https://kvenno.app' http://127.0.0.1:8000/health"
# => {"status":"ok","timestamp":"..."}
```

If that fails:

```bash
ssh siggi@kvenno.app 'sudo journalctl -u kvenno-backend -n 50 --no-pager'
```
