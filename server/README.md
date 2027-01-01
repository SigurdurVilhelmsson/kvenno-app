# kvenno.app Backend Server

Express.js backend for kvenno.app. It reads lab reports against each lab's criteria with Claude (`POST /api/lab-reports/assess`), its one endpoint beside the health check. Part of the [kvenno-app monorepo](../README.md).

## Quick Start

### 1. Install Dependencies

```bash
cd server
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
nano .env
```

Set your `ANTHROPIC_API_KEY` and other variables.

### 3. Test Locally

```bash
npm start
```

Server runs on http://127.0.0.1:8000 (the process binds loopback only — `server/src/index.ts:31,736`).

## Production Deployment (Ubuntu 24.04)

> **Partly historical.** `docs/DEPLOYMENT.md` is the accurate, maintained deployment
> reference — use it for the real paths, the systemd unit and the deploy sequence.
> The steps below still describe the old `/var/www/labreports` layout. The backend
> is deployed to `/opt/kvenno-server` by `scripts/deploy.sh` and runs from the
> checked-in unit `server/kvenno-backend.service`. Ports, health checks and nginx
> details in this file were corrected against source on 2026-08-17.

### Prerequisites

1. **Node.js 22+** installed (`package.json` declares `"engines": { "node": ">=22.0.0" }`; production runs 26.x — see `docs/DEPLOYMENT.md` § Server runtime)
2. **nginx** installed
3. **pandoc** installed (`sudo apt install pandoc`)
4. **systemd** for process management (built into Ubuntu)

### Step-by-Step Setup

#### 1. Deploy Application Files

```bash
# Create directory
sudo mkdir -p /var/www/labreports

# Copy files (from your local machine or git)
sudo git clone https://github.com/SigurdurVilhelmsson/kvenno-app.git /var/www/labreports

# Set ownership
sudo chown -R www-data:www-data /var/www/labreports
```

#### 2. Build Frontend

```bash
cd /var/www/labreports
sudo -u www-data npm install
sudo -u www-data npm run build
```

This creates the `dist/` directory with static files.

#### 3. Setup Backend Server

```bash
cd /var/www/labreports/server
sudo -u www-data npm install

# Create environment file
sudo -u www-data cp .env.example .env
sudo nano .env
```

Edit `.env`:

```bash
ANTHROPIC_API_KEY=sk-ant-your-actual-key
PORT=8000
NODE_ENV=production
FRONTEND_URL=https://www.kvenno.app
```

`PORT=8000` is load-bearing: `server/nginx-site.conf:60-61` proxies `/api/` to
`http://localhost:8000`, so any other value makes every `/api/` call return 502.
`server/.env.example` already ships the correct value.

#### 4. Configure nginx

```bash
# Copy nginx configuration
sudo cp nginx-site.conf /etc/nginx/sites-available/kvenno.app

# Enable site
sudo ln -s /etc/nginx/sites-available/kvenno.app /etc/nginx/sites-enabled/

# Remove default site (if present)
sudo rm /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# Reload nginx
sudo systemctl reload nginx
```

`nginx -t` validates the files on disk, not what the running process is serving —
so a passing test says nothing about whether your change is live. After reloading,
give it a moment before verifying: nginx keeps its old workers alive until their
connections drain, so a request issued in the same breath as the reload can still
be answered by the old config.

Note also that `scripts/deploy.sh` never touches nginx configuration. Changes to
`nginx-site.conf` reach production only by being copied here by hand.

#### 5. Setup systemd Service

The unit is checked in at `server/kvenno-backend.service` — install that file, do
not hand-write one. There is no `labreports.service` in this repo. The service
name is `kvenno-backend`; substitute it for `labreports` in the commands further
down this file.

```bash
# Copy service file
sudo cp server/kvenno-backend.service /etc/systemd/system/

# Reload systemd
sudo systemctl daemon-reload

# Enable service (start on boot)
sudo systemctl enable kvenno-backend

# Start service
sudo systemctl start kvenno-backend

# Check status
sudo systemctl status kvenno-backend
```

#### 6. Setup SSL with Let's Encrypt (Recommended)

