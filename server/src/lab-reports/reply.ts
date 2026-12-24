/**
 * From the model's reply to a verdict on each criterion.
 *
 * The reply's shape is enforced by the API, but nothing in a schema says "one entry for each of
 * these numbers", and nothing makes a quote true. So every entry is read defensively here:
 * a criterion the reply leaves out is unmarked, a verdict whose quote is not in the report is
 * unmarked, and a comment that carries an answer from the teacher's reference is withheld.
 */

import { leaks, type OwnText, type Secrets } from './guard.js';
import type { Plan } from './prompt.js';
import { quoteFound, type Searchable } from './quotes.js';
import type { Status, Verdict } from './suggest.js';

export interface Judged {
  id: string;
  status: Verdict;
  /** The passage the verdict rests on. Present only when it was found in the report. */
  quote?: string;
  /** The sentence to the student. Absent when there was none, or when it was withheld. */
  comment?: string;
  /** The verdict the same criterion earns in the earlier draft, where one was read. */
  draft?: Status;
  /** For the teacher alone: what the model said where it could not be relied on. */
  teacher?: {
    /** The verdict the model gave to a criterion that is now unmarked. */
    claimed?: Status;
    /** The quote it gave, which is not in the report. */
    quoteNotFound?: string;
    /** A comment kept from the student because it carried an answer from the reference. */
    withheldComment?: string;
  };
}

const STATUSES: readonly Status[] = ['met', 'partly', 'missing'];
const MAX_QUOTE = 400;
const MAX_COMMENT = 500;

function isStatus(value: unknown): value is Status {
  return typeof value === 'string' && (STATUSES as readonly string[]).includes(value);
}

/** One line of plain text, cut to a length: control and invisible characters out, runs of space folded. */
function tidy(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  const text = value
    .replace(/[\p{Cc}\p{Cf}\u2028\u2029]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/**
 * @param reply        what the model returned, already parsed from JSON
 * @param reportText   the report's text, made ready for the quote check (`searchable`)
 * @param own          what of the report a comment may repeat
 */
export function readReply(
  reply: unknown,
  plan: Plan,
  reportText: Searchable,
  secrets: Secrets,
  own: OwnText
): Judged[] {
  const entries = new Map<number, Record<string, unknown>>();
  const list = (reply as { verdicts?: unknown } | null)?.verdicts;
  if (Array.isArray(list)) {
    for (const entry of list) {
      if (typeof entry !== 'object' || entry === null) continue;
      const n = (entry as { n?: unknown }).n;
      // The first entry for a number stands; a second is not a second opinion.
      if (typeof n === 'number' && Number.isInteger(n) && !entries.has(n)) {
        entries.set(n, entry as Record<string, unknown>);
      }
    }
  }

  return plan.asked.map(({ n, criterion, draftOf }) => {
    const judged: Judged = { id: criterion.id, status: 'unmarked' };
    const entry = entries.get(n);
    if (!entry || !isStatus(entry.status)) return judged;

    if (draftOf !== undefined && isStatus(entry.draft)) judged.draft = entry.draft;

    const quote = tidy(entry.quote, MAX_QUOTE);
    let comment = tidy(entry.comment, MAX_COMMENT);
    const teacher: NonNullable<Judged['teacher']> = {};

    if (comment && leaks(comment, secrets, own)) {
      teacher.withheldComment = comment;
      comment = '';
    }

    if (entry.status === 'missing') {
      judged.status = 'missing';
    } else if (quote && quoteFound(reportText, quote)) {
      judged.status = entry.status;
      judged.quote = quote;
    } else {
      // Evidence that is not on the page is no evidence. The comment rested on it, so the
      // student is not shown that either.
      teacher.claimed = entry.status;
      if (quote) teacher.quoteNotFound = quote;
      if (comment) teacher.withheldComment = comment;
      comment = '';
    }

    if (comment) judged.comment = comment;
    if (Object.keys(teacher).length > 0) judged.teacher = teacher;
    return judged;
  });
}
