/**
 * What the game remembers: which levels are done, and the best count of right
 * answers in each. There is no score — points were dropped from every level
 * (mobile-pass decision 1 (b)).
 *
 * Progress saved before that change carries `levelNScore` and no
 * `levelNCorrect`; those levels show as done with no count, rather than
 * reading old points as a number of right answers.
 *
 * The practice beside the levels (Gildisrafeindir og jónir) keeps its best
 * count too since 2026-12-22. It is not a level, so it is not part of
 * "N af 3 hlutum lokið". Svigrúmsmyndir, the second practice, does the
 * same, and so do Blokkir lotukerfisins (2026-12-28) and Jónir og eðalgös (2026-12-30).
 * Kanna counts nothing, so it is only done or not.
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
  gildiCorrect?: number;
  gildiTotal?: number;
  edalgosCorrect?: number;
  edalgosTotal?: number;
  svigrumCorrect?: number;
  svigrumTotal?: number;
  blokkirCorrect?: number;
  blokkirTotal?: number;
  kannaCompleted?: boolean;
}