```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Get SSL certificate. Domain order matters: certbot names the lineage after the
# FIRST -d, and nginx-site.conf points at /etc/letsencrypt/live/kvenno.app/.
sudo certbot --nginx --cert-name kvenno.app -d kvenno.app -d www.kvenno.app

# Test auto-renewal — this is the check that matters; it proves the systemd
# timer will succeed unattended for the next 90 days.
sudo certbot renew --dry-run
```

Certbot will automatically update your nginx configuration with SSL.

##### Renewing

Renewal is automatic via certbot's systemd timer. To renew by hand:

```bash
sudo certbot renew
```

**Never renew by re-running the issuance command without `--cert-name`.** Certbot
will create a second lineage — `kvenno.app-0001` — write the new certificate
there, and leave nginx serving the old expiring one from
`/etc/letsencrypt/live/kvenno.app/`. The site stays broken and the cause is
invisible from the config.

If renewal fails with **"Could not bind TCP port 80 because it is already in use
by another process"**, the lineage is using the `standalone` authenticator, which
starts its own web server on port 80 and cannot coexist with a running nginx.
Check with:

```bash
sudo grep -E "authenticator|installer" /etc/letsencrypt/renewal/kvenno.app.conf
```

Fix it by switching the lineage to the `nginx` authenticator, which validates
through the running nginx with no downtime and persists the change to the
renewal config:

```bash
sudo certbot certonly --nginx --cert-name kvenno.app \
  -d kvenno.app -d www.kvenno.app
sudo nginx -t && sudo systemctl reload nginx
sudo certbot renew --dry-run
```

_(This happened in production on 2026-08-27: the lineage had been on `standalone`
with no pre/post hooks, so every automatic renewal had been failing silently
against a running nginx.)_

The `webroot` authenticator is also viable — `nginx-site.conf` serves
`/.well-known/acme-challenge/` from `/var/www/certbot` for it — but that
directory must exist and be readable by nginx first:

```bash
sudo mkdir -p /var/www/certbot && sudo chown www-data:www-data /var/www/certbot
```

Do **not** point the challenge webroot at `/var/www/kvenno.app`: `scripts/deploy.sh`
rsyncs that directory with `--delete`, so a deploy during a renewal would erase the
challenge token. Note also that the HTTPS server block ends in
`location / { try_files $uri /index.html; }`, so a missing file there returns the
SPA shell with HTTP 200 rather than a 404 — a misconfigured webroot challenge
fails by handing Let's Encrypt a page of HTML with a success status.

To verify a renewal actually reached the browser (run from a machine outside the
server, since nginx must be reloaded before it serves the new certificate):

```bash
echo | openssl s_client -connect kvenno.app:443 -servername kvenno.app 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
```

Check `notAfter` is ~90 days out and that the SAN list covers **both**
`kvenno.app` and `www.kvenno.app` — a certificate missing the `www` SAN fails for
half the people who type the address.

### Verify Deployment

1. **Check backend is running** — must be run **on the host** and **with an
   `Origin` header** (nginx proxies `/api/` only, so no public URL reaches
   `/health`. The `Origin` header is not required for a GET, but
   production rejects a mismatched one — `server/src/index.ts:71-81`):

   ```bash
   ssh siggi@kvenno.app \
     "curl -s -H 'Origin: https://kvenno.app' http://127.0.0.1:8000/health"
   ```

   Should return: `{"status":"ok","timestamp":"..."}`

2. **Check frontend is accessible:**

   ```bash
   curl http://localhost
   ```

   Should return HTML content.

3. **There is no `/api/health` endpoint — do not health-check from outside.**
   The only health route is `app.get('/health')` (`server/src/index.ts:113`), and
   nginx proxies the `/api/` prefix _without_ stripping it, so a request for
   `/api/health` arrives at the backend as `/api/health` and 404s. A public
   request for `https://kvenno.app/health` is worse: it is not under `/api/`, so
   it falls through to `try_files $uri /index.html` and returns the SPA with
   HTTP 200 **even when the backend is completely down**. Never use a public URL
   as a health signal — use the loopback check in step 1, which is what
   `scripts/deploy.sh:89-90` does.

## Troubleshooting

### Service won't start

```bash
# Check logs
sudo journalctl -u labreports -n 50 --no-pager

# Check if port is in use
sudo netstat -tulpn | grep 8000
```

### 502 Bad Gateway

