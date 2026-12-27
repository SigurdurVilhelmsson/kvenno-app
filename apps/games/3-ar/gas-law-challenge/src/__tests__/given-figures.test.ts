import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { formatDecimal } from '@shared/utils';

import { questions } from '../data/questions';
import { givenLabel, statedGiven } from '../utils/given';

/**
 * `Gefnar upplýsingar` prints each given with the figures the question states it to
 * (decisions item 10). A JS number drops trailing zeros, so the panel printed `V: 2 L`
 * beside a worked substitution that writes `2,0 L`. A given may carry the label it prints;
 * this holds every printed given to the question's own working, and every label to its value.
 *
 * A temperature the question states in °C prints as stated (`t: 37 °C`), so the student
 * converts it (Siggi, 2026-12-24). The worked solution does the conversion in a step of its
 * own and puts the kelvin into the law, and the panel never prints that kelvin.
 */

const VARS = ['P', 'V', 'T', 'n'] as const;

/** The step of the worked solution that puts the numbers into the law, units and all. */
const substitutionOf = (steps: readonly string[]) =>
  steps.find((step) => step.startsWith('Setja inn')) ?? '';

describe('the givens panel', () => {
  for (const q of questions) {
    for (const v of VARS) {
      const g = q.given[v];
      if (!g) continue;
      it(`question ${q.id}: ${v} prints as the worked substitution writes it`, () => {
        const printed = givenLabel(g);
        expect(substitutionOf(q.solution.steps), printed).toContain(`${printed} ${g.unit}`);
      });
      it(`question ${q.id}: ${v} prints as the question states it`, () => {
        const stated = statedGiven(v, g);
        if (g.celsius === undefined) {
          expect(stated).toEqual({ symbol: v, text: `${givenLabel(g)} ${g.unit}` });
        } else {
          expect(stated.symbol).toBe('t');
          expect(stated.text).toMatch(/^−?\d+ °C$/);
          expect(stated.text).not.toContain(String(g.value));
          expect(q.scenario_is).toContain(stated.text);
          expect(q.solution.steps.join(' ')).toContain(`${stated.text.replace(' °C', '')} + 273`);
        }
      });
      if (g.label) {
        it(`question ${q.id}: ${v}'s label is its value`, () => {
          expect(Number(g.label!.replace(',', '.'))).toBe(g.value);
          expect(formatDecimal(g.value)).not.toBe(g.label);
        });
      }
    }
  }
});

describe('the givens panel reads the labels', () => {
  it('prints every given through givenLabel, never the bare number', () => {
    const source = (name: string) =>
      readFileSync(join(__dirname, '..', 'components', name), 'utf8');
    for (const name of ['GameScreen.tsx', 'GivenStates.tsx']) {
      expect(source(name), name).not.toMatch(/formatDecimal\([^)]*given/);
      expect(source(name), name).not.toMatch(/given\.(value|unit|label|celsius)/);
    }
    // One list prints them on both screens: the law step's and `Gefnar upplýsingar`.
    expect(source('GivenStates.tsx')).toMatch(/statedGiven\(variable, given!\)/);
    expect(source('GameScreen.tsx').match(/<GivenStates /g)?.length).toBe(2);
  });
});
