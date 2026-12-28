// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Level3 } from '../components/Level3';
import { COMPOUNDS } from '../data/compounds';
import { namingRules, quizQuestions } from '../data/rules';
import { buildablePool } from '../utils/nameParts';
import { setup } from './play';

setup();

/**
 * A worked example is never the answer to a question of the same level
 * (clarity review, 2026-12-26). Part 1's pages named MgO, CuO and Na₂SO₄ and
 * then asked for them, and part 3's rules, open beside the question, printed
 * nine names out of its own pool, NaCl's among them.
 */

/** Formulas as a text prints them, with a hydrate's water: FeO, BaCl₂·2H₂O. */
const formulasIn = (text: string) =>
  text.match(/(?:\(?[A-Z][a-z]?[₀-₉]*\)?[₀-₉]*)+(?:·\d*H₂O)?(?:\(aq\))?/g) ?? [];

describe('worked examples', () => {
  it('part 1: no page works a compound that a question asks about', () => {
    const asked = new Set(
      quizQuestions
        .filter((q) => /^Hvað heitir|^Hver er formúla/.test(q.question))
        .flatMap((q) => [q.formula, q.options[q.correctIndex]])
    );
    expect(asked.size).toBeGreaterThan(5);
    for (const example of namingRules.flatMap((rule) => rule.examples)) {
      expect(asked, example.formula).not.toContain(example.formula);
      expect(asked, example.name).not.toContain(example.name);
    }
  });

  it('part 1: an example names its compound as the rest of the game does', () => {
    for (const { formula, name } of namingRules.flatMap((rule) => rule.examples)) {
      const known = COMPOUNDS.find((c) => c.formula === formula);
      if (known) expect(name, formula).toBe(known.name);
    }
  });

  it('part 3: the rules panel names no compound of its pool', () => {
    const { container } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(within(container).getByRole('button', { name: /Nafnareglur/ }));
    const rules = container.querySelector('ul')!.textContent ?? '';
    const pool = buildablePool();
    const printed = formulasIn(rules);
    expect(printed).toEqual(expect.arrayContaining(['Na₂S', 'FeO', 'NO₂', 'BaCl₂·2H₂O']));
    for (const compound of pool) {
      expect(printed, compound.formula).not.toContain(compound.formula);
      expect(rules.toLowerCase(), compound.name).not.toContain(compound.name.toLowerCase());
    }
  });
});
