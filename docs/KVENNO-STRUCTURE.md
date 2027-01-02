# KVENNO.APP - Unified Site Structure

This document defines the complete structure, design system, and navigation patterns for kvenno.app. **Copy this file to every repo** to give Claude Code the full context when working on individual projects.

## 1. Site Structure & URL Routing

```
kvenno.app/
├── /                                      (Front page - apps/landing)
│
├── /efnafraedi/                           (Chemistry track hub - apps/landing)
│   ├── /efnafraedi/1-ar/                  (1st year hub - apps/landing)
│   │   └── /efnafraedi/1-ar/games/        (Chemistry Games 1st yr - apps/games/1-ar/)
│   │
│   ├── /efnafraedi/2-ar/                  (2nd year hub - apps/landing)
│   │   ├── /efnafraedi/2-ar/games/        (Chemistry Games 2nd yr - apps/games/2-ar/)
│   │   └── /efnafraedi/2-ar/lab-reports/  (Lab Reports App - apps/lab-reports)
│   │
│   ├── /efnafraedi/3-ar/                  (3rd year hub - apps/landing)
│   │   ├── /efnafraedi/3-ar/games/        (Chemistry Games 3rd yr - apps/games/3-ar/)
│   │   └── /efnafraedi/3-ar/lab-reports/  (Lab Reports App - apps/lab-reports)
│   │
│   ├── /efnafraedi/nidurstodur            (Mínar niðurstöður: this browser's results - apps/landing)
│   ├── /efnafraedi/val/                   (Elective courses hub - apps/landing)
│   └── /efnafraedi/f-bekkir/              (Social sciences track - apps/landing)
│
└── /islenskubraut/                        (Icelandic language cards - apps/islenskubraut)
```

Note: Legacy URLs (`/1-ar/`, `/2-ar/`, `/3-ar/`) redirect to `/efnafraedi/...` via nginx.

### Monorepo Apps

All code lives in a single pnpm monorepo (`kvenno-app/`):

- **Landing + Year Hubs** (`apps/landing`) - React SPA serving the front page, the chemistry page and the year pages
- **Lab Reports** (`apps/lab-reports`) - React SPA, deployed to 2 paths (2-ar, 3-ar) with separate builds
- **Chemistry Games** (`apps/games/`) - 43 games organized by year (single-file HTML, except the
  three Three.js games which emit separate chunks):
  - `apps/games/1-ar/` - 12 games for year 1
  - `apps/games/2-ar/` - 9 games for year 2
  - `apps/games/3-ar/` - 22 games for year 3
- **Islenskubraut** (`apps/islenskubraut`) - Icelandic language teaching cards SPA
- **Shared Library** (`packages/shared/`) - Components, hooks, utils, types, i18n, animations

### Deployment Strategy

Deployment is handled by the unified monorepo build system:

```bash
pnpm build          # Build everything to dist/
./scripts/deploy.sh # Newest main, install, build, rsync to server + restart backend
```

The build script (`scripts/build-all.mjs`) handles multi-path builds automatically:

- Lab Reports is built twice (for `/efnafraedi/2-ar/lab-reports/` and `/efnafraedi/3-ar/lab-reports/`)
- Games are built as self-contained single HTML files via `vite-plugin-singlefile` — except VSEPR,
  Lewis and IMF, which opt out (`singleFile: false`) to keep their Three.js payload deferred
- Landing page serves all hub routes via React Router

## 2. Authentication & Access Control

### Overview

The kvenno.app site uses a mixed access model:

- **Open access**: Landing page, hub pages, and games (no authentication required)
- **Authenticated access**: Lab Reports and AI Tutor (require Azure AD login)

### Authentication Method

**Azure AD (Microsoft Entra ID)** via the Menntaský project

- Integrated with all Icelandic secondary schools and universities
- Users authenticate with their @kvenno.is school accounts
- Implemented using Microsoft Authentication Library (MSAL) for React

### Which Apps Require Authentication

**Protected Apps:**

- Lab Reports (`/efnafraedi/2-ar/lab-reports/`, `/efnafraedi/3-ar/lab-reports/`)

**Open Access:**

- Landing page (`/`)
- Chemistry track hub (`/efnafraedi/`)
- All year hub pages (`/efnafraedi/1-ar/`, `/efnafraedi/2-ar/`, `/efnafraedi/3-ar/`, `/efnafraedi/val/`, `/efnafraedi/f-bekkir/`)
- All games (`/efnafraedi/1-ar/games/`, `/efnafraedi/2-ar/games/`, `/efnafraedi/3-ar/games/`)
- Islenskubraut (`/islenskubraut/`)

### Role-Based Access Control

