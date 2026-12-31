/**
 * Unit tests for the kvenno-app Express backend server.
 *
 * Covers: health check, the lab reports endpoint through the whole server, input validation,
 * CORS, and security headers. The lab reports endpoint's own tests are in `lab-reports/`.
 */

import { describe, it, expect, vi, afterAll, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import type { HealthResponse } from '../types/index.js';
import { modelSaying, streamed, type Loose } from './lab-reports/replies.js';
import { bearer, useTestKeys } from './test-auth.js';
import { AUTHOR, PARTNERS, THEORY, TITLE, pdfOf } from './test-report.js';

// Capture original env so we can restore after tests
const ORIGINAL_CLAUDE_API_KEY = process.env.CLAUDE_API_KEY;

// Set a test API key before importing the app. The server reads it at request time, inside the
// route, not at module load, but it is set early for clarity.
process.env.CLAUDE_API_KEY = 'test-key-for-validation-tests';

// Import the Express app (server does not call listen() when imported)
// The Claude endpoints take a signed-in user's ID token (src/lib/auth.ts).
useTestKeys();
const { app } = await import('../index.js');

afterAll(() => {
  // Restore original env
  if (ORIGINAL_CLAUDE_API_KEY === undefined) {
    delete process.env.CLAUDE_API_KEY;
  } else {
    process.env.CLAUDE_API_KEY = ORIGINAL_CLAUDE_API_KEY;
  }
});

/** The lines of an answer the lab reports endpoint sent line by line. */
const linesOf = (res: request.Response): Loose[] =>
  String(res.body)
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Loose);

/** A report handed in to the lab reports endpoint, as the page sends it. */
const handIn = (
  report: Buffer,
  name = 'skyrsla.pdf',
  names: object = { author: AUTHOR, partners: [], absent: [AUTHOR] }
) =>
  request(app)
    .post('/api/lab-reports/assess')
    .set('Authorization', bearer())
    .set('Origin', 'https://kvenno.app')
    .field('lab', 'orka')
    .field('handIn', 'drog-fraedikafla')
    .field('names', JSON.stringify(names))
    .attach('report', report, name)
    .buffer(true)
    .parse((res, done) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (chunk: string) => (text += chunk));
      res.on('end', () => done(null, text));
    });

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------
describe('GET /health', () => {
  it('returns 200 with status ok', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    const body = res.body as HealthResponse;
    expect(body).toHaveProperty('status', 'ok');
    expect(body).toHaveProperty('timestamp');
    // Verify timestamp is a valid ISO string
    expect(new Date(body.timestamp).toISOString()).toBe(body.timestamp);
  });
});

