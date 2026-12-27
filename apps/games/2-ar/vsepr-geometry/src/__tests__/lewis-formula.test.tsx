// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { LewisFormula } from '../components/LewisFormula';
import { lewisLabel, lewisOf } from '../data/lewis';
import { VALENCE_ELECTRONS } from '../data/molecules';
import { STIG1_QUESTIONS } from '../data/stig1';
import { POOL } from './play';

/**
 * The Lewis formula a student counts from. Stig 2 drew it in typewriter text, where three of the
 * ten joined a lone pair to the atom with a stroke, so counting strokes gave the wrong number of
 * bonds, and none showed the outer atoms' own pairs. Here every electron is drawn, so the drawing
 * can be checked against the valence electrons of its atoms.
 */

const VALENCE: Record<string, number> = { ...VALENCE_ELECTRONS, H: 1, F: 7 };

afterEach(cleanup);

function drawn(formula: string) {
  const { container } = render(<LewisFormula formula={formula} />);
  const outer = Array.from(container.querySelectorAll('[data-outer]'));
  const pairs = container.querySelectorAll('[data-lone-pair]').length;
  return {
    container,
    lines: container.querySelectorAll('[data-line]').length,
    outer: outer.map((atom) => atom.getAttribute('data-outer')!),
    pairs,
    ownPairs: pairs - outer.reduce((n, a) => n + a.querySelectorAll('[data-lone-pair]').length, 0),
  };
}

const FORMULAS = [
  ...new Set([
    ...POOL.map((m) => m.formula),
    ...STIG1_QUESTIONS.flatMap(({ picture }) => (picture === 'angles' ? [] : [picture.formula])),
  ]),
];

describe('the Lewis formula', () => {
  it.each(FORMULAS)('%s: every valence electron is drawn, and no more', (formula) => {
    const { lines, pairs, outer } = drawn(formula);
    const { central } = lewisOf(formula);
    const valence = [central, ...outer].reduce((sum, symbol) => sum + VALENCE[symbol], 0);
    expect(2 * lines + 2 * pairs).toBe(valence);
  });

  it.each(POOL)('$formula: what is counted from it is the answer to the count step', (m) => {
    const { outer, ownPairs } = drawn(m.formula);
    // A double bond is one region: the regions are the atoms bonded to the central one.
    expect(outer).toHaveLength(m.bondingPairs);
    expect(ownPairs).toBe(m.lonePairs);
  });

  it.each(FORMULAS)('%s: neither the label nor the drawing names a shape', (formula) => {
    const { container } = drawn(formula);
    const said = `${lewisLabel(formula)} ${container.textContent}`;
    for (const { shape } of POOL) {
      expect(said.toLowerCase()).not.toContain(shape.toLowerCase());
    }
    expect(said).not.toMatch(/°/);
  });
});