**Teachers:**

- Identified by email address (maintained in `TEACHER_EMAILS` array)
- Access to teacher features in Lab Reports (grading interface)
- Future: May expand to additional management features

**Students:**

- All other @kvenno.is users
- Access to student features only
- Cannot access teacher-specific pages

### Authentication Implementation Details

**For detailed implementation instructions**, see:

- `docs/azure-ad-setup.md` - Azure AD setup, auth flow, components, and troubleshooting

**Key Technologies:**

- `@azure/msal-browser` - Core authentication library
- `@azure/msal-react` - React integration and hooks
- Client-side authentication (no backend auth server needed)
- Automatic token refresh
- Secure token storage (handled by MSAL)

**Configuration:**

```typescript
// Environment variables required (.env)
VITE_AZURE_CLIENT_ID = your - client - id;
VITE_AZURE_TENANT_ID = your - tenant - id;
```

**Deployment Considerations:**

- Each deployment path needs its own redirect URI registered in Azure AD
- Authentication works independently at each path
- Tokens are scoped per domain, not per path
- Multi-path builds work correctly with proper MSAL configuration

### Security Notes

⚠️ **Important Security Considerations:**

1. **Who is a teacher is decided on the server** (since 2026-12-24)
   - The lab-reports page holds no list of teachers and makes no role check
   - The server reads the signed-in user's ID token and `LAB_REPORTS_TEACHERS` in `server/.env`
   - A student's answer holds no level, point or reference, so there is nothing for the page to hide

2. **Credentials management**
   - All Azure AD credentials stored in `.env` files
   - `.env` files must be in `.gitignore`
   - Never commit actual credentials to git

3. **Token handling**
   - MSAL handles token storage securely
   - Tokens automatically refresh before expiration
   - Logout clears all tokens properly

4. **Multi-factor authentication**
   - Can be required at Azure AD level
   - Recommended for teacher accounts
   - Configure in Azure AD portal, not in app code

### Adding New Teachers

Teachers are listed in `LAB_REPORTS_TEACHERS` in `server/.env` on the server, by sign-in name or
account object id, separated by commas:

```bash
# In server/.env
LAB_REPORTS_TEACHERS=existing.teacher@kvenno.is,new.teacher@kvenno.is
```

After updating, restart the backend. The page needs no rebuild. See
`server/src/lab-reports/roles.ts` and `docs/azure-ad-setup.md`.

### Future Authentication Enhancements

**Planned improvements:**

- Move from email list to Azure AD security groups
- Server-side role validation for critical operations
- Session timeout warnings for users
- Audit logging for teacher actions
- Admin panel for teacher management

## 3. Backend API & Security

### Critical Security Requirement

⚠️ **NEVER expose API keys in frontend code!**

Both LabReports and AI Tutor need to call the Claude API, but **API keys must NOT be stored in frontend environment variables** (variables starting with `VITE_`).

**Why this is critical:**

- Vite bundles environment variables into JavaScript at build time
- `VITE_` prefixed variables are embedded in the client-side code
- Anyone can open browser DevTools and extract your API key
- Exposed keys can be stolen and rack up huge API bills
- This violates Anthropic's terms of service

### Required Backend Architecture

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│   Browser   │ HTTPS   │   Backend    │  HTTPS  │  Claude API │
│  (React App)├────────>│  (Node.js)   ├────────>│ (Anthropic) │
│             │         │  Port 8000   │         │             │
└─────────────┘         └──────────────┘         └─────────────┘
                              ↓
                        API Key stored
                        securely in .env
