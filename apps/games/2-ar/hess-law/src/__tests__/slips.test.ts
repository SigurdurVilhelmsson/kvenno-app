import { describe, expect, it } from 'vitest';

import { formatDecimal } from '@shared/utils';

import { LEVEL3_CHALLENGES } from '../components/Level3';
import { GROMM_PROBLEMS } from '../data/gromm';
import { TENGJAORKA_PROBLEMS } from '../data/tengjaorka';
import { VARMAMAELINGAR_PROBLEMS } from '../data/varmamaelingar';
import { checkAnswer } from '../utils/hess-calculations';
import { formationMethod, formationSlip, heatMethod } from '../utils/slips';

/**
 * What a first wrong verdict may say (`docs/game-ux-standard.md`): what is wrong, never the
 * answer. Each slip here is checked both ways: it is named for the number that slip gives,
 * on the game's own items, and no text a first verdict can print carries the answer.
 */

const weighted = (terms: { coefficient: number; deltaHf: number }[]) =>
  terms.reduce((sum, t) => sum + t.coefficient * t.deltaHf, 0);
const plain = (terms: { deltaHf: number }[]) => terms.reduce((sum, t) => sum + t.deltaHf, 0);

const calculate = LEVEL3_CHALLENGES.filter((c) => c.type === 'calculate');
const reverse = LEVEL3_CHALLENGES.filter((c) => c.type === 'reverse');

describe('Part 3: the slip behind a wrong number', () => {
  it('has five sums to work out and one to work backwards', () => {
    expect(calculate).toHaveLength(5);
    expect(reverse).toHaveLength(1);
  });

  it.each(LEVEL3_CHALLENGES.map((c) => [c.id, c] as const))(
    'names the wrong sign on item %i',
    (_, c) => {
      expect(formationSlip(c, -c.correctAnswer)).toMatch(/^Formerkið er öfugt\./);
    }
  );

  it.each(calculate.map((c) => [c.id, c] as const))(
    'names the two sums added, the coefficients left out and the products alone on item %i',
    (_, c) => {
      const products = weighted(c.products);
      const reactants = weighted(c.reactants);
      const key = c.correctAnswer;
      // A slip is named only where it gives a number of its own: where it lands on the
      // answer (every reactant an element, every coefficient 1) there is nothing to name.
      const values = [products + reactants, plain(c.products) - plain(c.reactants), products];
      const seen = new Set<string>();
      for (const value of values) {
        const slip = formationSlip(c, value);
        if (checkAnswer(value, key) || value === 0) expect(slip, `${value}`).toBeNull();
        else if (slip) seen.add(slip);
      }
      // Every item has at least one slip besides the sign that can be told.
      expect(seen.size, `item ${c.id}`).toBeGreaterThan(0);
    }
  );

  it('tells the three slips apart where all three give different numbers', () => {
    // Item 1: CH₄ + 2O₂ → CO₂ + 2H₂O. Products −965,1; reactants −74,6; no coefficients −604,7.
    const c = LEVEL3_CHALLENGES[0];
    const products = weighted(c.products);
    const reactants = weighted(c.reactants);
    expect(formationSlip(c, products + reactants)).toMatch(/^Þú lagðir summurnar tvær saman\./);
    expect(formationSlip(c, plain(c.products) - plain(c.reactants))).toMatch(/^Stuðlana vantar:/);
    expect(formationSlip(c, products)).toMatch(/^Þetta er summa myndefnanna\./);
  });

  it('names the coefficient left in on the item worked backwards', () => {
    const [c] = reverse;
    expect(formationSlip(c, 2 * c.correctAnswer)).toBe(
      'Þetta er 2 × ΔH°f(CO(g)). Deildu með stuðli efnisins í jöfnunni.'
    );
  });

  it('names nothing for the answer itself, for 0, or for a number that is no slip', () => {
    for (const c of LEVEL3_CHALLENGES) {
      expect(formationSlip(c, c.correctAnswer), `item ${c.id}`).toBeNull();
      expect(formationSlip(c, 0), `item ${c.id}`).toBeNull();
      expect(formationSlip(c, 12345), `item ${c.id}`).toBeNull();
      expect(formationSlip(c, Number.NaN), `item ${c.id}`).toBeNull();
    }
  });

  it('never prints the answer, in a slip or in the way back into the sum', () => {
    for (const c of LEVEL3_CHALLENGES) {
      const key = formatDecimal(Math.abs(c.correctAnswer));
      const whole = String(Math.trunc(Math.abs(c.correctAnswer)));
      const products = weighted(c.products);
      const reactants = weighted(c.reactants);
      const texts = [
        formationMethod(c),
        formationSlip(c, -c.correctAnswer),
        formationSlip(c, 2 * c.correctAnswer),
        formationSlip(c, products + reactants),
        formationSlip(c, products),
        formationSlip(c, plain(c.products) - plain(c.reactants)),
      ].filter((text): text is string => text !== null);
      expect(texts.length).toBeGreaterThan(1);
      for (const text of texts) {
        expect(text, `item ${c.id}`).not.toContain(key);
        expect(text, `item ${c.id}`).not.toContain(whole);
        expect(text).not.toMatch(/Rétt svar/);
      }
    }
  });
});

const HEAT_PROBLEMS = [...VARMAMAELINGAR_PROBLEMS, ...GROMM_PROBLEMS, ...TENGJAORKA_PROBLEMS];

describe('Varmamælingar and Tengjaorka: what a first wrong verdict says', () => {
  it('has a way back into the calculation for each topic', () => {
    const topics = new Set(HEAT_PROBLEMS.map((p) => p.topic));
    expect([...topics].sort()).toEqual(['massi', 'mcdt', 'tengi', 'varmamaelir']);
    expect(heatMethod('mcdt')).toContain('q = c × m × ΔT');
    expect(heatMethod('varmamaelir')).toContain('q(hvarf) = −q(lausn)');
    expect(heatMethod('massi')).toContain('frá grömmum í mól');
    expect(heatMethod('tengi')).toContain('Σ D(rofin tengi) − Σ D(mynduð tengi)');
  });

  it('never prints the answer, in a slip or in the way back', () => {
    for (const p of HEAT_PROBLEMS) {
      const key = p.answerText.replace(/^[+−-]/, '');
      for (const text of [heatMethod(p.topic), ...p.slips.map((s) => s.text)]) {
        expect(text, p.id).not.toContain(key);
        expect(text).not.toMatch(/Rétt svar/);
      }
    }
  });

  it('names no slip whose number is the answer', () => {
    for (const p of HEAT_PROBLEMS) {
      for (const slip of p.slips) {
        expect(Math.abs(slip.value - p.answer) / Math.abs(p.answer), p.id).toBeGreaterThan(0.01);
      }
    }
  });
});