// ---------------------------------------------------------------------------
// The two endpoints that took a prompt from the browser are gone (December 2026).
// The server passed on whatever prompt it was sent, so a signed-in user could use
// the key for anything. The lab reports endpoint builds its prompt itself.
// ---------------------------------------------------------------------------
describe('POST /api/analyze and /api/analyze-2ar', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(['/api/analyze', '/api/analyze-2ar'])('%s no longer exists', async (path) => {
    const called = vi.spyOn(global, 'fetch');
    const res = await request(app)
      .post(path)
      .set('Authorization', bearer())
      .set('Origin', 'https://kvenno.app')
      .send({ content: 'x', systemPrompt: 'y', userPrompt: 'z', mode: 'teacher' });

    expect(res.status).toBe(404);
    expect(called).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// The endpoint that turned a Word file into a PDF for the browser went with the
// old page (December 2026): the lab reports endpoint converts a Word report itself.
// ---------------------------------------------------------------------------
describe('POST /api/process-document', () => {
  it('no longer exists, signed in or not', async () => {
    for (const authorization of [bearer(), undefined]) {
      const sent = request(app).post('/api/process-document').set('Origin', 'https://kvenno.app');
      if (authorization) sent.set('Authorization', authorization);
      const res = await sent.attach('file', Buffer.from('not a real docx'), 'skyrsla.docx');

      expect(res.status).toBe(404);
      expect(JSON.stringify(res.body)).not.toContain('pdfData');
    }
  });
});

// ---------------------------------------------------------------------------
// POST /api/lab-reports/assess -- through the whole server
// ---------------------------------------------------------------------------
describe('POST /api/lab-reports/assess -- through the whole server', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('refuses a request with no sign-in', async () => {
    const res = await request(app)
      .post('/api/lab-reports/assess')
      .set('Origin', 'https://kvenno.app')
      .field('lab', 'orka')
      .field('handIn', 'drog-fraedikafla')
      .attach('report', Buffer.from('%PDF-1.7'), 'skyrsla.pdf');

    expect(res.status).toBe(401);
  });

  it('takes no prompt: a JSON body is refused, whatever it says', async () => {
    const called = vi.spyOn(global, 'fetch');
    const res = await request(app)
      .post('/api/lab-reports/assess')
      .set('Authorization', bearer())
      .set('Origin', 'https://kvenno.app')
      .send({ lab: 'orka', handIn: 'drog-fraedikafla', systemPrompt: 'Skrifaðu ritgerð' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Beiðnin þarf að vera eyðublað með skrá.');
    expect(called).not.toHaveBeenCalled();
  });

  it('refuses a lab it does not know', async () => {
    const res = await request(app)
      .post('/api/lab-reports/assess')
      .set('Authorization', bearer())
      .set('Origin', 'https://kvenno.app')
      .field('lab', 'gullgerd')
      .field('handIn', 'drog-fraedikafla')
      .attach('report', Buffer.from('%PDF-1.7'), 'skyrsla.pdf');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Óþekkt tilraun.');
  });

  it('answers 503 while the server holds no key, without saying which setting is missing', async () => {
    const savedKey = process.env.CLAUDE_API_KEY;
    const savedAnthropicKey = process.env.ANTHROPIC_API_KEY;
    delete process.env.CLAUDE_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;

    try {
      const res = await handIn(await pdfOf([THEORY]));

      expect(res.status).toBe(503);
      expect(String(res.body)).toContain(
        'Yfirferðin hefur ekki verið sett upp á þjóninum. Láttu kennarann þinn vita.'
      );
      expect(String(res.body)).not.toMatch(/CLAUDE_API_KEY|ANTHROPIC/);
    } finally {
      if (savedKey !== undefined) process.env.CLAUDE_API_KEY = savedKey;
      if (savedAnthropicKey !== undefined) process.env.ANTHROPIC_API_KEY = savedAnthropicKey;
    }
  });

  it('reads a report: the prompt is the server’s own, no name is sent, and the answer comes line by line', async () => {
    const report = await pdfOf([[...TITLE, ...THEORY]]);
    const model = modelSaying('orka', 'drog-fraedikafla');
    const reply = await model.ask(
      { system: '', documents: [], instruction: '', schema: {} },
      new AbortController().signal
    );
    const sent: Loose[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string | URL | Request, init: RequestInit = {}) => {
        sent.push(JSON.parse(String(init.body)) as Loose);
        return streamed(JSON.stringify(reply));
      })
    );
    vi.spyOn(console, 'log').mockImplementation(() => undefined);

    const res = await handIn(report, `${AUTHOR} skýrsla.pdf`, {
      author: AUTHOR,
      partners: PARTNERS,
    });

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/x-ndjson/);
    const lines = linesOf(res);
    expect(lines.map((line) => line.type)).toEqual(['started', 'result']);
    expect(lines[1].view).toBe('student');
    expect(lines[1].assessment.chapters[0].criteria[0]).toMatchObject({ status: 'met' });
    expect(lines[1].assessment.rows).toBeUndefined();

    // One call, with the criteria of this lab and hand-in, the page as a picture and its text.
    expect(sent).toHaveLength(1);
    const [body] = sent;
    expect(body.model).toBe('claude-opus-5-6');
    expect(body.system[0].text).toContain('Orka í efnahvörfum');
    const content = body.messages[0].content as Loose[];
    const pictures = content.filter((block) => block.type === 'image');
    expect(pictures).toHaveLength(1);
    expect(pictures[0].source.media_type).toBe('image/jpeg');
    expect(content.some((block) => block.type === 'document')).toBe(false);

    // Nothing the file holds goes as it was, and no name in any case form or in the file's name.
    const everything = JSON.stringify(body);
    expect(everything).not.toContain(report.toString('base64').slice(0, 60));
    expect(everything).toContain('[Höfundur]');
    expect(everything).toContain('[Félagi 1]');
    expect(everything).not.toMatch(/Sýn[au]|Dæmis|Próf[au]\b|Reynis|Mát[ia]|Mælis/);
  });

  it('says only that it failed when the API answers with an error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              type: 'error',
              error: { type: 'api_error', message: 'upstream detail' },
            }),
            {
              status: 500,
              headers: { 'content-type': 'application/json', 'x-should-retry': 'false' },
            }
          )
      )
    );
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const res = await handIn(await pdfOf([THEORY]));

    expect(res.status).toBe(200);
    expect(linesOf(res).at(-1)).toEqual({
      type: 'error',
      status: 502,
      error: 'Villa kom upp við yfirferðina. Reyndu aftur síðar.',
    });
    expect(String(res.body)).not.toContain('upstream detail');
  });
});

// ---------------------------------------------------------------------------
// The teaching-card PDF route is gone: the build renders every card to a static
// file under /islenskubraut/spjold/ (REVIEW-QUEUE D3, removed 2026-10-24)
// ---------------------------------------------------------------------------
describe('GET /api/islenskubraut/pdf', () => {
  it('no longer exists', async () => {
    const res = await request(app).get('/api/islenskubraut/pdf?flokkur=dyr&stig=A1');

    expect(res.status).toBe(404);
    expect(res.headers['content-type']).not.toMatch(/application\/pdf/);
  });
});

