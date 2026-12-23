import { describe, expect, it } from 'vitest';

import { DEFAULT_PROGRESS, LAYOUT, movedProgress, type Progress } from '../utils/progress';

/**
 * Byggja sameindir was one of two practices behind Stig 2 until 2026-12-23, and its result
 * was saved as Stig 2's: ten names against naming's fifteen molecules. It is a card of its
 * own now, so a saved Stig 2 result out of ten is moved to that card once, and Stig 2 stays
 * done with no count.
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
