/**
 * From verdicts to a suggested level for each row of the marking sheet.
 *
 * The model never sees a level or a point. It says met, partly or missing for each criterion;
 * this file counts the criteria a row rests on and picks one of the row's own levels, which the
 * teacher then sets or changes. The rule is the one `content/lab-reports/README.md` describes to a
 * teacher, so the two must change together.
 */

import type { Lab, MarkLevel, MarkRow } from '../lib/lab-reports-data.js';

export type Status = 'met' | 'partly' | 'missing';

/**
 * A verdict as it is counted. `unmarked` is a criterion with no verdict to rely on: the model
 * left it out, or the passage it quoted as evidence is not in the report. Those go to the teacher.
 */
export type Verdict = Status | 'unmarked';

export interface RowSuggestion {
  id: string;
  title: string;
  levels: MarkLevel[];
  /** Index into `levels`, or null where the tool suggests nothing. */
  suggested: number | null;
  /**
   * The level the row would reach if every unmarked criterion turned out met. Present only where
   * that is higher than `suggested`, so the teacher sees how much the unmarked ones could move it.
   */
  atMost?: number;
  /** Why nothing is suggested: the row compares with a draft that was not handed over. */
  reason?: 'no-draft';
  /** The criteria the row rests on in this lab. */
  criteria: string[];
  /** How the counted criteria fell. In a row that compares with a draft: those the draft did not meet. */
  counted: { met: number; partly: number; missing: number; unmarked: number };
  /** In a row that compares with a draft: how many of its criteria the draft already met. */
  metInDraft?: number;
}

const EPSILON = 1e-9;

/**
 * The level a share of met criteria reaches: the lowest for nothing, otherwise the highest whose
 * threshold the share reaches. A level without a threshold needs only that something is met.
 */
export function levelFor(levels: MarkLevel[], share: number): number {
  const byPoints = levels
    .map((_, index) => index)
    .sort((a, b) => levels[a].points - levels[b].points);
  let reached = byPoints[0];
  if (share <= EPSILON) return reached;
  for (const index of byPoints.slice(1)) {
    const threshold = levels[index].threshold;
    if (threshold === undefined || share + EPSILON >= threshold) reached = index;
  }
  return reached;
}

/** What a verdict is worth, with an unmarked criterion counted as `unmarkedAs`. */
function worth(verdict: Verdict, unmarkedAs: number): number {
  if (verdict === 'met') return 1;
  if (verdict === 'partly') return 0.5;
  if (verdict === 'unmarked') return unmarkedAs;
  return 0;
}

/**
 * What a criterion the draft did not meet is worth now: fixed counts 1, lifted from missing to
 * partly counts ½, and one that stands where it stood counts nothing.
 */
function fixWorth(draft: 'partly' | 'missing', now: Verdict, unmarkedAs: number): number {
  if (now === 'met') return 1;
  if (now === 'partly') return draft === 'missing' ? 0.5 : 0;
  if (now === 'unmarked') return unmarkedAs;
  return 0;
}

function tally(verdicts: Verdict[]): RowSuggestion['counted'] {
  const counted = { met: 0, partly: 0, missing: 0, unmarked: 0 };
  for (const verdict of verdicts) counted[verdict] += 1;
  return counted;
}

function withRange(low: number, high: number): Pick<RowSuggestion, 'suggested' | 'atMost'> {
  return high > low ? { suggested: low, atMost: high } : { suggested: low };
}

/**
 * The suggestions for the rows that are set at one hand-in.
 *
 * @param verdicts the verdict on each criterion of this hand-in, by criterion id
 * @param drafts   for the final report: the verdicts the same criteria got in each earlier draft,
 *                 by the draft's hand-in id. A draft that was not handed over is absent.
 */
export function suggestRows(
  lab: Lab,
  rows: MarkRow[],
  handInId: string,
  verdicts: ReadonlyMap<string, Verdict>,
  drafts: ReadonlyMap<string, ReadonlyMap<string, Status>> = new Map()
): RowSuggestion[] {
  const suggestions: RowSuggestion[] = [];
  for (const row of rows) {
    if (row.teacherOnly || row.handIn !== handInId) continue;
    const criteria = lab.rows.find((entry) => entry.id === row.id)?.items ?? [];
    if (criteria.length === 0) continue;
    const base = { id: row.id, title: row.title, levels: row.levels, criteria };
    const now = (id: string): Verdict => verdicts.get(id) ?? 'unmarked';

    if (row.comparedWith === undefined) {
      const all = criteria.map(now);
      const share = (unmarkedAs: number) =>
        all.reduce((sum, verdict) => sum + worth(verdict, unmarkedAs), 0) / all.length;
      suggestions.push({
        ...base,
        ...withRange(levelFor(row.levels, share(0)), levelFor(row.levels, share(1))),
        counted: tally(all),
      });
      continue;
    }

    const draft = drafts.get(row.comparedWith);
    if (!draft) {
      suggestions.push({
        ...base,
        suggested: null,
        reason: 'no-draft',
        counted: tally(criteria.map(now)),
      });
      continue;
    }

    // A criterion the draft has no verdict on is treated as one it did not meet: the row asks
    // what was fixed, and nothing shows that this one needed no fixing.
    const toFix = criteria.filter((id) => draft.get(id) !== 'met');
    const metInDraft = criteria.length - toFix.length;
    const top = levelFor(row.levels, 1);
    if (toFix.length === 0) {
      suggestions.push({ ...base, suggested: top, counted: tally([]), metInDraft });
      continue;
    }
    const share = (unmarkedAs: number) =>
      toFix.reduce((sum, id) => {
        const before = draft.get(id) === 'partly' ? 'partly' : 'missing';
        return sum + fixWorth(before, now(id), unmarkedAs);
      }, 0) / toFix.length;
    suggestions.push({
      ...base,
      ...withRange(levelFor(row.levels, share(0)), levelFor(row.levels, share(1))),
      counted: tally(toFix.map(now)),
      metInDraft,
    });
  }
  return suggestions;
}