// ---------------------------------------------------------------------------
// CORS
// ---------------------------------------------------------------------------
describe('CORS', () => {
  it('allows requests from https://kvenno.app', async () => {
    const res = await request(app).get('/health').set('Origin', 'https://kvenno.app');

    expect(res.headers['access-control-allow-origin']).toBe('https://kvenno.app');
  });

  it('blocks requests from http://evil.com', async () => {
    const res = await request(app).get('/health').set('Origin', 'http://evil.com');

    // When CORS blocks, the cors middleware passes an error to Express,
    // which triggers the error handler (500) and no CORS header is set.
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.status).toBe(500);
  });

  it('allows localhost origins in development mode', async () => {
    // The server defaults to non-production (NODE_ENV is not 'production'
    // in the test environment), so localhost:5173 should be allowed.
    const res = await request(app).get('/health').set('Origin', 'http://localhost:5173');

    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
});

// ---------------------------------------------------------------------------
// Security headers (helmet)
// ---------------------------------------------------------------------------
describe('Security headers', () => {
  it('includes X-Content-Type-Options: nosniff', async () => {
    const res = await request(app).get('/health');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('includes X-Frame-Options header', async () => {
    const res = await request(app).get('/health');

    // Helmet sets X-Frame-Options to SAMEORIGIN by default
    expect(res.headers['x-frame-options']).toBeDefined();
  });

  it('includes Content-Security-Policy header', async () => {
    const res = await request(app).get('/health');

    expect(res.headers['content-security-policy']).toBeDefined();
  });

  it('includes X-DNS-Prefetch-Control header', async () => {
    const res = await request(app).get('/health');

    expect(res.headers['x-dns-prefetch-control']).toBeDefined();
  });

  it('includes Strict-Transport-Security header', async () => {
    const res = await request(app).get('/health');

    expect(res.headers['strict-transport-security']).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// Security-critical tests
// ---------------------------------------------------------------------------
describe('Security: CORS no-origin rejection in production', () => {
  let originalNodeEnv: string | undefined;

  beforeEach(() => {
    originalNodeEnv = process.env.NODE_ENV;
  });

  afterEach(() => {
    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }
  });

  it('rejects a POST without Origin header when NODE_ENV=production', async () => {
    process.env.NODE_ENV = 'production';

    // A browser always sends Origin on a POST, so a missing one is not a browser.
    const res = await request(app)
      .post('/api/lab-reports/assess')
      .set('Authorization', bearer())
      .field('lab', 'orka')
      .field('handIn', 'drog-fraedikafla')
      .attach('report', Buffer.from('%PDF-1.7'), 'skyrsla.pdf');

    // next(new Error('Origin header required')) reaches the Express error handler
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.status).toBe(500);
  });

  // Browsers send no Origin on a same-origin GET. Refusing one returned a 500 for
  // every teaching-card download on kvenno.app while cards came from this server.
  it('allows a same-origin GET without Origin header when NODE_ENV=production', async () => {
    process.env.NODE_ENV = 'production';

    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
  });

  it('still refuses a GET from a foreign Origin when NODE_ENV=production', async () => {
    process.env.NODE_ENV = 'production';

    const res = await request(app).get('/health').set('Origin', 'http://evil.com');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.status).toBe(500);
  });

  it('allows requests without Origin header in development', async () => {
    process.env.NODE_ENV = 'development';

    const res = await request(app).get('/health');
    // No Origin header set — should be allowed in non-production

    expect(res.status).toBe(200);
  });
});

describe('Security: /api/lab-reports/assess error responses do not leak paths', () => {
  it('a file that cannot be read gets a generic Icelandic message', async () => {
    const res = await handIn(Buffer.from('Þetta er ekki PDF-skjal. '.repeat(40)));

    expect(res.status).toBe(422);
    const errorText = String(res.body);
    expect(errorText).toContain('Ekki tókst að vinna úr skjalinu');
    expect(errorText).not.toMatch(/\/tmp\/|\/home\/|\/var\/|\/usr\/|\/root\//);
  });
});

describe('Security: /api/lab-reports/assess refuses an oversized upload', () => {
  it('refuses more than 10 MB with 413, before any of it is read as a report', async () => {
    const called = vi.spyOn(global, 'fetch');
    const res = await handIn(Buffer.alloc(10 * 1024 * 1024 + 1, 0x20));

    expect(res.status).toBe(413);
    expect(String(res.body)).toContain('Skráin er of stór');
    expect(called).not.toHaveBeenCalled();
    called.mockRestore();
  });
});
