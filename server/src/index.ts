/**
 * Express.js backend server for kvenno.app
 * Handles the API endpoints for lab reports
 * Compatible with Ubuntu 24.04 + nginx
 */

import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import { IncomingForm, type File } from 'formidable';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { unlink, readFile, rename } from 'fs/promises';
import path from 'path';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { requireLogin } from './lib/auth.js';
import { converterEnv, convertDocxToPdf, isLibreOfficeAvailable } from './lib/convert.js';
import { labReportsRouter } from './lab-reports/route.js';
import type {
  HealthResponse,
  ErrorResponse,
  PandocResult,
  ProcessDocumentResponse,
} from './types/index.js';

const execFileAsync = promisify(execFile);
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

// Rate limiter for the document conversion. The lab-report endpoint has its own, per user.
const documentLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Of margar beiðnir - reyndu aftur eftir smástund' },
});

// Request bodies are never compressed: browsers do not compress what they send.
// Decoding one anyway puts Node's Brotli decoder within reach of anyone on the
// internet, and that decoder had an out-of-bounds write (CVE-2026-111497,
// "Node2Shell", fixed in Node 22.23.4 / 24.22.1 / 26.12.1) that Express 5's body
// parsers reach through `Content-Encoding: br`. So a compressed body is refused
// before anything reads it.
app.use((req: Request, res: Response<ErrorResponse>, next: NextFunction) => {
  const encoding = req.headers['content-encoding'];
  if (encoding && encoding.trim().toLowerCase() !== 'identity') {
    return res.status(415).json({ error: 'Þjappaðar beiðnir eru ekki studdar' });
  }
  next();
});

// No JSON or URL-encoded body parser: since December 2026 every endpoint that takes a body takes
// a form with a file, which the endpoint reads itself. Until then two endpoints took prompts as
// JSON, and their parser read up to 15 MB from anyone before the sign-in was checked.

