import { describe, expect, it } from 'vitest';

import {
  BESTA_ITEMS,
  GUIDELINES,
  answerOf,
  candidateLabel,
  chargeList,
  chargesInOrder,
  comparison,
  firstMiss,
  mostElectronegative,
} from '../data/besta';
import { challenges } from '../data/level3';
import {
  ELECTRONEGATIVITY,
  chargeLines,
  compare,
  electronCount,
  everyOctet,
  preferred,
  weigh,
} from '../utils/formalCharge';
import type { LewisDrawing } from '../utils/lewisLayout';

const item = (id: string) => BESTA_ITEMS.find((i) => i.id === id)!;
const charges = (id: string, formula: string) =>
  chargesInOrder(item(id).candidates.find((c) => c.formula === formula)!).map((a) => a.charge);

describe('Besta formúlan: the candidates', () => {
  it('poses three candidates of the same atoms for every species', () => {
    expect(BESTA_ITEMS.length).toBeGreaterThanOrEqual(4);
    for (const { candidates } of BESTA_ITEMS) {
      expect(candidates).toHaveLength(3);
      const atoms = candidates.map((c) =>
        chargesInOrder(c)
          .map((a) => a.atom)
          .sort()
          .join(' ')
      );
      expect(new Set(atoms).size).toBe(1);
      expect(new Set(candidates.map((c) => c.formula)).size).toBe(3);
    }
  });

  // A candidate that broke the octet rule or lost an electron could be thrown out without a
  // formal charge being counted, which is the one thing the practice asks for.
  it('gives every atom of every candidate an octet, with the species’ own electrons', () => {
    for (const { species, electrons, charge, candidates } of BESTA_ITEMS) {
      for (const c of candidates) {
        expect(everyOctet(c.drawing), `${species} ${c.formula} octets`).toBe(true);
        expect(electronCount(c.drawing), `${species} ${c.formula} electrons`).toBe(electrons);
        const sum = chargeLines(c.drawing).reduce((s, l) => s + l.charge, 0);
        expect(sum, `${species} ${c.formula} charge`).toBe(charge);
        expect(c.drawing.ionCharge ?? 0).toBe(charge);
      }
    }
  });

  it('counts the species’ electrons from its atoms and its charge', () => {
    const VALENCE: Record<string, number> = { C: 4, N: 5, O: 6, S: 6, Cl: 7 };
    for (const { electrons, charge, candidates } of BESTA_ITEMS) {
      const fromAtoms = chargesInOrder(candidates[0]).reduce((s, a) => s + VALENCE[a.atom], 0);
      expect(electrons).toBe(fromAtoms - charge);
    }
  });
});

describe('Besta formúlan: the answers are worked out, and are the book’s', () => {
  // Efnafræði 2e, kafli 7, m68740: the charges printed under its figures.
  it('finds the book’s formal charges for the thiocyanate ion’s three arrangements', () => {
    expect(charges('scn', 'N=C=S')).toEqual([-1, 0, 0]);
    expect(charges('scn', 'C=N=S')).toEqual([-2, 1, 0]);
    expect(charges('scn', 'C=S=N')).toEqual([-2, 2, -1]);
  });

  it('finds the book’s formal charges for dinitrogen oxide', () => {
    expect(charges('n2o', 'N≡N–O')).toEqual([0, 1, -1]);
    expect(charges('n2o', 'N=O=N')).toEqual([-1, 2, -1]);
  });

  it('prefers the formula the book prefers', () => {
    const best = Object.fromEntries(BESTA_ITEMS.map((i) => [i.id, answerOf(i).best.formula]));
    expect(best).toEqual({ scn: 'N=C=S', n2o: 'N≡N–O', no2: 'O=N–O', clno: 'Cl–N=O' });
  });

  it('meets each guideline the engine applies at least once', () => {
    const used = new Set(BESTA_ITEMS.flatMap((i) => answerOf(i).lostBy));
    expect(used).toEqual(new Set([null, 1, 2, 4]));
    expect(answerOf(item('clno')).lostBy.filter(Boolean)).toEqual([1, 1]);
    expect(answerOf(item('n2o')).lostBy).toContain(4);
  });

  it('does not depend on the order the candidates are listed in', () => {
    for (const i of BESTA_ITEMS) {
      const drawings = i.candidates.map((c) => c.drawing);
      const best = drawings[preferred(drawings).index];
      const reversed = [...drawings].reverse();
      expect(reversed[preferred(reversed).index]).toBe(best);
    }
  });
});

