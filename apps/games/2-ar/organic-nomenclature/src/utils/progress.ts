/**
 * What the game remembers: which levels are done, and the best count of right answers in
 * each section. There is no score, and a hint never changes a count.
 *
 * Progress saved before counts were kept carries `levelNCompleted` and no `levelNCorrect`;
 * those levels show as `Lokið`, rather than reading old points as a number of right answers.
 */
export interface Progress {
  level1Completed: boolean;
  level1Correct?: number;
  level1Total?: number;
  level2Completed: boolean;
  level2Correct?: number;
  level2Total?: number;
  level3Completed: boolean;
  level3Correct?: number;
  level3Total?: number;
  /** The best run of "Byggja sameindir", a practice beside the levels. */
  buildCorrect?: number;
  buildTotal?: number;
  /** The best run of "Lengsta keðjan", the other practice beside the levels. */
  chainCorrect?: number;
  chainTotal?: number;
  /** The best run of each naming practice from a drawing, by the practice's id. */
  naming?: Partial<Record<string, { correct: number; total: number }>>;
  /** Which arrangement of sections the saved counts belong to. */
  layout?: number;
}

/**
 * The arrangement since Byggja sameindir became a card of its own. Until then it was one of
 * two practices behind Stig 2, and its result was saved as Stig 2's.
 */
export const LAYOUT = 2;

export const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
  layout: LAYOUT,
};

/** The number of names Byggja sameindir had while its result was saved as Stig 2's. */
const OLD_BUILD_TOTAL = 10;

/**
 * What to write over progress saved under the old arrangement, or null when there is
 * nothing to do. A Stig 2 result out of ten came from Byggja sameindir (naming has fifteen
 * molecules), so it moves to that card; Stig 2 stays done, with no count, and shows `Lokið`.
 */
export function movedProgress(saved: Progress): Partial<Progress> | null {
  if (saved.layout === LAYOUT) return null;
  if (saved.level2Total !== OLD_BUILD_TOTAL) return { layout: LAYOUT };
  return {
    layout: LAYOUT,
    buildCorrect: saved.level2Correct ?? 0,
    buildTotal: saved.level2Total,
    level2Correct: undefined,
    level2Total: undefined,
  };
}
