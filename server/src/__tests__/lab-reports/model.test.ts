/**
 * The call to Claude, through the real SDK with the network stood in for: what is sent, and what
 * each way the API can answer becomes.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  askClaude,
  ModelError,
  modelConfigured,
  type ModelRequest,
} from '../../lab-reports/model.js';
import { streamed, type Loose } from './replies.js';

const request: ModelRequest = {
  system: 'Criteria: 1. Kaflinn er samfelldur texti.',
  documents: [
    { title: 'Drög að fræðikafla', pdf: Buffer.from('%PDF-1.7 drög') },
    { title: 'Lokaskýrsla', pdf: Buffer.from('%PDF-1.7 lokaskýrsla') },
  ],
  instruction: 'Judge „Lokaskýrsla“ against criteria 1 to 1.',
  schema: {
    type: 'object',
    properties: { verdicts: { type: 'array', items: { type: 'object' } } },
    required: ['verdicts'],
    additionalProperties: false,
  },
};
const reply = { verdicts: [{ n: 1, status: 'met', quote: 'Í efnahvörfum', comment: '' }] };

const failed = (status: number, type: string) =>
  new Response(JSON.stringify({ type: 'error', error: { type, message: 'upstream said no' } }), {
    status,
    // Tells the SDK not to wait and try again, which would only slow the test.
    headers: { 'content-type': 'application/json', 'x-should-retry': 'false' },
  });

type Sent = { url: string; headers: Headers; body: Loose };
let sent: Sent[];
let answer: () => Response | Promise<Response>;

beforeEach(() => {
  sent = [];
  answer = () => streamed(JSON.stringify(reply));
  process.env.CLAUDE_API_KEY = 'sk-ant-test-key';
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.LAB_REPORTS_MODEL;
  delete process.env.LAB_REPORTS_EFFORT;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL | Request, init: RequestInit = {}) => {
      (init.signal as AbortSignal | undefined)?.throwIfAborted();
      sent.push({
        url: String(url),
        headers: new Headers(init.headers),
        body: JSON.parse(String(init.body)),
      });
      return answer();
    })
  );
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** The key as the SDK sent it, under whichever header its version uses. */
const keySent = (request: Sent) =>
  `${request.headers.get('x-api-key') ?? ''} ${request.headers.get('authorization') ?? ''}`;

const kindOf = (promise: Promise<unknown>) =>
  promise.then(
    () => 'no error',
    (error: unknown) => (error instanceof ModelError ? error.kind : `other: ${String(error)}`)
  );
const ask = () => askClaude(request, new AbortController().signal);

describe('what is sent', () => {
  it('returns the reply, parsed', async () => {
    expect(await ask()).toEqual(reply);
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toContain('/v1/messages');
    expect(keySent(sent[0])).toContain('sk-ant-test-key');
  });

  it('asks Claude Opus 5.6 with adaptive thinking, a set effort and a schema for the reply', async () => {
    await ask();
    const { body } = sent[0];
    expect(body.model).toBe('claude-opus-5-6');
    expect(body.thinking).toEqual({ type: 'adaptive' });
    expect(body.output_config.effort).toBe('medium');
    expect(body.output_config.format).toEqual({ type: 'json_schema', schema: request.schema });
    expect(body.stream).toBe(true);
    expect(body.max_tokens).toBeGreaterThanOrEqual(16000);
  });

  it('sends nothing the current models refuse', async () => {
    await ask();
    const { body } = sent[0];
    for (const key of ['temperature', 'top_p', 'top_k', 'tool_choice', 'tools']) {
      expect(body, key).not.toHaveProperty(key);
    }
    expect(body.thinking).not.toHaveProperty('budget_tokens');
  });

  it('lets the server fall back to another model if this one declines', async () => {
    await ask();
    expect(sent[0].body.fallbacks).toBe('default');
    expect(sent[0].headers.get('anthropic-beta')).toContain('server-side-fallback-2026-07-01');
  });

  it('marks the criteria for caching, since a whole class shares them', async () => {
    await ask();
    expect(sent[0].body.system).toEqual([
      { type: 'text', text: request.system, cache_control: { type: 'ephemeral' } },
    ]);
  });

  it('attaches the documents in order, each titled with what it is, before the instruction', async () => {
    await ask();
    const [message] = sent[0].body.messages;
    expect(sent[0].body.messages).toHaveLength(1);
    expect(message.role).toBe('user');
    expect(message.content.map((block: { type: string }) => block.type)).toEqual([
      'document',
      'document',
      'text',
    ]);
    expect(message.content[0].title).toBe('Drög að fræðikafla');
    expect(message.content[1].title).toBe('Lokaskýrsla');
    expect(message.content[1].source).toEqual({
      type: 'base64',
      media_type: 'application/pdf',
      data: Buffer.from('%PDF-1.7 lokaskýrsla').toString('base64'),
    });
    expect(message.content[2].text).toBe(request.instruction);
  });

  it('takes another model and effort from the environment', async () => {
    process.env.LAB_REPORTS_MODEL = 'claude-opus-5-5';
    process.env.LAB_REPORTS_EFFORT = 'high';
    await ask();
    expect(sent[0].body.model).toBe('claude-opus-5-5');
    expect(sent[0].body.output_config.effort).toBe('high');
  });

  it('keeps to medium effort when the environment names none that exists', async () => {
    process.env.LAB_REPORTS_EFFORT = 'extreme';
    await ask();
    expect(sent[0].body.output_config.effort).toBe('medium');
  });

  it('takes the key under either name, and calls nobody without one', async () => {
    delete process.env.CLAUDE_API_KEY;
    expect(modelConfigured()).toBe(false);
    expect(await kindOf(ask())).toBe('not-configured');
    expect(sent).toHaveLength(0);

    process.env.ANTHROPIC_API_KEY = 'sk-ant-other-name';
    expect(modelConfigured()).toBe(true);
    await ask();
    expect(keySent(sent[0])).toContain('sk-ant-other-name');
  });
});

