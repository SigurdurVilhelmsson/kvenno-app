import { describe, expect, it } from 'vitest';

import { DEFAULT_PROGRESS, LAYOUT, movedProgress, type Progress } from '../utils/progress';

/**
 * Two arrangements of the sections have changed what a saved count means, and each is
 * brought over once.
 *
 * Byggja sameindir was one of two practices behind Stig 2 until 2026-12-23, and its result
 * was saved as Stig 2's: ten names against naming's fifteen molecules. It is a card of its
 * own now, so a saved Stig 2 result out of ten is moved to that card, and Stig 2 stays done
 * with no count.
 *
 * Stig 3 counted eighteen questions until its seven Ítarefni questions left the count
 * (Siggi, 2026-12-23). How many of the eleven taught ones were right was never saved, so a
 * result out of eighteen is dropped and Stig 3 stays done with no count.
 */

const old = (fields: Partial<Progress>): Progress => ({
  level1Completed: false,
  level2Completed: false,
  level3Completed: false,
  ...fields,
});

describe('progress saved before Byggja sameindir had its own card', () => {
  it('moves a Stig 2 result out of ten to Byggja sameindir, and leaves Stig 2 done', () => {
    const saved = old({ level2Completed: true, level2Correct: 7, level2Total: 10 });
    const moved = movedProgress(saved);
    expect(moved).toEqual({
      layout: LAYOUT,
      buildCorrect: 7,
      buildTotal: 10,
      level2Correct: undefined,
      level2Total: undefined,
    });
    expect({ ...saved, ...moved }).toMatchObject({ level2Completed: true });
  });

  it('leaves a Stig 2 result out of fifteen where it is', () => {
    const saved = old({ level2Completed: true, level2Correct: 12, level2Total: 15 });
    expect(movedProgress(saved)).toEqual({ layout: LAYOUT });
  });

  it('leaves a level saved in points, with no count, where it is', () => {
    expect(movedProgress(old({ level2Completed: true }))).toEqual({ layout: LAYOUT });
  });

  it('is done once: nothing moves after the layout is written', () => {
    const saved = old({ level2Completed: true, level2Correct: 7, level2Total: 10 });
    const after = { ...saved, ...movedProgress(saved) };
    expect(movedProgress(after)).toBeNull();
    // A later Stig 2 run that happens to be out of ten would stay Stig 2's.
    expect(movedProgress({ ...after, level2Correct: 10, level2Total: 10 })).toBeNull();
  });

  it('has nothing to do for a new student', () => {
    expect(movedProgress(DEFAULT_PROGRESS)).toBeNull();
  });
});

describe('progress saved while Stig 3 counted its Ítarefni questions', () => {
  it('drops a Stig 3 result out of eighteen, and leaves Stig 3 done', () => {
    const saved = old({ level3Completed: true, level3Correct: 16, level3Total: 18, layout: 2 });
    const moved = movedProgress(saved);
    expect(moved).toEqual({ layout: LAYOUT, level3Correct: undefined, level3Total: undefined });
    expect({ ...saved, ...moved }).toMatchObject({ level3Completed: true });
  });

  it('does not move a Stig 2 result a second time for a student already on layout 2', () => {
    // Out of ten again by chance is not possible (naming has fifteen), but a layout-2 save
    // must never have its Stig 2 count read as Byggja sameindir's.
    const saved = old({
      level2Completed: true,
      level2Correct: 10,
      level2Total: 10,
      buildCorrect: 4,
      buildTotal: 10,
      layout: 2,
    });
    expect(movedProgress(saved)).toEqual({ layout: LAYOUT });
  });

  it('brings a save from before both changes over in one step', () => {
    const saved = old({
      level2Completed: true,
      level2Correct: 7,
      level2Total: 10,
      level3Completed: true,
      level3Correct: 12,
      level3Total: 18,
    });
    expect(movedProgress(saved)).toEqual({
      layout: LAYOUT,
      buildCorrect: 7,
      buildTotal: 10,
      level2Correct: undefined,
      level2Total: undefined,
      level3Correct: undefined,
      level3Total: undefined,
    });
  });

  it('leaves a Stig 3 result out of eleven where it is', () => {
    const saved = old({ level3Completed: true, level3Correct: 9, level3Total: 11, layout: 2 });
    expect(movedProgress(saved)).toEqual({ layout: LAYOUT });
  });
});