- Backend server is not running
- Check: `sudo systemctl status labreports`
- Restart: `sudo systemctl restart labreports`

### 405 Method Not Allowed

- nginx is not proxying to backend
- Check nginx configuration: `sudo nginx -t`
- Check proxy_pass URL in nginx config

### Pandoc not found

```bash
# Install pandoc
sudo apt update
sudo apt install pandoc

# Verify
pandoc --version

# Restart service
sudo systemctl restart labreports
```

### Permission errors

```bash
# Fix ownership
sudo chown -R www-data:www-data /var/www/labreports

# Fix permissions
sudo chmod 755 /var/www/labreports
sudo chmod 644 /var/www/labreports/server/.env
```

### CORS errors

Check that your frontend URL is in the allowed origins list at
`server/src/index.ts:55-59`:

```typescript
const allowedOrigins: (string | undefined)[] = [
  'https://kvenno.app',
  'https://www.kvenno.app',
  process.env.FRONTEND_URL,
];
```

Setting `FRONTEND_URL` in `.env` is the supported way to add a domain. In production the
server also rejects a **POST** with no `Origin` header (`server/src/index.ts:71-81`).
A GET or HEAD with none is allowed: browsers send no `Origin` on a same-origin
GET, and the Íslenskubraut PDF download is one.

## Updating the Application

```bash
# Navigate to app directory
cd /var/www/labreports

# Pull latest changes
sudo -u www-data git pull

# Update frontend
sudo -u www-data npm install
sudo -u www-data npm run build

# Update backend
cd server
sudo -u www-data npm install

# Restart backend service
sudo systemctl restart labreports

# Reload nginx (if config changed)
sudo systemctl reload nginx
```

## Monitoring

### View logs

```bash
# Backend logs
sudo journalctl -u labreports -f

# nginx access logs
sudo tail -f /var/log/nginx/access.log

# nginx error logs
sudo tail -f /var/log/nginx/error.log
```

### Check service status

```bash
# Backend service
sudo systemctl status labreports

# nginx
sudo systemctl status nginx

# Disk usage
df -h

# Memory usage
free -h
```

## Security Recommendations

1. **Firewall**: Only allow ports 80, 443, and SSH

   ```bash
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw allow 22/tcp
   sudo ufw enable
   ```

2. **Keep system updated**:

   ```bash
   sudo apt update && sudo apt upgrade
   ```

3. **Secure .env file**:

   ```bash
   sudo chmod 600 /var/www/labreports/server/.env
   sudo chown www-data:www-data /var/www/labreports/server/.env
   ```

4. **Set `AZURE_TENANT_ID` and `AZURE_CLIENT_ID`** in `.env` (the lab-reports app's tenant and
   client IDs). The Claude endpoints check every request's Microsoft ID token against them, and
   refuse every request (503) while either is unset.

5. **Monitor logs** for suspicious activity

6. **Backup regularly**:
   - Database (if you add one)
   - Environment configuration
   - Application code

## Process Management with systemd

The production backend uses systemd (NOT PM2). The service is managed as follows:

**Service name:** `kvenno-backend`
**Service file:** `/etc/systemd/system/kvenno-backend.service` (install the
checked-in `server/kvenno-backend.service`; do not hand-write one)
**Backend location:** `/opt/kvenno-server/` (`scripts/deploy.sh`), started as
`/usr/bin/node dist/index.js` from that working directory

### systemd Commands

```bash
# Check status
sudo systemctl status kvenno-backend

# Start the service
sudo systemctl start kvenno-backend

# Stop the service
sudo systemctl stop kvenno-backend

# Restart (use after code changes)
sudo systemctl restart kvenno-backend

# Enable auto-start on boot
sudo systemctl enable kvenno-backend

# View logs
sudo journalctl -u kvenno-backend -n 100

# Follow logs in real-time
sudo journalctl -u kvenno-backend -f
```

### Service File Example