describe('what an answer becomes', () => {
  it('is a refusal when the model declines the report, even part of the way through a reply', async () => {
    answer = () => streamed('', 'refusal');
    expect(await kindOf(ask())).toBe('refused');
    answer = () => streamed('{"verdicts":[{"n":1,"status":"met"', 'refusal');
    expect(await kindOf(ask())).toBe('refused');
  });

  it('asks once more when the schema could not be held to, and takes the second reply', async () => {
    const answers = [
      streamed('{"verdicts":[', 'schema_enforcement_failed'),
      streamed(JSON.stringify(reply)),
    ];
    answer = () => answers.shift()!;
    expect(await ask()).toEqual(reply);
    expect(sent).toHaveLength(2);
    expect(sent[1].body).toEqual(sent[0].body);
  });

  it('is no reply when the schema fails twice, or the reply was cut short', async () => {
    answer = () => streamed('{"verdicts":[', 'schema_enforcement_failed');
    expect(await kindOf(ask())).toBe('bad-reply');
    expect(sent).toHaveLength(2);
    answer = () => streamed('{"verdicts":[{"n":1', 'max_tokens');
    expect(await kindOf(ask())).toBe('bad-reply');
    expect(sent).toHaveLength(3);
  });

  it('is no reply when what came back is not JSON', async () => {
    answer = () => streamed('Skýrslan er ágæt.');
    expect(await kindOf(ask())).toBe('bad-reply');
  });

  it('is busy when the API is rate limited or overloaded', async () => {
    answer = () => failed(429, 'rate_limit_error');
    expect(await kindOf(ask())).toBe('busy');
    answer = () => failed(529, 'overloaded_error');
    expect(await kindOf(ask())).toBe('busy');
  });

  it('is a failure for any other error upstream', async () => {
    for (const [status, type] of [
      [400, 'invalid_request_error'],
      [401, 'authentication_error'],
      [500, 'api_error'],
    ] as const) {
      answer = () => failed(status, type);
      expect(await kindOf(ask()), String(status)).toBe('failed');
    }
  });

  it('is too slow when the caller gives up', async () => {
    const controller = new AbortController();
    answer = () =>
      new Promise<Response>((_, reject) => {
        controller.signal.addEventListener('abort', () => reject(controller.signal.reason));
      });
    const pending = kindOf(askClaude(request, controller.signal));
    setTimeout(() => controller.abort(), 20);
    expect(await pending).toBe('too-slow');
  });

  it("logs how the call went, and nothing of the report's or the reply's text", async () => {
    await ask();
    answer = () => failed(500, 'api_error');
    await kindOf(ask());
    const logged = JSON.stringify([
      ...vi.mocked(console.log).mock.calls,
      ...vi.mocked(console.error).mock.calls,
    ]);
    expect(logged).toContain('claude-opus-5-6');
    expect(logged).not.toContain('Í efnahvörfum');
    expect(logged).not.toContain('Kaflinn er samfelldur');
    expect(logged).not.toContain('sk-ant-test-key');
  });
});
