/**
 * The one call to Claude: the request `prompt.ts` built and the report's pages in, the parsed reply
 * out.
 *
 * The pages come as pictures and text with people's names already hidden (`documents.ts`). The
 * uploaded file itself is never sent, nor its name, since both hold the student's.
 *
 * Everything the caller could pass that reaches the API is built on this server. A client names a
 * lab, a hand-in and a file, never a prompt.
 */

import Anthropic from '@anthropic-ai/sdk';

import type { ReportPage } from './documents.js';

/** Why the model gave no usable reply, in a form the route turns into an answer. */
export class ModelError extends Error {
  constructor(
    public readonly kind:
      | 'not-configured' // no API key on the server
      | 'refused' // the model, and its fallback, declined the request
      | 'bad-reply' // the reply did not hold to the schema, or was cut short
      | 'too-slow' // the deadline passed, or the caller went away
      | 'busy' // rate limited or overloaded upstream
      | 'failed', // any other failure upstream
    detail?: string
  ) {
    super(detail ? `${kind}: ${detail}` : kind);
    this.name = 'ModelError';
  }
}

export interface ModelRequest {
  system: string;
  /** What was handed in, in the order the instruction names it, page by page. */
  documents: { title: string; pages: ReportPage[] }[];
  instruction: string;
  schema: Record<string, unknown>;
}

export type Ask = (request: ModelRequest, signal: AbortSignal) => Promise<unknown>;

const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;
type Effort = (typeof EFFORTS)[number];

/** Claude Opus 5.6 unless `LAB_REPORTS_MODEL` names another, such as one cleared for zero data retention. */
function model(): string {
  return process.env.LAB_REPORTS_MODEL?.trim() || 'claude-opus-5-6';
}

/** `medium` unless `LAB_REPORTS_EFFORT` says otherwise: more is slower and reads more closely. */
function effort(): Effort {
  const wanted = process.env.LAB_REPORTS_EFFORT?.trim();
  return (EFFORTS as readonly string[]).includes(wanted ?? '') ? (wanted as Effort) : 'medium';
}

/** Room for the verdicts on some forty criteria and the thinking before them. */
const MAX_TOKENS = 16000;

const apiKey = () => process.env.CLAUDE_API_KEY || process.env.ANTHROPIC_API_KEY;

/** Whether the server holds a key to call Claude with. */
export function modelConfigured(): boolean {
  return Boolean(apiKey());
}

export const askClaude: Ask = async (request, signal) => {
  const key = apiKey();
  if (!key) throw new ModelError('not-configured');
  const client = new Anthropic({ apiKey: key, maxRetries: 1 });

  // A reply the API could not hold to the schema is asked for once more: sending the same
  // request again can succeed.
  const first = await send(client, request, signal);
  const message =
    first.stop_reason === 'schema_enforcement_failed' ? await send(client, request, signal) : first;

  if (message.stop_reason === 'refusal') throw new ModelError('refused');
  if (message.stop_reason !== 'end_turn') {
    // `max_tokens`, a second `schema_enforcement_failed` and the like: no reply to rely on.
    throw new ModelError('bad-reply', String(message.stop_reason));
  }
  const text = message.content.map((block) => (block.type === 'text' ? block.text : '')).join('');
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ModelError('bad-reply', 'not JSON');
  }
};

/** One document as the API takes it: each page as a picture, then the text it holds. */
export function contentOf(document: ModelRequest['documents'][number]) {
  return document.pages.flatMap((page, index) => [
    {
      type: 'text' as const,
      text: `Page ${index + 1} of ${document.pages.length} of the document „${document.title}“:`,
    },
    {
      type: 'image' as const,
      source: {
        type: 'base64' as const,
        media_type: 'image/jpeg' as const,
        data: page.picture.toString('base64'),
      },
    },
    {
      type: 'text' as const,
      text: `The text of that page:\n<page_text>\n${page.text}\n</page_text>`,
    },
  ]);
}

async function send(client: Anthropic, request: ModelRequest, signal: AbortSignal) {
  const started = Date.now();
  let message;
  try {
    // Streamed, so that a reply which takes minutes is not cut off as an idle connection.
    const stream = client.beta.messages.stream(
      {
        model: model(),
        max_tokens: MAX_TOKENS,
        // If the model declines a report, the server tries the model's own fallback before
        // answering. A lab report can read as hazardous chemistry to a classifier.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        thinking: { type: 'adaptive' },
        // The reply is held to the schema by the API. It is parsed by the caller, after the stop
        // reason has been read: a reply that was declined or cut short is not JSON to parse.
        output_config: {
          effort: effort(),
          format: { type: 'json_schema', schema: request.schema },
        },
        // The criteria of a lab and hand-in are the same for a whole class, so they are cached.
        system: [{ type: 'text', text: request.system, cache_control: { type: 'ephemeral' } }],
        messages: [
          {
            role: 'user',
            content: [
              ...request.documents.flatMap(contentOf),
              { type: 'text' as const, text: request.instruction },
            ],
          },
        ],
      },
      { signal }
    );
    message = await stream.finalMessage();
  } catch (error) {
    if (signal.aborted || error instanceof Anthropic.APIUserAbortError) {
      throw new ModelError('too-slow');
    }
    if (error instanceof Anthropic.APIConnectionTimeoutError) throw new ModelError('too-slow');
    if (error instanceof Anthropic.APIError) {
      const status = error.status;
      console.error('[lab-reports] Anthropic API error:', status, error.message);
      if (status === 429 || status === 529) throw new ModelError('busy');
      throw new ModelError('failed', String(status ?? 'connection'));
    }
    console.error(
      '[lab-reports] The call failed:',
      error instanceof Error ? error.constructor.name : typeof error
    );
    throw new ModelError('failed');
  }

  // How the call went, and nothing of what was read or written.
  console.log('[lab-reports] Reply:', {
    model: message.model,
    stop: message.stop_reason,
    seconds: Math.round((Date.now() - started) / 1000),
    input: message.usage.input_tokens,
    cached: message.usage.cache_read_input_tokens ?? 0,
    output: message.usage.output_tokens,
  });
  return message;
}