> **Superseded — do not copy this block.** The real unit is checked in at
> `server/kvenno-backend.service`; install that file. It differs from the
> illustration below on every path: `WorkingDirectory=/opt/kvenno-server`,
> `ExecStart=/usr/bin/node dist/index.js`, an `EnvironmentFile=`, and a systemd
> hardening stanza (`NoNewPrivileges`, `ProtectSystem=strict`, `ProtectHome`,
> `PrivateTmp`, `PrivateDevices`, `ProtectKernel*`, `RestrictSUIDSGID`,
> `ReadWritePaths=/tmp`). There is no `server.js` and no
> `/var/www/kvenno.app/backend` — the backend is compiled TypeScript
> (`server/src/index.ts` → `server/dist/index.js`). See `docs/DEPLOYMENT.md`
> § Backend (systemd). Kept below only as a record of the earlier layout.

Location: `/etc/systemd/system/kvenno-backend.service`

```ini
[Unit]
Description=Kvenno.app Backend API
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/kvenno.app/backend
Environment=NODE_ENV=production
ExecStart=/usr/bin/node /var/www/kvenno.app/backend/server.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=kvenno-backend

[Install]
WantedBy=multi-user.target
```

After creating or modifying the service file:

```bash
sudo systemctl daemon-reload
sudo systemctl enable kvenno-backend
sudo systemctl start kvenno-backend
```

## Performance Tips

1. **Enable nginx caching** for static assets (already configured)
2. **Use gzip compression** (already configured)
3. **Monitor memory usage**: `htop`
4. **Set up log rotation** for nginx logs
5. **Consider adding Redis** for session storage if you add user accounts

## Development

### Local development

```bash
cd server
npm run dev
```

Runs `tsx watch src/index.ts` (`server/package.json`), auto-restarting on
changes and running the TypeScript sources directly — no build step needed.
`npm start` is the production form and runs the compiled `dist/index.js`.

### Testing API endpoints

```bash
# Health check (dev only — production rejects requests with no Origin header)
curl http://localhost:8000/health

# Read a report. It needs a signed-in user's Microsoft ID token (Authorization: Bearer), or
# AUTH_DISABLED=true in .env outside production; without either it answers 401.
# The request is a form: the lab, the hand-in and the file. No prompt is accepted.
curl -N -X POST http://localhost:8000/api/lab-reports/assess \
  -F lab=orka -F handIn=drog-fraedikafla -F report=@skyrsla.pdf \
  -F 'names={"author":"Sýna Dæmisdóttir","partners":[]}'
```

## Architecture

```
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │ HTTPS
       ↓
┌─────────────┐
│   nginx     │ (Port 80/443)
│  - Static   │
│  - Proxy    │
└──────┬──────┘
       │
       ↓
┌─────────────┐
│  Express.js │ (Port 8000)
│  - /api/*   │
└──────┬──────┘
       │
       ↓
┌─────────────┐
│ Anthropic   │
│    API      │
└─────────────┘
```

## Configuration

### Reading a lab report: `POST /api/lab-reports/assess`

The code is in `src/lab-reports/`. The criteria come from `content/lab-reports/` through the
generated `src/lib/lab-reports-data.ts`; the browser sends no prompt and no criteria.

**The request** is `multipart/form-data`:

| Field                | What                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------- |
| `lab`                | a lab's id, such as `orka`                                                                  |
| `handIn`             | `drog-fraedikafla`, `drog-nidurstodukafla` or `lokaskyrsla`                                 |
| `names`              | whose names to take out of the report, as JSON (below)                                      |
| `report`             | the file, `.docx`, `.odt` or `.pdf`                                                         |
| `draft-<hand-in id>` | with `lokaskyrsla` only, optional: the draft handed in earlier, so the fixes can be counted |
| `view`               | optional `student`: a teacher asking for the answer a student gets                          |

At most 10 MB in all and 40 pages a document. A document needs a text layer: a scan is refused,
and so is a file from Apple's Pages, with a message that says to export it.

**Names never leave the server.** `names` is
`{"author":"…","partners":["…"],"hide":["…"],"fine":["…"],"absent":["…"]}` (`names-form.ts`); only
`author` is required. The name in the sign-in token is hidden too, as the author's, or as
`Kennari` where a teacher is signed in.

- `names.ts` finds each name in the report's text in every case form (`case-forms.ts`), with or
  without its accents, broken over a line or run together with the word before it. A middle name
  that was not typed is hidden with the two parts around it.
- `pages.ts` draws each page as a picture and paints a grey box with a label (`[Höfundur]`,
  `[Félagi 1]`) over each place. The model gets those pictures and the page's text with the same
  labels. The uploaded file, its name and its properties are never sent.
