/**
 * Rate limiting tests for the kvenno-app Express backend server.
 *
 * The server uses express-rate-limit with per-endpoint configuration:
 * - /api/process-document: 20 requests per 60s for each address (documentLimiter)
 * - /api/lab-reports/assess: 120 per 60s for each address before the sign-in is checked, then for
 *   each signed-in user 6 per minute and 30 per day (a teacher: 30 and 600). Only a request that
 *   reaches the model is counted. Those limits are tested with the route, in
 *   `lab-reports/route.test.ts`; here they are seen through the whole server.
 */

import { describe, it, expect } from 'vitest';
import request from 'supertest';

import { bearer, idToken, useTestKeys } from './test-auth.js';

// Set test API key before importing app
process.env.CLAUDE_API_KEY = 'test-key-for-rate-limit-tests';
delete process.env.LAB_REPORTS_TEACHERS;

// Import the Express app (server does not call listen() when imported)
// The Claude endpoints take a signed-in user's ID token (src/lib/auth.ts).
useTestKeys();
const { app } = await import('../index.js');

/** A hand-in the endpoint refuses once it has read the form, so nothing reaches the model. */
const refusedHandIn = (authorization = bearer()) =>
  request(app)
    .post('/api/lab-reports/assess')
    .set('Authorization', authorization)
    .set('Origin', 'https://kvenno.app')
    .field('lab', 'orka')
    .field('handIn', 'drog-fraedikafla')
    .attach('report', Buffer.from('minnispunktar'), 'skyrsla.txt');

// ---------------------------------------------------------------------------
// Rate limit headers are present in responses
// ---------------------------------------------------------------------------
describe('Rate limiting: standard headers', () => {
  it('includes RateLimit-Limit header on /api/process-document', async () => {
    const res = await request(app)
      .post('/api/process-document')
      .set('Authorization', bearer())
      .set('Origin', 'https://kvenno.app');

    // The server uses standardHeaders: true, which sends RateLimit-* headers
    // (draft-6 standard: RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset)
    // or the older X-RateLimit-* headers depending on the express-rate-limit version.
    const hasStandardHeaders =
      res.headers['ratelimit-limit'] !== undefined ||
      res.headers['x-ratelimit-limit'] !== undefined;

    expect(hasStandardHeaders).toBe(true);
  });

  it('includes RateLimit-Remaining header on /api/process-document', async () => {
    const res = await request(app)
      .post('/api/process-document')
      .set('Authorization', bearer())
      .set('Origin', 'https://kvenno.app');

    const hasRemainingHeader =
      res.headers['ratelimit-remaining'] !== undefined ||
      res.headers['x-ratelimit-remaining'] !== undefined;

    expect(hasRemainingHeader).toBe(true);
  });

  it('tells a signed-in user how many reports a minute they have, on /api/lab-reports/assess', async () => {
    const res = await refusedHandIn();

    expect(res.status).toBe(400);
    expect(res.headers['ratelimit-limit']).toBe('6');
    expect(res.headers['ratelimit-remaining']).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// Different endpoints have different limits
// ---------------------------------------------------------------------------
describe('Rate limiting: per-endpoint configuration', () => {
  it('/api/lab-reports/assess has a stricter limit than /api/process-document', async () => {
    const assessRes = await refusedHandIn();
    const documentRes = await request(app)
      .post('/api/process-document')
      .set('Authorization', bearer())
      .set('Origin', 'https://kvenno.app');

    // A student's six reports a minute against twenty conversions for an address.
    expect(Number(assessRes.headers['ratelimit-limit'])).toBe(6);
    expect(Number(documentRes.headers['ratelimit-limit'])).toBe(20);
  });
});

// ---------------------------------------------------------------------------
// The lab reports limit is each user's own, and a refused request is not counted
// ---------------------------------------------------------------------------
describe('Rate limiting: /api/lab-reports/assess', () => {
  const user = (n: number) =>
    `Bearer ${idToken({ oid: `22222222-0000-4000-8000-${String(n).padStart(12, '0')}` })}`;

  it('does not count a request it refused, so a wrong file uses up none of a student’s tries', async () => {
    const statuses: number[] = [];
    const remaining: string[] = [];
    for (let sent = 0; sent < 12; sent += 1) {
      const res = await refusedHandIn(user(1));
      statuses.push(res.status);
      remaining.push(res.headers['ratelimit-remaining']);
    }

    expect(statuses).toEqual(Array(12).fill(400));
    // Each request is counted while it is looked at and taken off the count once refused.
    expect(new Set(remaining)).toEqual(new Set(['5']));
  });

  it('refuses before the form is read once an address has sent 120 requests in a minute', async () => {
    // Before the sign-in is checked, so an unsigned flood is stopped too. The address is reserved
    // for documentation and appears nowhere else in these tests.
    const send = () =>
      request(app)
        .post('/api/lab-reports/assess')
        .set('Origin', 'https://kvenno.app')
        .set('X-Forwarded-For', '192.0.2.77')
        .send({});

    const statuses = await Promise.all(Array.from({ length: 121 }, send));
    const counts = statuses.reduce<Record<number, number>>((seen, res) => {
      seen[res.status] = (seen[res.status] ?? 0) + 1;
      return seen;
    }, {});
    expect(counts).toEqual({ 401: 120, 429: 1 });
    const limited = statuses.find((res) => res.status === 429)!;
    expect(limited.body.error).toContain('Of margar');
  });
});

// ---------------------------------------------------------------------------
// Rate limiter blocks requests exceeding the limit (returns 429)
// ---------------------------------------------------------------------------
describe('Rate limiting: blocks excessive requests', () => {
  it('returns 429 with an Icelandic JSON error after the document limit', async () => {
    // The documentLimiter allows 20 requests per 60s window for an address.
    const send = () =>
      request(app)
        .post('/api/process-document')
        .set('Authorization', bearer())
        .set('Origin', 'https://kvenno.app')
        .set('X-Forwarded-For', '192.0.2.30');

    const responses = [];
    for (let sent = 0; sent < 22; sent += 1) responses.push(await send());

    const rateLimited = responses.filter((res) => res.status === 429);
    expect(rateLimited).toHaveLength(2);
    // Server configured with Icelandic message:
    // "Of margar beiðnir - reyndu aftur eftir smástund"
    expect(rateLimited[0].body).toEqual({
      error: 'Of margar beiðnir - reyndu aftur eftir smástund',
    });
  });
});

// ---------------------------------------------------------------------------
// Each client gets its own bucket behind nginx (trust proxy)
// ---------------------------------------------------------------------------
describe('Rate limiting: one bucket per client behind nginx', () => {
  // nginx appends the client's address to X-Forwarded-For. Without
  // `trust proxy` every request counted against 127.0.0.1, so one busy
  // client used up the limit for everybody. The addresses here are
  // reserved for documentation and appear nowhere else in these tests.
  const send = (clientIp: string) =>
    request(app)
      .post('/api/process-document')
      .set('Authorization', bearer())
      .set('Origin', 'https://kvenno.app')
      .set('X-Forwarded-For', clientIp);
  // No file is sent, so each request is refused after the limiter has counted it and nothing is
  // converted.

  it('limits a client without limiting the next one', async () => {
    const first: number[] = [];
    for (let i = 0; i < 21; i++) {
      first.push((await send('192.0.2.10')).status);
    }
    expect(first.slice(0, 20)).not.toContain(429);
    expect(first[20]).toBe(429);

    expect((await send('192.0.2.20')).status).not.toBe(429);
  });
});