describe('the guidelines', () => {
  const co2: LewisDrawing = {
    central: { symbol: 'C', lonePairs: 0 },
    outer: [
      { symbol: 'O', lonePairs: 2, bond: 'double' },
      { symbol: 'O', lonePairs: 2, bond: 'double' },
    ],
  };
  const co2Triple: LewisDrawing = {
    central: { symbol: 'C', lonePairs: 0 },
    outer: [
      { symbol: 'O', lonePairs: 1, bond: 'triple' },
      { symbol: 'O', lonePairs: 3, bond: 'single' },
    ],
  };
  const co2Mirror: LewisDrawing = { ...co2Triple, outer: [...co2Triple.outer].reverse() };

  it('prefers all zero by guideline 1, whichever comes first', () => {
    expect(compare(co2, co2Triple)).toEqual({ better: -1, by: 1 });
    expect(compare(co2Triple, co2)).toEqual({ better: 1, by: 1 });
    expect(weigh(co2)).toEqual({ charges: [0, 0, 0], total: 0, largest: 0 });
  });

  it('refuses two formulas it cannot separate', () => {
    expect(() => compare(co2Triple, co2Mirror)).toThrow(/do not separate/);
    expect(() => preferred([co2])).toThrow();
  });

  it('refuses guideline 4 for an atom whose electronegativity it does not hold', () => {
    const scn = (bonds: ['double', 'double'] | ['triple', 'single']): LewisDrawing => ({
      central: { symbol: 'C', lonePairs: 0 },
      outer: [
        { symbol: 'N', lonePairs: bonds[0] === 'double' ? 2 : 1, bond: bonds[0] },
        { symbol: 'S', lonePairs: bonds[1] === 'double' ? 2 : 3, bond: bonds[1] },
      ],
      ionCharge: -1,
    });
    expect(ELECTRONEGATIVITY.S).toBeUndefined();
    expect(() => compare(scn(['double', 'double']), scn(['triple', 'single']))).toThrow(
      /electronegativity/
    );
  });

  it('refuses an atom it has no valence count for', () => {
    const odd: LewisDrawing = { central: { symbol: 'Xe', lonePairs: 0 }, outer: [] };
    expect(() => chargeLines(odd)).toThrow(/valence/);
  });

  it('numbers the four guidelines as the book does', () => {
    expect(GUIDELINES.map((g) => g.number)).toEqual([1, 2, 3, 4]);
  });
});

describe('Besta formúlan: what the verdicts say', () => {
  it('tells a first wrong try its own charges and names no other formula', () => {
    for (const i of BESTA_ITEMS) {
      const { best } = answerOf(i);
      for (const picked of i.candidates.filter((c) => c !== best)) {
        const text = firstMiss(i, picked);
        expect(text).toContain(
          `Í ${picked.formula} eru formlegu hleðslurnar ${chargeList(picked)}`
        );
        for (const other of i.candidates.filter((c) => c !== picked)) {
          expect(text, `${i.species}: ${picked.formula}`).not.toContain(other.formula);
        }
        expect(text).not.toMatch(/leiðbeining|Rétt svar/);
      }
      expect(() => firstMiss(i, best)).toThrow();
    }
  });

  it('prints every candidate’s charges in the comparison, the best one first', () => {
    for (const i of BESTA_ITEMS) {
      const text = comparison(i);
      const { best } = answerOf(i);
      expect(
        text.startsWith(`Í ${best.formula} eru formlegu hleðslurnar ${chargeList(best)}.`)
      ).toBe(true);
      for (const c of i.candidates) expect(text).toContain(chargeList(c));
      expect(text).not.toMatch(/undefined|NaN/);
    }
  });

  // Guideline 4's sentence says the negative charge is not on the most electronegative atom:
  // that has to be true of each formula it is printed for, and false of the preferred one.
  it('words guideline 4 truthfully', () => {
    let met = 0;
    for (const i of BESTA_ITEMS) {
      const { best, lostBy } = answerOf(i);
      i.candidates.forEach((c, n) => {
        if (lostBy[n] !== 4) return;
        met++;
        const top = mostElectronegative(c);
        const negative = chargesInOrder(c).filter((a) => a.charge < 0);
        expect(negative.some((a) => a.atom !== top)).toBe(true);
        expect(
          chargesInOrder(best)
            .filter((a) => a.charge < 0)
            .every((a) => a.atom === top)
        ).toBe(true);
        expect(weigh(c.drawing).total).toBe(weigh(best.drawing).total);
      });
    }
    expect(met).toBeGreaterThan(0);
  });

  it('describes each candidate to a screen reader without its charges', () => {
    for (const i of BESTA_ITEMS) {
      for (const c of i.candidates) {
        expect(candidateLabel(c)).toContain(c.formula);
        expect(candidateLabel(c)).toMatch(/Stök rafeindapör: \S+ \d, \S+ \d, \S+ \d\./);
        expect(candidateLabel(c)).not.toMatch(/[+−]\d/);
      }
    }
  });
});

describe('Besta formúlan and the rest of the game', () => {
  // The worked page before the practice weighs koldíoxíð, and Stig 3's own worked example does
  // too, so the practice does not ask about it.
  it('does not ask about the molecule its worked example weighs', () => {
    expect(BESTA_ITEMS.map((i) => i.species)).not.toContain('CO₂');
  });

  it('leaves Stig 3 its eight questions', () => {
    expect(challenges).toHaveLength(8);
  });
});