- What is left is looked through for a kennitala, an email address, a phone number (by their shape,
  `identifiers.ts`), a common Icelandic first name (`common-names.ts`), a patronymic and a name
  beside one that was hidden. If there is any, or if a name that
  was given is not in the report, **nothing is sent**, no try is counted, and the answer is `422`
  with what to look at: `{"error":"…","check":{"found":[{"kind","text","around"}],"absent":[]}}`.
  The page asks the student and sends the report again with `hide`, `fine` and `absent` filled in.
- The names are put back in the passages of the answer (`assess.ts`). Which label stands for whom
  is held in memory while the one report is read, and nowhere else.
- **It cannot see a name inside a photo or a screenshot.** The page asks students to leave those
  out. The class, the date and the school's name are sent as they stand.

**The answer.** A request that is refused gets ordinary JSON, `{ "error": "…" }`, with its status
(400, 401, 413, 415, 422, 429, 503). One that is accepted gets `200` and
`application/x-ndjson`, one JSON object a line:

```
{"type":"queued","ahead":2}        only when it has to wait; sent again as the line shortens
{"type":"started","pages":4}
{"type":"waiting"}                 every 15 s while the model reads
{"type":"result","view":"student","assessment":{…}}
{"type":"error","status":502,"error":"…"}        in place of the result
```

**Who gets what.** A student's answer holds, for each criterion, its status (`met`, `partly`,
`missing`, or `unmarked` where the tool could not say), the passage of the report it rests on and
one sentence. It holds no level, no points, no row of the marking sheet and nothing of the
teacher's reference. A teacher's answer adds the suggested level for each row and the reference.
Who is a teacher is read from `LAB_REPORTS_TEACHERS` in `.env`, never from the request.

**What is checked in code, not by the model:**

- Every passage the model gives is looked for in the report's own text (`quotes.ts`). A verdict
  whose passage is not there becomes `unmarked`, and the teacher's answer says what the model
  claimed. A number in a passage must stand in the report as quoted.
- A sentence to the student that carries a number or an equation side from the teacher's
  reference is withheld (`guard.ts`).
- The level suggested for a row is counted from the verdicts (`suggest.ts`).

**Limits** (`route.ts`): 6 reports a minute and 30 a day for a student, 30 and 600 for a teacher,
per signed-in user. Only a request that reaches the model is counted. The model reads at most
`LAB_REPORTS_AT_ONCE` reports at once (4), forty more may wait, and the rest get 503.

**The model** (`model.ts`): `@anthropic-ai/sdk`, Claude Opus 5.6 unless `LAB_REPORTS_MODEL` names
another, adaptive thinking, effort `medium` unless `LAB_REPORTS_EFFORT` says otherwise, a reply
schema, and the server-side fallback for a request the model refuses. Opus 5.6 needs 30-day data
retention on the Anthropic account; with zero data retention, name a model cleared for it. The
model has 240 seconds from the moment the report's turn comes.

### What is logged

Nothing of a report: no text, no passage, no name, no file name (which often holds the student's).
One line a read, with the model, why it stopped, the seconds it took and the token counts:

```bash
sudo journalctl -u kvenno-backend | grep "\[lab-reports\]"
```

### Word and OpenDocument files

A `.docx` or an `.odt` is converted to PDF with LibreOffice, with its own profile folder for each
conversion and at most three at once, and the pages are drawn from that PDF with `pdfjs-dist` and
the canvas it brings with it. Its text is also read with pandoc, because LibreOffice's PDF holds no
text for Word equations and the passages the model quotes are looked for in the text.

### nginx

`server/nginx-site.conf` proxies `/api/` with `proxy_buffering off`, so the lines above reach the
browser as they are written, and the server also sends `X-Accel-Buffering: no`.
`proxy_read_timeout` is 120 s, well above the 15 s between lines. `client_max_body_size` is a
little above the server's own 10 MB, so that a file that is too large gets the server's message
and not nginx's page.

## Support

For issues, check:

1. System logs: `sudo journalctl -u labreports`
2. nginx logs: `/var/log/nginx/`
3. Application logs in stdout/stderr

For more help, open an issue on GitHub: https://github.com/SigurdurVilhelmsson/kvenno-app/issues
