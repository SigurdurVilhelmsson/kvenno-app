import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { EquationText } from '../Practice';

/**
 * A written equation breaks at its arrow and nowhere else (Siggi, 2026-12-26: a last product
 * on a line of its own is "unnecessarily confusing"). Each side is a box of its own, which a
 * line cannot split while the box fits; the arrow ends the first.
 */

afterEach(cleanup);

const sides = (equation: string) => {
  const { container } = render(<EquationText equation={equation} />);
  return {
    text: container.textContent,
    boxes: [...container.querySelectorAll('.inline-block')].map((el) => el.textContent),
  };
};

it.each([
  ['Mg(s) + 2HCl(aq) → MgCl₂(aq) + H₂(g)', ['Mg(s) + 2HCl(aq) →', 'MgCl₂(aq) + H₂(g)']],
  ['CO(g) + H₂O(g) ⇌ CO₂(g) + H₂(g)', ['CO(g) + H₂O(g) ⇌', 'CO₂(g) + H₂(g)']],
])('%s keeps each side whole and reads the same', (equation, boxes) => {
  expect(sides(equation)).toEqual({ text: equation, boxes });
});

it('leaves a text with no arrow as it is', () => {
  expect(sides('Koparinn fellur út.')).toEqual({ text: 'Koparinn fellur út.', boxes: [] });
});
