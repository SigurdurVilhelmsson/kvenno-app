/** The words the page uses for a verdict, and the small helpers that put numbers in sentences. */
import type { CriterionResult, Status, Verdict } from './types';

/** What a criterion's result is called. `teacher`: the tool does not judge it at all. */
export type Mark = Verdict | 'teacher';

export const MARK_LABELS: Record<Mark, string> = {
  met: 'Komið',
  partly: 'Að hluta',
  missing: 'Vantar',
  unmarked: 'Ekki metið',
  teacher: 'Kennari metur',
};

/** The order the marks are counted in at the top of a result. */
export const MARK_ORDER: Mark[] = ['met', 'partly', 'missing', 'unmarked', 'teacher'];

export function markOf(criterion: Pick<CriterionResult, 'status' | 'judgedBy'>): Mark {
  if (criterion.judgedBy === 'teacher' || criterion.status === null) return 'teacher';
  return criterion.status;
}

/** What the same criterion was in the draft, as the end of a sentence. */
export const DRAFT_WORDS: Record<Status, string> = {
  met: 'komið',
  partly: 'komið að hluta',
  missing: 'ekki komið',
};

/** Icelandic counts in the singular after a number that ends in 1, except 11. */
export function counted(count: number, one: string, many: string): string {
  return `${count} ${count % 10 === 1 && count % 100 !== 11 ? one : many}`;
}

const DATE = new Intl.DateTimeFormat('is-IS', { dateStyle: 'long', timeStyle: 'short' });

/** A saved time as a reader sees it, or nothing for one that cannot be read. */
export function when(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : DATE.format(date);
}
