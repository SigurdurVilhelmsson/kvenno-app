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
 * The arrangement of sections the saved counts belong to:
 *
 *   2  Byggja sameindir became a card of its own. Until then it was one of two practices
 *      behind Stig 2, and its result was saved as Stig 2's.
 *   3  Stig 3 counts its eleven taught questions. Until then its seven Ítarefni questions
 *      were counted with them, as one run of eighteen (Siggi, 2026-12-23: Ítarefni items
 *      come last in a level and are not counted).
 */
export const LAYOUT = 3;

export const DEFAULT_PROGRESS: Progress = {
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
  layout: LAYOUT,
};

/** The number of names Byggja sameindir had while its result was saved as Stig 2's. */
const OLD_BUILD_TOTAL = 10;
/** The number of questions Stig 3 counted while its Ítarefni questions were among them. */
const OLD_LEVEL3_TOTAL = 18;

/**
 * What to write over progress saved under an older arrangement, or null when there is
 * nothing to do.
 *
 * A Stig 2 result out of ten came from Byggja sameindir (naming has fifteen molecules), so
 * it moves to that card; Stig 2 stays done, with no count, and shows `Lokið`.
 *
 * A Stig 3 result out of eighteen counted questions the level no longer counts, and how
 * many of the eleven were right was never saved. Stig 3 stays done, with no count, and
 * shows `Lokið` until it is run again: never `16 af 18 rétt` on a level of eleven.
 */
export function movedProgress(saved: Progress): Partial<Progress> | null {
  if (saved.layout === LAYOUT) return null;
  const moved: Partial<Progress> = { layout: LAYOUT };
  if ((saved.layout ?? 1) < 2 && saved.level2Total === OLD_BUILD_TOTAL) {
    moved.buildCorrect = saved.level2Correct ?? 0;
    moved.buildTotal = saved.level2Total;
    moved.level2Correct = undefined;
    moved.level2Total = undefined;
  }
  if (saved.level3Total === OLD_LEVEL3_TOTAL) {
    moved.level3Correct = undefined;
    moved.level3Total = undefined;
  }
  return moved;
}
