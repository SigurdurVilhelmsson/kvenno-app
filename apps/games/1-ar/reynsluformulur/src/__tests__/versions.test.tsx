// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AEFA_ITEMS, AEFA_ROUNDS } from '../components/aefaItems';
import { AefaScreen } from '../components/AefaScreen';
import {
  BEITA_EXTRAS_ROUNDS,
  BEITA_TAUGHT_ROUNDS,
  OTHER_COMPOUNDS_NOTE,
} from '../components/beitaItems';
import { COMBUSTION_ROUNDS, solveCombustion } from '../data/combustion';
import { MOLECULAR_ROUNDS, PROBLEM_ROUNDS } from '../data/problems';
import { clockPastNextGuard } from './next-guard-clock';
import { playTable, press } from './play';

clockPastNextGuard();
beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(cleanup);

describe('the compounds of each run', () => {
  it('poses as many every time, and never one that an earlier run posed', () => {
    for (const rounds of [AEFA_ROUNDS, BEITA_TAUGHT_ROUNDS, BEITA_EXTRAS_ROUNDS]) {
      expect(rounds.length).toBe(2);
      expect(rounds[1].length).toBe(rounds[0].length);
    }
    const ids = [...PROBLEM_ROUNDS, ...MOLECULAR_ROUNDS].map((r) => r.map(({ id }) => id));
    for (const set of ids) expect(new Set(set).size).toBe(set.length);
    expect(PROBLEM_ROUNDS[1].filter((p) => ids[0].includes(p.id))).toEqual([]);
    expect(MOLECULAR_ROUNDS[1].filter((p) => ids[2].includes(p.id))).toEqual([]);
  });

  it('asks for the same kind of step at each place', () => {
    PROBLEM_ROUNDS[0].forEach((p, i) => {
      const q = PROBLEM_ROUNDS[1][i];
      expect(q.multiplier, q.id).toBe(p.multiplier);
      expect(q.basis, q.id).toBe(p.basis);
    });
  });

  it('works out the formulas that were meant', () => {
    expect(PROBLEM_ROUNDS[1].map((p) => p.answer)).toEqual([
      'CH',
      'KCl',
      'CH₂',
      'C₃H₆O',
      'Cr₂O₃',
      'Al₂S₃O₁₂',
      'Na₂S₂O₃',
      'Ca₃P₂O₈',
      'SO₂',
      'N₂O₅',
    ]);
    const burnt = COMBUSTION_ROUNDS[1].map((p) => solveCombustion(p));
    expect(burnt.map((s) => s.molecular ?? s.empirical)).toEqual([
      { C: 1, H: 4 },
      { C: 1, H: 3 },
      { C: 4, H: 10 },
    ]);
  });
});

describe('Æfa aftur', () => {
  it('brings the other compounds, and the result says so', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    AEFA_ITEMS.forEach((item, i) => {
      playTable(container, item);
      press(container, i === AEFA_ITEMS.length - 1 ? 'Sjá niðurstöður' : 'Næsta');
    });
    expect(container.textContent).toContain(OTHER_COMPOUNDS_NOTE);
    press(container, 'Æfa aftur');
    expect(container.textContent).toContain(AEFA_ROUNDS[1][0].name);
    playTable(container, AEFA_ROUNDS[1][0]);
    expect(container.textContent).toContain('Rétt!');
  });
});