```

**Flow:**

1. React app sends request to the backend (`/api/lab-reports/assess` since 2026-12-24)
2. Backend validates request (can check authentication)
3. Backend calls Claude API with secure key
4. Backend returns response to React app

### Backend Setup on Linode Server

> ⚠️ **SUPERSEDED — do not follow Steps 1–5 below. They describe a backend that no longer exists.**
>
> Steps 1–5 predate the TypeScript backend. They describe a hand-written `server.js` in
> `/var/www/kvenno.app/backend`, installed with `npm install` on the host and using
> `@anthropic-ai/sdk`. Measured 2026-08-17: that path does not exist, there is no `server.js`, and
> `@anthropic-ai/sdk` is not a dependency of `server/package.json`.
>
> **What is actually live:**
>
> - Source: `server/src/index.ts` (TypeScript), compiled to `server/dist/` by `pnpm build`.
> - Deploy target: `/opt/kvenno-server` — `scripts/deploy.sh` rsyncs a standalone bundle built with
>   `pnpm --filter kvenno-server deploy --prod`. Nothing is installed on the host.
> - systemd unit: **checked in at `server/kvenno-backend.service`** — install that file, do not
>   hand-write one. It runs as `www-data` from `/opt/kvenno-server` via `node dist/index.js`, with
>   sandboxing (`ProtectSystem=strict`, `PrivateTmp`, …). The unit printed further down this section
>   is the dead one.
> - Since 2026-12-24 there is one Claude endpoint, `POST /api/lab-reports/assess`
>   (`server/src/lab-reports/`). It takes a form with a lab id, a hand-in id and the report's
>   file, builds the prompt on the server and calls Claude through `@anthropic-ai/sdk`. The
>   `/api/analyze` and `/api/chat` samples below, and the `analyzeReport` helper under "Frontend
>   Configuration", show endpoints that take a prompt from the browser; the server has none.
> - The server takes no JSON body. An upload may be 10 MB in all.
> - Since 2026-12-31 people's names are taken out of a report on the server before anything is
>   sent to Claude, and put back in the answer (`server/README.md`, "Names never leave the
>   server"). Claude gets pictures of the pages with the names covered, never the file.
>
> **Still accurate further down this section:** the `systemctl` / `journalctl` commands under
> "Backend Management Commands" (the service name `kvenno-backend` is unchanged) and the
> "Security Best Practices" list. The dead material is Steps 1–5 plus the individual paths and
> commands flagged inline below.
>
> **`docs/DEPLOYMENT.md` is the accurate document** — see its "Backend (systemd)", "Environment
> variables" and "Verification" sections. The code below is retained only as a record of the
> original design.

**Step 1: Create backend directory**

```bash
# SSH to your server
ssh siggi@server

# Create backend directory
sudo mkdir -p /var/www/kvenno.app/backend
cd /var/www/kvenno.app/backend

# Initialize Node.js project
npm init -y

# Install dependencies
npm install express @anthropic-ai/sdk cors dotenv
```

**Step 2: Create the backend server**

```bash
sudo nano /var/www/kvenno.app/backend/server.js
```

```javascript
// server.js
const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');
const cors = require('cors');
require('dotenv').config();

const app = express();