// Health check endpoint
app.get('/health', (_req: Request, res: Response<HealthResponse>) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * Check if pandoc is available
 */
async function isPandocAvailable(): Promise<boolean> {
  try {
    await execFileAsync('pandoc', ['--version'], { env: converterEnv() });
    return true;
  } catch {
    return false;
  }
}

/**
 * Process .docx file using pandoc (for equation extraction)
 */
async function processDocxWithPandoc(filePath: string): Promise<PandocResult> {
  try {
    // A timeout like LibreOffice's: without one, a crafted document could keep a
    // pandoc process running indefinitely, and anyone can upload one.
    const { stdout, stderr } = await execFileAsync(
      'pandoc',
      [filePath, '--from=docx', '--to=markdown', '--wrap=none'],
      { timeout: 30000, env: converterEnv() }
    );

    if (stderr && !stderr.includes('Warning')) {
      console.error('Pandoc stderr:', stderr);
    }

    const content = stdout;

    // Extract equations
    const equations: string[] = [];
    const inlineEquationPattern = /\$([^$]+)\$/g;
    const displayEquationPattern = /\$\$([^$]+)\$\$/g;

    let match: RegExpExecArray | null;
    while ((match = displayEquationPattern.exec(content)) !== null) {
      equations.push(match[1].trim());
    }
    while ((match = inlineEquationPattern.exec(content)) !== null) {
      if (!equations.includes(match[1].trim())) {
        equations.push(match[1].trim());
      }
    }

    return {
      content,
      format: 'markdown',
      equations,
    };
  } catch (error: unknown) {
    console.error('Pandoc processing error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to process document: ${message}`, { cause: error });
  }
}

/**
 * Parse multipart form data
 */
function parseForm(
  req: Request
): Promise<{ fields: Record<string, unknown>; files: Record<string, File | File[]> }> {
  return new Promise((resolve, reject) => {
    const form = new IncomingForm({
      maxFileSize: 10 * 1024 * 1024, // 10MB
      keepExtensions: true,
      allowEmptyFiles: false,
    });

    form.parse(req, (err, fields, files) => {
      if (err) {
        reject(err);
        return;
      }
      resolve({
        fields: fields as Record<string, unknown>,
        files: files as Record<string, File | File[]>,
      });
    });
  });
}

/**
 * API endpoint: Process .docx documents
 * Converts DOCX to PDF for consistent processing across all file types
 */
app.post(
  '/api/process-document',
  documentLimiter,
  requireLogin,
  async (req: Request, res: Response<ProcessDocumentResponse | ErrorResponse>) => {
    let docxPath: string | null = null;
    let pdfPath: string | null = null;

    try {
      // Check if LibreOffice is available
      const libreOfficeAvailable = await isLibreOfficeAvailable();
      if (!libreOfficeAvailable) {
        return res.status(500).json({
          error: 'Villa við vinnslu skjals',
        });
      }

      // Check if pandoc is available (for equation extraction)
      const pandocAvailable = await isPandocAvailable();
      if (!pandocAvailable) {
        console.warn('Pandoc not available - equation extraction will be skipped');
      }

      // Parse form data
      const { files } = await parseForm(req);
      const fileEntry = files.file;
      const file: File | undefined = Array.isArray(fileEntry) ? fileEntry[0] : fileEntry;

      if (!file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      docxPath = file.filepath;

      // Validate file extension from original filename
      const originalName = (file.originalFilename || '').toLowerCase();
      if (!originalName.endsWith('.docx')) {
        return res.status(400).json({ error: 'Only .docx files are supported' });
      }

      // Validate file size (10MB max, matching formidable config)
      if (file.size > 10 * 1024 * 1024) {
        return res.status(400).json({ error: 'File too large (max 10MB)' });
      }

      // Use random filename to prevent path traversal and injection
      const { randomBytes } = await import('crypto');
      const safeName = randomBytes(16).toString('hex');
      const safeDocxPath = path.join(path.dirname(docxPath), `${safeName}.docx`);
      await rename(docxPath, safeDocxPath);
      docxPath = safeDocxPath;

      console.log('[Document Processing] Starting DOCX -> PDF conversion (safe name):', safeName);

      // Extract equations from original DOCX using pandoc (best accuracy)
      let equations: string[] = [];
      if (pandocAvailable) {
        try {
          const pandocResult = await processDocxWithPandoc(docxPath);
          equations = pandocResult.equations;
          console.log('[Document Processing] Extracted equations:', equations.length);
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : 'Unknown error';
          console.error('[Document Processing] Equation extraction failed:', message);
          // Continue without equations - not critical
        }
      }

      // Convert DOCX to PDF using LibreOffice
      pdfPath = await convertDocxToPdf(docxPath);

      // Read PDF file as bytes
      const pdfBytes = await readFile(pdfPath);
      const pdfBase64 = pdfBytes.toString('base64');

      console.log('[Document Processing] PDF conversion complete:', {
        pdfSize: `${(pdfBytes.length / 1024).toFixed(2)} KB`,
        equations: equations.length,
      });

      // Clean up temporary files
      await unlink(docxPath);
      await unlink(pdfPath);
      docxPath = null;
      pdfPath = null;

      // Return PDF bytes for client processing
      return res.json({
        pdfData: pdfBase64,
        equations: equations,
        type: 'converted-pdf',
        format: 'pdf',
      });
    } catch (error: unknown) {
      console.error('Document processing error:', error);

      // Clean up files if they exist
      if (docxPath) {
        try {
          await unlink(docxPath);
        } catch {
          // Ignore cleanup errors
        }
      }
      if (pdfPath) {
        try {
          await unlink(pdfPath);
        } catch {
          // Ignore cleanup errors
        }
      }

      return res.status(500).json({
        error: 'Gat ekki unnið úr skjalinu. Vinsamlegast reyndu aftur.',
      });
    }
  }
);

// One hand-in of one lab, read against that lab's criteria (see lab-reports/route.ts). It
// replaced /api/analyze and /api/analyze-2ar in December 2026. Those took the whole prompt from
// the browser, so any signed-in user could put the server's Claude key to any use.
app.use('/api/lab-reports', labReportsRouter());

// Error handler
app.use((err: Error, _req: Request, res: Response<ErrorResponse>, _next: NextFunction) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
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
        '[auth] AZURE_TENANT_ID and AZURE_CLIENT_ID are not set: the lab-report endpoints will answer 503'
      );
    }
    if (process.env.NODE_ENV !== 'production') {
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`Allowed origins: ${filteredOrigins.join(', ')}`);
    }
  });
}
