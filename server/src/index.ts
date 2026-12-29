/**
 * Express.js backend server for kvenno.app
 * Handles the one API endpoint for lab reports (see lab-reports/route.ts)
 * Compatible with Ubuntu 24.04 + nginx
 */

import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { labReportsRouter } from './lab-reports/route.js';
import type { HealthResponse, ErrorResponse } from './types/index.js';

const app: ReturnType<typeof express> = express();

const PORT = Number(process.env.PORT) || 8000;

// The server listens on 127.0.0.1 only (see app.listen below), so every request
// comes through nginx, which appends the client's address to X-Forwarded-For.
// Trusting that one hop gives req.ip the client's address. Without it every
// request came from 127.0.0.1, so each rate limit was one bucket shared by all
// users, and express-rate-limit logged ERR_ERL_UNEXPECTED_X_FORWARDED_FOR.
app.set('trust proxy', 1);

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
      },
    },
  })
);

// CORS configuration - localhost origins only in development
const allowedOrigins: (string | undefined)[] = [
  'https://kvenno.app',
  'https://www.kvenno.app',
  process.env.FRONTEND_URL,
];
if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.push('http://localhost:5173', 'http://localhost:5174', 'http://localhost:4173');
}
const filteredOrigins = allowedOrigins.filter((o): o is string => Boolean(o));

// In production, refuse a request with no Origin header to deter non-browser
// clients — but only where a browser would have sent one. Browsers send Origin
// on every cross-origin request and on same-origin requests other than GET and
// HEAD (the Fetch standard's "serializing a request origin"). The Íslenskubraut
// download button, while cards came from this server, was a same-origin GET with
// none: refusing every origin-less request answered each download with a 500.
const ORIGINLESS_METHODS = new Set(['GET', 'HEAD']);
app.use((req: Request, _res: Response, next: NextFunction) => {
  if (
    process.env.NODE_ENV === 'production' &&
    !req.headers.origin &&
    !ORIGINLESS_METHODS.has(req.method)
  ) {
    return next(new Error('Origin header required'));
  }
  next();
});

app.use(
  cors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void
    ) => {
      // An absent Origin was already judged above; there is nothing for CORS to check.
      if (!origin) {
        return callback(null, true);
      }

      if (filteredOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

// Request bodies are never compressed: browsers do not compress what they send.
// Decoding one anyway puts Node's Brotli decoder within reach of anyone on the
// internet, and that decoder had an out-of-bounds write (CVE-2026-111497,
// "Node2Shell", fixed in Node 22.23.4 / 24.22.1 / 26.12.1) that Express 5's body
// parsers reach through `Content-Encoding: br`. So a compressed body is refused
// before anything reads it.
app.use((req: Request, res: Response<ErrorResponse>, next: NextFunction) => {
  const encoding = req.headers['content-encoding'];
  if (encoding && encoding.trim().toLowerCase() !== 'identity') {
    return res.status(415).json({ error: 'Þjappaðar beiðnir eru ekki studdar.' });
  }
  next();
});

// No JSON or URL-encoded body parser: since December 2026 the one endpoint that takes a body takes
// a form with a file, which it reads itself. Until then two endpoints took prompts as JSON, and
// their parser read up to 15 MB from anyone before the sign-in was checked.

// Health check endpoint
app.get('/health', (_req: Request, res: Response<HealthResponse>) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// One hand-in of one lab, read against that lab's criteria (see lab-reports/route.ts). It
// replaced /api/analyze and /api/analyze-2ar in December 2026. Those took the whole prompt from
// the browser, so any signed-in user could put the server's Claude key to any use. With them
// went /api/process-document, which turned a Word file into a PDF for the browser to read: the
// endpoint converts a Word report itself.
app.use('/api/lab-reports', labReportsRouter());

// Error handler
app.use((err: Error, _req: Request, res: Response<ErrorResponse>, _next: NextFunction) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Villa kom upp á þjóninum. Reyndu aftur síðar.' });
});

// Export app for testing
export { app };

// Only start server when run directly (not when imported for testing)
import { pathToFileURL } from 'node:url';
const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`Backend API running on http://127.0.0.1:${PORT}`);
    if (!process.env.AZURE_TENANT_ID?.trim() || !process.env.AZURE_CLIENT_ID?.trim()) {
      console.error(
        '[auth] AZURE_TENANT_ID and AZURE_CLIENT_ID are not set: the lab-report endpoint will answer 503'
      );
    }
    if (process.env.NODE_ENV !== 'production') {
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`Allowed origins: ${filteredOrigins.join(', ')}`);
    }
  });
}