// CORS configuration - only allow requests from your domain
app.use(
  cors({
    origin: ['https://kvenno.app', 'https://www.kvenno.app'],
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));

// Initialize Anthropic client
const anthropic = new Anthropic({
  apiKey: process.env.CLAUDE_API_KEY,
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Claude API endpoint for LabReports
app.post('/api/analyze', async (req, res) => {
  try {
    const { prompt, systemPrompt, maxTokens = 4000 } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: maxTokens,
      system: systemPrompt || '',
      messages: [{ role: 'user', content: prompt }],
    });

    res.json(response);
  } catch (error) {
    console.error('Claude API error:', error);
    res.status(500).json({
      error: 'Failed to process request',
      message: error.message,
    });
  }
});

// Claude API endpoint for AI Tutor (streaming support if needed)
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, systemPrompt, maxTokens = 2000 } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: maxTokens,
      system: systemPrompt || '',
      messages: messages,
    });

    res.json(response);
  } catch (error) {
    console.error('Claude API error:', error);
    res.status(500).json({
      error: 'Failed to process chat request',
      message: error.message,
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, '127.0.0.1', () => {
  console.log(`Backend API running on http://127.0.0.1:${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
```

**Step 3: Create environment file with API key**

```bash
# Create .env file (NEVER commit this to git!)
sudo nano /var/www/kvenno.app/backend/.env
```

```bash
# Backend environment variables
CLAUDE_API_KEY=your-actual-claude-api-key-here
PORT=8000
NODE_ENV=production
```

```bash
# Secure the .env file
sudo chmod 600 /var/www/kvenno.app/backend/.env
sudo chown www-data:www-data /var/www/kvenno.app/backend/.env
```

**Step 4: Create systemd service to keep backend running**

> ⚠️ **DEAD UNIT — do not install this one.** The live unit is checked in at
> `server/kvenno-backend.service`: `WorkingDirectory=/opt/kvenno-server`,
> `ExecStart=/usr/bin/node dist/index.js`, `EnvironmentFile=/opt/kvenno-server/.env`, plus systemd
> hardening. Copy that file to `/etc/systemd/system/`. The `ExecStart` below points at a path that
> does not exist on the server. See `docs/DEPLOYMENT.md` § Backend (systemd).

```bash
sudo nano /etc/systemd/system/kvenno-backend.service
```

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

```bash
# Enable and start the service
sudo systemctl daemon-reload
sudo systemctl enable kvenno-backend
sudo systemctl start kvenno-backend

# Check status
sudo systemctl status kvenno-backend

# View logs
sudo journalctl -u kvenno-backend -f
```

**Step 5: Update nginx to proxy API requests**

Add this to your nginx kvenno.app server block (uncomment the existing API section):

```nginx
# Backend API proxy
location /api/ {
    proxy_pass http://127.0.0.1:8000/api/;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # Increase timeout for long API calls
    proxy_read_timeout 120s;
    proxy_connect_timeout 10s;
}
```

```bash
# Test and reload nginx
sudo nginx -t
sudo systemctl reload nginx
```

### Frontend Configuration

**In React apps (LabReports, AI Tutor):**

```bash
# .env (in your LOCAL repo, for building)
VITE_API_ENDPOINT=https://kvenno.app/api

# For local development, you might use:
# VITE_API_ENDPOINT=http://localhost:8000/api
```

**Update your API utility file:**

```typescript
// src/utils/api.ts
const API_ENDPOINT = import.meta.env.VITE_API_ENDPOINT || 'https://kvenno.app/api';

export async function analyzeReport(prompt: string, systemPrompt?: string) {
  const response = await fetch(`${API_ENDPOINT}/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt,
      systemPrompt,
      maxTokens: 4000,
    }),
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  return response.json();
}
```

### Environment Variables Summary

**Frontend (React apps) - .env in repo root:**

```bash
# These are SAFE to be public (baked into client JavaScript)
VITE_AZURE_CLIENT_ID=public-azure-client-id
VITE_AZURE_TENANT_ID=public-azure-tenant-id
VITE_API_ENDPOINT=https://kvenno.app/api
VITE_BASE_PATH=/efnafraedi/2-ar/lab-reports/  # Set by scripts/build-all.mjs before each build
```

**Backend (Node.js server) - .env on server only:**

```bash
# These are SECRETS (never commit, never expose)
CLAUDE_API_KEY=sk-ant-api-key-here
PORT=8000
NODE_ENV=production
```

> The live list is longer — `FRONTEND_URL` is load-bearing (in production the server rejects
> a mismatched `Origin`, and a POST with none), and the file lives at `/opt/kvenno-server/.env`,
> not under `/var/www`. Template: `server/.env.example`. See `docs/DEPLOYMENT.md` § Environment
> variables.

### Security Best Practices

**DO:**
✅ Store API keys in backend `.env` file only
✅ Set restrictive file permissions (600) on `.env`
✅ Run backend as non-root user (www-data)
✅ Use CORS to restrict API access to your domain
✅ Add rate limiting to prevent abuse
✅ Monitor API usage and costs
✅ Use systemd to auto-restart backend if it crashes
✅ Log errors for debugging

**DON'T:**
❌ Never put API keys in `VITE_` environment variables
❌ Never commit `.env` files to git
❌ Never expose backend to public internet directly (use nginx proxy)
❌ Never trust frontend validation alone (validate in backend too)
❌ Never skip authentication checks in backend endpoints

### Backend Management Commands

```bash
# Start backend
sudo systemctl start kvenno-backend

# Stop backend
sudo systemctl stop kvenno-backend

# Restart backend (after code changes)
sudo systemctl restart kvenno-backend

# Check status
sudo systemctl status kvenno-backend

# View real-time logs
sudo journalctl -u kvenno-backend -f

# View recent logs
sudo journalctl -u kvenno-backend -n 100

# Update backend code — do NOT edit on the server.
# Edit server/src/ locally, merge it to main, then:  ./scripts/deploy.sh  (it gets main and builds)
# (deploy.sh rsyncs a compiled bundle to /opt/kvenno-server and restarts the service)
```

### Testing the Backend

```bash
# Test health endpoint — must run ON THE HOST.
# nginx proxies /api/ only, so there is no public /api/health route, and a public
# request for /health falls through to the SPA and returns HTTP 200 even when the
# backend is dead. The Origin header is optional for a GET.
ssh siggi@kvenno.app \
  "curl -s -H 'Origin: https://kvenno.app' http://127.0.0.1:8000/health"

# Test from your local machine during development (AUTH_DISABLED=true in server/.env)
curl -N -X POST http://localhost:8000/api/lab-reports/assess \
  -F lab=orka -F handIn=drog-fraedikafla -F report=@skyrsla.pdf \
  -F 'names={"author":"Sýna Dæmisdóttir","partners":[]}'
```

### Troubleshooting

**Backend won't start:**

```bash
# Check logs
sudo journalctl -u kvenno-backend -n 50

# Common issues:
# - Missing/incomplete bundle: the unit runs `node dist/index.js` from /opt/kvenno-server.
#   Nothing is installed on the host — redeploy (./scripts/deploy.sh, which builds first);
#   deploy.sh refuses to ship a bundle without dist/index.js.
# - Port already in use: sudo lsof -i :8000
# - Permission issues: sudo chown -R www-data:www-data /opt/kvenno-server
```

**API requests timing out:**

```bash
# Check if backend is running
sudo systemctl status kvenno-backend

# Check nginx is proxying correctly
sudo tail -f /var/log/nginx/error.log

# Increase timeout in nginx if needed (already set to 120s)
```

**High API costs:**

```bash
# Add rate limiting to backend (illustrative — the live backend is TypeScript;
# add the dependency to server/package.json and the middleware in server/src/index.ts)
pnpm --filter kvenno-server add express-rate-limit

# In server/src/index.ts (sketch, CommonJS form kept from the original note):
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);
```

### Future Backend Enhancements

**Planned improvements:**

- Add authentication middleware (verify Azure AD tokens)
- Add rate limiting per user (not just per IP)
- Add request logging and analytics
- Add API key rotation system
- Add backend validation of user roles
- Add caching for repeated requests
- Add request queue for high load
- Add API usage monitoring dashboard

## 4. Design System

### Brand Colors

- **Primary Orange**: `#f36b22` (Kvennaskólinn í Reykjavík brand color)
- **Background**: White or light gray (`#f5f5f5` for sections)
- **Text**: Dark gray/black (`#333333` for body text)
- **Accent/Links**: Consider darker shade of orange or complementary color

### Typography

- **Headings**: Sans-serif, bold
- **Body**: Sans-serif, regular weight
- **Specific fonts**: TBD - currently using system defaults

### Button/Tile Styling

All navigation buttons and tool tiles should use:

- Border: 2px solid #f36b22 (or filled background #f36b22 with white text)
- Border radius: 8px
- Padding: 16px 24px
- Hover state: Slightly darker shade or shadow effect
- Font size: 16-18px for buttons

### Layout Patterns

- **Maximum content width**: 1200px, centered
- **Spacing**: Consistent 16px or 24px grid
- **Responsive**: Mobile-first, stack tiles vertically on small screens

## 3. Header Component

> ⚠️ **SUPERSEDED.** This section used to prescribe a hand-rolled header with the site name
> "Efnafræðivefur Kvennó" and right-aligned "Admin"/"Info" buttons, using `site-header` /
> `site-logo` / `header-btn` classes. None of that matches what ships. The requirements and JSX
> template have been replaced below with the shared component's real contract; the source of truth
> is `packages/shared/components/Header.tsx`.

**Do not hand-roll a header.** Import `Header` from `@shared/components`
(`packages/shared/components/Header.tsx`) — all apps use the same one.

### Props (as shipped):

- `title` — defaults to **"Námsvefur Kvennó"**, links to `/`
- `authSlot` — slot for authentication UI (e.g. `AuthButton` from lab-reports)
- `onInfoClick` — renders the "Upplýsingar" button **only when provided**; there is no "Admin" button
- `variant` — `'default'` | `'game'` (the game variant is a slim header with a back link)
- `activeTrack` — highlights the current track tab
- `backHref`, `backLabel` (default "Fleiri viðfangsefni" for a link, "Til baka" with `onBack`), `gameTitle` — used by the game variant. In a game `backHref` is the year's list of games

### Layout (as shipped):

- Default variant: logo left, **Efnafræði / Íslenskubraut track tabs** centre (hidden below `md`,
  where `BottomNav` takes over), utility slot right
- Sticky (`sticky top-0 z-50`), raised surface background with a subtle shadow — no bottom border
- Height: `h-16` (64px) default variant, `h-14` (56px) game variant
- Tailwind classes throughout

## 4. Navigation & Breadcrumbs

### Breadcrumb Pattern

Every sub-page must show its location in the hierarchy:

```
Heim > 1. ár > Lab Reports
```

- Always start with "Heim" (Home) linking to `/`
- Show current section (e.g., "1. ár")
- Show current app name (not linked)
- Style: Small text, gray, with > or / separators

### Back Navigation

Each app should also include a clear "Til baka" (Back) button that goes to its parent hub. The
landing pages have none since 2026-12-26: their breadcrumbs lead up.

## 5. Front Page (/)

Rebuilt 2026-12-26. The heading asks the student what to practise (`Hvað ætlar þú að æfa?`), and the
page is two sections (`apps/landing/src/pages/Home.tsx`):

1. **Efnafræði**: one panel for each of the three years, with two of that year's drawings, a line on
   what the year is about and the number of games. `Öll viðfangsefni` leads to `/efnafraedi`.
2. **Íslenskubraut**: its seven cards, each with an approved picture of one of its own words. Each
   opens the card itself; `Öll spjöld` leads to `/islenskubraut/`. ARASAAC's credit stands below.

```
┌──────────────────────────────────────────────┐
│ Hvað ætlar þú að æfa?                        │
│                                              │
│ Efnafræði                  Öll viðfangsefni  │
│ ┌────────────┐ ┌────────────┐ ┌────────────┐ │
│ │  drawing   │ │  drawing   │ │  drawing   │ │
│ └────────────┘ └────────────┘ └────────────┘ │
│  1. ár          2. ár          3. ár         │
│                                              │
│ Íslenskubraut                    Öll spjöld  │
│ [Dýr] [Matur] [Farartæki] … seven cards      │
└──────────────────────────────────────────────┘
```

On a phone the panels stack with the picture beside the words, and the cards stand four in a row.

## 6. Chemistry and Year Pages

**`/efnafraedi`** (`ChemistryHub.tsx`): a column for each year, with its picture and every game of the
year by name, each a link straight into the game. One line says that material for Valgreinar and
F-bekkir is on its way.

**`/efnafraedi/<year>`** and **`/efnafraedi/<year>/games/`** (`GamesHub.tsx`) show the same page. The
second address is the one the games link back to.

1. **Breadcrumbs**: `Heim > Efnafræði > 1. ár`
2. **Title** and a switch between the years
3. **The games**, numbered in the order the course teaches them; years 1 and 3 under their
   courses

### A Game's Tile

- A drawing of its own, on the year's colour (`apps/landing/src/pictures/`, `docs/drawing-style.md`)
- Its number and name, and one line on what the student does or finds out
- `Tilraun` when the game holds the virtual form of a lab the class does

A tool that does not exist yet gets no tile.

## 7. Individual App Pages

Each app (Lab Reports, AI Tutor, etc.) must include:

1. **Header** (consistent across site)
2. **Breadcrumbs**: `Heim > [Section] > [App Name]`
3. **App-specific content**
4. **Footer with navigation**: Link back to hub and home

### App Deployment:

- Each app is a separate React build
- Deployed to its designated path (e.g., `/1-ar/lab-reports/`)
- Uses `basename` in React Router if needed
- Must handle its own routing within its path

## 8. Monorepo Details

- **Repo Name**: kvenno-app
- **Deployed To**: `/var/www/kvenno.app/` (root level)
- **Purpose**: Unified monorepo containing all kvenno.app applications, shared components, server backend, and build infrastructure.
- **Current Status**: Deployed and in production
- **Technology**: pnpm monorepo, Vite + React + TypeScript + Tailwind CSS
- **Contains**:
  - Front page (`/`), chemistry page and year pages (`/efnafraedi/*`)
  - Lab reports SPA (`/efnafraedi/2-ar/lab-reports/`, `/efnafraedi/3-ar/lab-reports/`)
  - 21 chemistry games (single-file HTML, except the three Three.js games)
  - Islenskubraut teaching cards SPA (`/islenskubraut/`)
  - Express backend (`server/`) for Claude API proxy and PDF generation
  - Shared component library (`packages/shared/`)

## 9. Deployment Notes

### Monorepo Structure

```
kvenno-app/
├── apps/
│   ├── landing/          # Front page + chemistry page and year pages (React SPA)
│   ├── islenskubraut/    # Icelandic language teaching cards (React SPA)
│   ├── lab-reports/      # AI-powered lab report grading (React SPA)
│   └── games/            # 39 chemistry games (single-file HTML, except the 3 Three.js ones)
│       ├── 1-ar/         # 12 games for year 1
│       ├── 2-ar/         # 9 games for year 2
│       └── 3-ar/         # 22 games for year 3
├── packages/
│   └── shared/           # Shared components, hooks, utils, types, i18n
├── server/               # Express backend (Claude AI proxy + PDF generation)
├── scripts/              # Build and deploy scripts
├── docs/                 # Documentation
├── media/                # Favicons and brand assets
└── dist/                 # Build output (gitignored)
```

### Deployment Workflow

```bash
# Deploy the newest main to production (pull, pnpm install, pnpm build, rsync, restart backend)
./scripts/deploy.sh
```

The build script (`scripts/build-all.mjs`) orchestrates all builds:

1. Builds the landing page SPA
2. Builds all 43 games (self-contained HTML, except the three Three.js games)
3. Builds lab-reports twice (for 2-ar and 3-ar paths)
4. Builds islenskubraut SPA
5. Copies media assets

### Server Directory Structure (dist/)

```
dist/
├── index.html                         # Front page SPA
├── assets/                            # Landing JS/CSS
├── media/                             # Favicons
├── efnafraedi/
│   ├── index.html                     # Chemistry hub (SPA fallback)
│   ├── 1-ar/
│   │   ├── index.html                 # Year 1 hub (SPA fallback)
│   │   └── games/*.html               # Self-contained games
│   ├── 2-ar/
│   │   ├── index.html
│   │   ├── games/...
│   │   └── lab-reports/               # SPA with assets/
│   ├── 3-ar/
│   │   ├── index.html
│   │   ├── games/...
│   │   └── lab-reports/
│   ├── val/index.html
│   └── f-bekkir/index.html
└── islenskubraut/
    ├── index.html                     # Islenskubraut SPA
    └── assets/
```

### Server Setup (nginx)

- All static files served from `/var/www/kvenno.app/`
- Express backend proxied at `/api/` (port 8000)
- SPA fallback routes configured per app
- HTTPS enforced via nginx
- Legacy URLs (`/1-ar/`, `/2-ar/`, etc.) redirect to `/efnafraedi/...`

### Environment Variables:

```bash
# Frontend (.env in repo root)
VITE_AZURE_CLIENT_ID=your-client-id
VITE_AZURE_TENANT_ID=your-tenant-id

# Backend (server/.env on server only)
CLAUDE_API_KEY=sk-ant-api-key-here
PORT=8000
NODE_ENV=production
AZURE_TENANT_ID=your-tenant-id
AZURE_CLIENT_ID=your-client-id
LAB_REPORTS_TEACHERS=teacher1@kvenno.is,teacher2@kvenno.is
```

## 10. Development Workflow

All development happens in the unified `kvenno-app` monorepo:

```bash
pnpm install              # Install all dependencies
pnpm dev:landing          # Dev server for landing page
pnpm dev:lab-reports      # Dev server for lab reports
pnpm dev:islenskubraut    # Dev server for islenskubraut
pnpm dev:games            # Dev servers for all games
pnpm type-check           # TypeScript check across all packages
pnpm lint                 # ESLint check
pnpm test                 # Run unit tests (vitest)
pnpm test:e2e             # Run E2E tests (Playwright)
```

### Development Guidelines:

1. **Reference design system**: Use #f36b22, consistent button styles from Tailwind preset
2. **Use shared components**: Import Header, Breadcrumbs, Footer from `packages/shared/`
3. **Test navigation**: Make sure links and breadcrumbs work correctly
4. **Responsive**: Test on mobile sizes
5. **Language**: every game is in Icelandic only (Siggi's ruling, 2026-12-24). There is no
   language switcher and no translation hook; write a game's Icelandic where it is shown. See
   section 16.

## 11. Icelandic Language

All user-facing text must be in Icelandic:

- "Heim" not "Home"
- "Til baka" not "Back"
- "Verkfæri" not "Tools"
- Consistent terminology across all apps

## 12. Authentication & Access Control

Authentication is handled by Azure AD (Microsoft Entra ID) via MSAL.js. See Section 2 above for full details and `docs/azure-ad-setup.md` for implementation guide.

**Protected apps**: Lab Reports
**Authentication method**: Azure AD redirect flow with @kvenno.is school accounts
**Role system**: decided on the server, from `LAB_REPORTS_TEACHERS` in `server/.env`

## 13. Shared Hooks

The `packages/shared/hooks/` directory provides reusable hooks used across all games and apps:

- **`useGameProgress`** - Tracks game state (score, attempts, current question) with localStorage persistence
- **`useAccessibility`** - Accessibility features (reduced motion, font size, high contrast preferences). _No game imports it since 2026-12-26, when Hliðrun jafnvægis's settings panel was removed._
- **`useProgress`** - Generic progress tracking hook

Graphics/animation hooks (in `packages/shared/components/`):

- **`useScorePopups`** - Manages queue of floating "+N" score popups (max 5 concurrent, oldest evicted). _No game imports it as of Aug 2026 — dormant since the April restructure, like the rest of the `AnimatedCounter`/`ScorePopup`/`StreakCounter` family. Still present in `packages/shared/`; retire-or-keep is undecided._

All hooks have unit tests in `packages/shared/hooks/__tests__/`.

## 14. Game Architecture (Refactored)

Games in `apps/games/` that have been refactored follow this structure:

```
apps/games/{year}/{game-name}/src/
├── App.tsx              # Main game component
├── main.tsx             # Entry point
├── i18n.ts              # Game-specific translations (IS/EN/PL)
├── components/          # UI components
├── data/                # Game data (questions, reactions, etc.)
├── utils/               # Game logic and helpers
└── __tests__/           # Unit tests
```

Refactored games include: `hess-law`, `kinetics`, `redox-reactions`, and others. Data and utility logic are extracted from monolithic components into separate `data/` and `utils/` directories for testability.

### Graphics & Animation Integration

The February 2026 graphics system (`AnimatedBackground`, `ParticleCelebration` +
`useParticleCelebration`, `SoundToggle` + `useGameSounds`) was rolled into all 17 games, then
stripped from every game by the April 2026 pedagogical restructure — celebration, ambient
background motion, and sound effects were judged to distract from the teach-before-test flow.
Those components were deleted from `packages/shared/` in August 2026 once they had zero importers.

What remains in games:

- **`game-card`** CSS class — Applied to level selection buttons for spring hover/press microinteractions
- **`ParticleSimulation`** — Physics particle visualization used as a _teaching_ visual (not celebration)

Zero external animation libraries — all motion is CSS keyframes and Canvas 2D.

## 15. CI/CD Pipeline

### Continuous Integration (`.github/workflows/ci.yml`)

5 parallel jobs on every push/PR to `main`:

1. **Lint & Type Check** - ESLint + TypeScript `tsc --noEmit`
2. **Unit Tests** - Vitest with coverage reporting (967 tests across 55 files, measured 2026-08-17)
3. **Server Tests** - Vitest for Express backend (46 tests across 2 files, measured 2026-08-17)
4. **Build** - Full production build to `dist/`
5. **E2E Tests** - Playwright (chromium + firefox), runs after build, split over six machines
   (`E2E Tests, part 1 of 6` and on); the job named `E2E Tests` is green only when all six are

### Deployment

There is no deploy workflow. `.github/workflows/deploy.yml` was removed 2026-09-19 after
100 runs and 0 successes — its four secrets were never created, so every run died at the
`ssh-keyscan` step. `./scripts/deploy.sh` is the deploy path, and always was the only one
used. See `docs/DEPLOYMENT.md` § Automated for what a replacement would have to solve.

## 16. Language

**Every game is in Icelandic only** (Siggi's ruling, 2026-12-24: "Remove it: Icelandic only").
Until then nine games kept a language switcher with English and Polish text, and before
2026-09-19 twenty did, most of them translating little or nothing.

- **No switcher and no translation hook.** The shared `LanguageSwitcher`, `useGameI18n` and
  `useI18n` are removed, with the three translation files that stood in `packages/shared/i18n/`.
  A game's Icelandic is written where it is shown.
- **Held by a test.** `packages/shared/i18n/__tests__/switcher-earns-its-place.test.ts` reads
  every game from disk and fails on a switcher, a translation hook, a `src/i18n.ts`, a page that
  does not declare `lang="is"`, or anything that reads the language a browser saved earlier
  (`kvenno-language`).
- **Terms.** `packages/shared/i18n/ordabok.md` governs the chemistry terms.
- **History.** `docs/i18n-coverage.md` records the translation wiring as it was measured.

Íslenskubraut's glosses in students' own languages (`Á þínu máli`) are a different thing: content
of that app, in `content/islenskubraut/glossur/`.

## 17. Testing Strategy

- **Unit tests**: Vitest for all packages and apps
- **E2E tests**: Playwright for integration testing (chromium + firefox)
- **Server tests**: Vitest + supertest for Express API testing
- **Coverage**: 1013 total tests (967 unit + 46 server), measured 2026-08-17
- **Bundle analysis**: See `docs/bundle-sizes.md` for per-game bundle size tracking

---

## Quick Reference

**Primary Color**: #f36b22  
**Max Width**: 1200px  
**Header Height**: 64px (`h-16`; 56px / `h-14` for the game variant)  
**Button Radius**: 8px

**Key Links**:

- Home: `/`
- Chemistry Track: `/efnafraedi/`
- 1st Year: `/efnafraedi/1-ar/`
- 2nd Year: `/efnafraedi/2-ar/`
- 3rd Year: `/efnafraedi/3-ar/`
- Games hubs: `/efnafraedi/{1-ar,2-ar,3-ar}/games/` (landing SPA — the only link from a year hub to any game)
- Electives: `/efnafraedi/val/`
- Islenskubraut: `/islenskubraut/`
- MSAL redirect target: `/auth/callback` (served by nginx; see `docs/azure-ad-setup.md`)

---

_Last updated: 2026-08-17 (mixed vintage — this file is amended in place, so sections carry different
dates. The backend-setup and header sections predate the TypeScript backend and the shared `Header`
component and are marked superseded above; `docs/DEPLOYMENT.md` and
`packages/shared/components/Header.tsx` are current for those.)_
_Maintainer: Sigurður E. Vilhelmsson, Kvennaskólinn í Reykjavík_
