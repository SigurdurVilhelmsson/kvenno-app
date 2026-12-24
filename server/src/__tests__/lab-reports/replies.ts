/**
 * Stand-ins for the model in the lab reports tests. `modelSaying` answers each criterion it is
 * asked about as the test tells it, and keeps what it was sent. `streamed` is the Anthropic API's
 * answer on the wire, for the tests that go through the real SDK.
 */
import type { Ask, ModelRequest } from '../../lab-reports/model.js';
import { plan, type Asked } from '../../lab-reports/prompt.js';
import { HAND_INS, LABS } from '../../lib/lab-reports-data.js';

type Status = 'met' | 'partly' | 'missing';

/** JSON read back from the server or sent to the API. The tests assert on its shape themselves. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- see the line above
export type Loose = Record<string, any>;

export interface Said {
  status: Status;
  quote?: string;
  comment?: string;
  /** The verdict in the earlier draft, where the criterion is asked about there too. */
  draft?: Status;
}

export const labOf = (id: string) => LABS.find((lab) => lab.id === id)!;
export const handInOf = (id: string) => HAND_INS.find((handIn) => handIn.id === id)!;

/** A sentence of the made-up theory chapter in `test-report.ts`, to rest a verdict on. */
export const QUOTE = 'Mólarleysnivarmi er varminn sem losnar eða er tekinn upp';

/**
 * @param say the verdict on one criterion; `null` leaves it out of the reply
 */
export function modelSaying(
  labId: string,
  handInId: string,
  draftIds: string[] = [],
  say: (asked: Asked) => Said | null = () => ({ status: 'met', quote: QUOTE, comment: 'Vel gert.' })
) {
  const { asked } = plan(labOf(labId), handInOf(handInId), HAND_INS, draftIds);
  const requests: ModelRequest[] = [];
  const signals: AbortSignal[] = [];
  const ask: Ask = async (request, signal) => {
    requests.push(request);
    signals.push(signal);
    return {
      verdicts: asked.flatMap((entry) => {
        const said = say(entry);
        if (!said) return [];
        return [
          {
            n: entry.n,
            status: said.status,
            quote: said.quote ?? '',
            comment: said.comment ?? '',
            ...(draftIds.length > 0
              ? { draft: entry.draftOf ? (said.draft ?? 'missing') : 'none' }
              : {}),
          },
        ];
      }),
    };
  };
  return { ask, asked, requests, signals };
}

/** Every key that appears anywhere in a value. */
export function keysIn(value: unknown, found = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const entry of value) keysIn(entry, found);
  } else if (value && typeof value === 'object') {
    for (const [key, inner] of Object.entries(value)) {
      found.add(key);
      keysIn(inner, found);
    }
  }
  return found;
}

/**
 * The only keys a student's answer may hold. A new field must be added here on purpose, which is
 * the moment to ask whether a student may see it.
 */
export const STUDENT_KEYS = [
  'lab',
  'handIn',
  'drafts',
  'chapters',
  'criteria',
  'id',
  'title',
  'number',
  'course',
  'text',
  'note',
  'rule',
  'judgedBy',
  'status',
  'quote',
  'comment',
  'draft',
];

/** The API's answer as a stream of events, as the SDK reads it. */
export function streamed(text: string, stopReason = 'end_turn'): Response {
  const events: [string, Record<string, unknown>][] = [
    [
      'message_start',
      {
        type: 'message_start',
        message: {
          id: 'msg_test',
          type: 'message',
          role: 'assistant',
          model: 'claude-opus-5-6',
          content: [],
          stop_reason: null,
          stop_sequence: null,
          usage: { input_tokens: 1200, output_tokens: 0, cache_read_input_tokens: 900 },
        },
      },
    ],
    [
      'content_block_start',
      { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    ],
    [
      'content_block_delta',
      { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } },
    ],
    ['content_block_stop', { type: 'content_block_stop', index: 0 }],
    [
      'message_delta',
      {
        type: 'message_delta',
        delta: { stop_reason: stopReason, stop_sequence: null },
        usage: { output_tokens: 40 },
      },
    ],
    ['message_stop', { type: 'message_stop' }],
  ];
  const body = events
    .map(([event, data]) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    .join('');
  return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });
}
