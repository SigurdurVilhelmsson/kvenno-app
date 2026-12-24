# Deployment Guide - kvenno.app

## Prerequisites

### Local

- Node.js >= 22 (`.nvmrc` pins 24; see [Server runtime](#server-runtime) for the
  full version map)
- pnpm >= 9
- SSH access to the production server

### Server

- Ubuntu 24.04
- nginx
- Node.js — see [Server runtime](#server-runtime) below
- pandoc (for .docx equation extraction)
- libreoffice (for .docx → PDF conversion)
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
./scripts/deploy.sh           # Build (pnpm build), then deploy to production
./scripts/deploy.sh --dry-run # Build, then preview without changes
```

The script:

1. Rsyncs `dist/` → `/var/www/kvenno.app/` (with `--delete`)
2. Builds a standalone backend bundle via `pnpm --filter kvenno-server deploy --prod`
   (compiled `dist/` + resolved production `node_modules`, no workspace context
   needed on the host)
3. Refuses to continue if that bundle has no `dist/index.js`
4. Rsyncs the bundle → `/opt/kvenno-server/` (with `--delete`, preserving `.env`)
5. Restarts the systemd service
6. Sets permissions (`www-data:www-data`, 755)
7. Health-checks the backend and fails loudly with recent journal logs if it
   did not come back up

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

**Production runs Node 22.22.2** (Maintenance LTS, security-supported until
April 2027) — as of 2026-08-15.

Node versions in play, and why they differ:

| Where           | Version | Why                                                 |
| --------------- | ------- | --------------------------------------------------- |
| Production host | 22.22.2 | system-wide `/usr/bin/node`, shared with other apps |
| CI (`ci.yml`)   | 24      | Active LTS, forward coverage on tests and builds    |
| `.nvmrc`        | 24      | local development default                           |
| `engines.node`  | `>=22`  | floor; excludes EOL Node 20, admits the host        |

`ExecStart=/usr/bin/node` is **not version-pinned by this repo, and cannot be**:
that is the system-wide Node binary, shared with every other application on the
host. It is independent of `.nvmrc`, of the `engines` floor, and of the Node
version CI builds on, and `scripts/deploy.sh` ships a pre-built bundle rather
than installing against the declared engine, so a mismatch is not caught
automatically. Re-check after any host upgrade:

```bash
ssh siggi@kvenno.app 'node -v'
```

The automated deploy builds the backend bundle on the host's Node major, so its
artifact matches the runtime by construction. A **manual** `./scripts/deploy.sh`
run does not — it bundles on whatever Node the operator has locally, which may
be 24 via `.nvmrc`.

**That gap is safe for this backend**, verified: the deployable bundle contains
no native addons (`*.node`) and no packages with install/build lifecycle
scripts, so nothing is compiled against a specific Node ABI. The TypeScript
target is ES2022, well within Node 22. The bundle has been run end-to-end on
Node 22.22.2 and serves `/health` correctly.

That guarantee holds only while the backend stays pure JS. **If a native
dependency is ever added** (anything shipping `.node` binaries or a `node-gyp`
build), the bundle must be built on the same Node major the host runs — deploy
via the workflow rather than the script, or install on the host instead of
rsyncing.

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

Node 24 is Active LTS (EOL April 2028) and Node 26 enters LTS in October 2026
(EOL April 2029) — either is a reasonable next target once the coupling above is
understood. There is no urgency: Node 22 is supported until April 2027.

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
endpoints (`/api/lab-reports/assess`, `/api/process-document`) accept only a request that
carries the signed-in user's Microsoft ID token, and the server checks it against these
(`server/src/lib/auth.ts`): the signature against the tenant's published keys, `aud` = the client
ID, `iss` and `tid` = the tenant, and `exp`. With either unset those endpoints answer 503, so a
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
