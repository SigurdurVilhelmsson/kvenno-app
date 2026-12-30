import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { activeProducts, activeReactants } from '@shared/engine/equilibrium';

import { BEITA_PROBLEMS } from '../data/problems';
import { clockPastNextGuard } from './next-guard-clock';
import {
  checkExtent,
  checkWay,
  openBeitaProblem as openProblem,
  panelText,
  RULE_NO,
  RULE_YES,
  wayOf,
} from './play';

/**
 * NH₄Cl(s) ⇌ NH₃ + HCl has nothing on the left of Kp, so there is no denominator to drop x from.
 *
 * **Why this exists** (mobile-pass decision 97 (a), ruled 2026-10-23). Part 3's last step asked
 * whether x could be dropped from the denominator. Here both gases start at 0 atm, the screen
 * reported `0,00 % af upphafsþrýstingnum`, and it marked `Nei, það verður að leysa jöfnuna nákvæmlega`
 * wrong, though x² = Kp is exact. The step is now skipped, with the reason given instead.
 */

clockPastNextGuard();

afterEach(cleanup);

const SENTENCE = 'Hér er enginn nefnari, svo engu þarf að sleppa: x er kvaðratrótin af Kp.';
const SALT = BEITA_PROBLEMS.findIndex((p) => p.reaction.id === 'ammoniumklorid');

describe('a part 3 problem with no denominator', () => {
  it('is NH₄Cl, the only one, and the sentence fits it', () => {
    const none = BEITA_PROBLEMS.filter((p) => activeReactants(p.reaction).length === 0);
    expect(none.map((p) => p.reaction.id)).toEqual(['ammoniumklorid']);
    // The sentence says x² = Kp: two gases, each made once per reaction. Hold any future
    // problem of this kind to it, or to new wording.
    for (const p of none) {
      const gases = activeProducts(p.reaction);
      expect(gases.map((s) => s.coefficient)).toEqual([1, 1]);
      expect(p.unit).toBe('atm');
    }
  });

  it('skips the five per cent question and says why', () => {
    expect(SALT).toBeGreaterThan(0);
    openProblem(SALT);
    checkWay(wayOf(BEITA_PROBLEMS[SALT]));
    checkExtent(BEITA_PROBLEMS[SALT]);
    expect(screen.queryByRole('radio', { name: RULE_YES })).toBeNull();
    expect(screen.queryByRole('radio', { name: RULE_NO })).toBeNull();
    // The verdict on screen is the one on x, which was right.
    expect(panelText()).toContain('Rétt!');
    expect(panelText()).not.toContain('Rangt');
    expect(screen.queryByText(/af upphafsþrýstingnum/)).toBeNull();
    expect(screen.getByText(SENTENCE)).toBeTruthy();
    expect(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ })).toBeTruthy();
  });

  it('takes the practice row for x there, since x is the last step', () => {
    // A wrong x where the rule follows must be put right before the rule opens. Here
    // nothing follows, so the row is the loop's own: a second try beside the way on.
    openProblem(SALT);
    checkWay(wayOf(BEITA_PROBLEMS[SALT]));
    checkExtent(BEITA_PROBLEMS[SALT], Math.abs(BEITA_PROBLEMS[SALT].result.extent) * 7);
    expect(panelText()).toContain('Rangt');
    expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ })).toBeTruthy();
    expect(screen.queryByText(SENTENCE), 'the reason came before x was right').toBeNull();
  });

  it('still asks it on the problem before', () => {
    openProblem(SALT - 1);
    checkWay(wayOf(BEITA_PROBLEMS[SALT - 1]));
    checkExtent(BEITA_PROBLEMS[SALT - 1]);
    expect(screen.getByRole('radio', { name: RULE_YES })).toBeTruthy();
  });
});
