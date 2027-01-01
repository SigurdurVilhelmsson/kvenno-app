import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { BeitaScreen } from '../components/BeitaScreen';
import { MIXING_ROUNDS, SOLUBILITY_ROUNDS } from '../data/problems';
import { KANNA_SALTS, saltBy } from '../data/salts';
import { clockPastNextGuard } from './next-guard-clock';
import { playBeitaTaught, press } from './play';

clockPastNextGuard();

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('the second time through', () => {
  const [solubility, solubilityAgain] = SOLUBILITY_ROUNDS;
  const [mixing, mixingAgain] = MIXING_ROUNDS;

  it('asks as many of each difficulty', () => {
    const levels = (ps: { difficulty: string }[]) => ps.map((p) => p.difficulty).sort();
    expect(levels(solubilityAgain)).toEqual(levels(solubility));
    expect(mixingAgain).toHaveLength(mixing.length);
  });

  it('changes at least six of the ten in part 2, and never asks for a Ksp that Kanna prints', () => {
    const before = new Set(solubility.map((p) => p.id));
    expect(solubilityAgain.filter((p) => !before.has(p.id)).length).toBeGreaterThanOrEqual(6);
    const printed = KANNA_SALTS.map((salt) => salt.formula);
    for (const p of SOLUBILITY_ROUNDS.flat().filter((q) => q.direction === 'sToKsp')) {
      expect(printed, p.formula).not.toContain(p.formula);
    }
  });

  it('poses no mixture twice, and no row of answers from the first run is right again', () => {
    expect(new Set(MIXING_ROUNDS.flat().map((p) => p.id)).size).toBe(12);
    const same = mixingAgain.filter((p, i) => p.precipitates === mixing[i].precipitates);
    expect(same.length).toBeLessThanOrEqual(3);
  });

  it('the CaF₂ mixture goes the other way without the square, as its sentence warns', () => {
    const p = mixingAgain.find((q) => q.formula === 'CaF₂')!;
    expect(p.precipitates).toBe(false);
    expect(p.diluted.cation * p.diluted.anion).toBeGreaterThan(saltBy('CaF₂').ksp);
  });

  it('is what `Æfa aftur` poses', () => {
    const { container } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    expect(container.textContent).toContain(mixing[0].anion.source);
    playBeitaTaught(container);
    press(container, 'Æfa aftur');
    expect(container.textContent).toContain(mixingAgain[0].anion.source);
  });
});
