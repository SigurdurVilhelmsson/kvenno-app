// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { advance, clockPastNextGuard, solvePuzzle, verdictText } from './level-play';
import { Level2 } from '../components/Level2';
import { PUZZLES } from '../data/puzzles';

/**
 * Stig 2 writes out what the chosen cards add up to once the answer is checked: the
 * summed equation, what was struck from both sides, and in a `Rangt` verdict the first
 * thing in the sum that is not as the target has it. The verdict is the shared panel.
 *
 * It is not shown while the student works. A sum that follows the cards would say the
 * target is reached before the answer is checked, which is why the target line on the
 * energy drawing waits for the check too (decisions item 76).
 *
 * Queries are scoped to the render's container because the repo runs vitest with `retry: 2`.
 */

clockPastNextGuard();
afterEach(cleanup);

function open() {
  const { container } = render(<Level2 onComplete={() => {}} onBack={() => {}} />);
  const page = within(container);
  const cards = () => Array.from(container.querySelectorAll<HTMLElement>('[data-equation-card]'));
  const sum = () => container.querySelector<HTMLElement>('[data-summed-equation]');
  const flagged = () =>
    Array.from(container.querySelectorAll('[data-flagged]')).map((el) => el.textContent);
  const check = () => fireEvent.click(page.getByRole('button', { name: 'Athuga' }));
  const verdict = () => verdictText(container);
  return { container, page, cards, sum, flagged, check, verdict };
}

/** The text of a node with runs of whitespace as one space, as it is read. */
const read = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('hess-law level 2 summed equation', () => {
  it('is not shown before the answer is checked', () => {
    const { cards, sum } = open();
    const [combustion, monoxide] = cards();
    fireEvent.click(combustion);
    fireEvent.click(monoxide);
    expect(sum()).toBeNull();
  });

  it('names a species the target does not have, and marks it in the sum', () => {
    const { cards, sum, flagged, check, verdict } = open();
    fireEvent.click(cards()[0]);
    check();

    expect(verdict()).toMatch(
      /^✗\s*Rangt.*\?\s*CO₂\(g\) stendur enn í samanlögðu jöfnunni en er ekki í markmiðsjöfnunni\.$/
    );
    expect(read(sum())).toBe('Samanlögð jafna:C(s) + O₂(g)→CO₂(g)Ekkert styttist út.');
    expect(flagged()).toEqual(['CO₂(g)']);
  });

  it('names a species on the wrong side once two cards are added', () => {
    const { cards, sum, flagged, check, verdict } = open();
    const [combustion, monoxide] = cards();
    fireEvent.click(combustion);
    fireEvent.click(monoxide);
    check();

    expect(verdict()).toContain(
      'CO(g) stendur vinstra megin við örina í samanlögðu jöfnunni en á að standa hægra megin.'
    );
    expect(read(sum())).toContain('C(s) + 3/2O₂(g) + CO(g)→2CO₂(g)');
    expect(flagged()).toEqual(['CO(g)']);
  });

  it('names a coefficient when every species is in place', () => {
    const { cards, check, verdict } = open();
    const [combustion, monoxide] = cards();
    fireEvent.click(within(combustion).getByRole('button', { name: 'Margfalda með 2' }));
    fireEvent.click(within(monoxide).getByRole('button', { name: 'Margfalda með 2' }));
    fireEvent.click(within(monoxide).getByRole('button', { name: 'Snúa við jöfnu' }));
    fireEvent.click(combustion);
    fireEvent.click(monoxide);
    check();

    expect(verdict()).toContain('Stuðullinn við C(s) er 2 í samanlögðu jöfnunni en á að vera 1.');
  });

  it('goes again when the cards change, with the verdict it belongs to', () => {
    const { cards, sum, check, verdict } = open();
    fireEvent.click(cards()[0]);
    check();
    expect(sum()).not.toBeNull();
    expect(verdict()).toMatch(/^✗\s*Rangt/);

    fireEvent.click(within(cards()[0]).getByRole('button', { name: 'Snúa við jöfnu' }));
    expect(sum()).toBeNull();
    expect(verdict()).toBe('');
  });

  it("marks the term in amber, never in a verdict's red", () => {
    const { container, cards, check } = open();
    fireEvent.click(cards()[0]);
    check();
    const mark = container.querySelector('[data-flagged]')!;
    expect(mark.className).toContain('decoration-amber-600');
    expect(mark.className).not.toMatch(/red-/);
  });

  it('never says which card to turn or scale', () => {
    const { cards, check, verdict } = open();
    fireEvent.click(cards()[0]);
    fireEvent.click(cards()[1]);
    check();
    expect(verdict()).toMatch(/^✗\s*Rangt/);
    expect(verdict()).not.toMatch(/snú|margfald|jöfnu \d/i);
  });

  it('prints the target equation and what cancelled for every solved puzzle', () => {
    const { container, page, sum, flagged } = open();
    for (const puzzle of PUZZLES) {
      solvePuzzle(page, container, puzzle);
      expect(page.getByText('Rétt!')).toBeTruthy();

      const { reactants, products } = puzzle.targetEquation;
      expect(read(sum()), puzzle.title).toContain(`${reactants}→${products}`);
      // A puzzle is a puzzle because something has to cancel.
      expect(read(container.querySelector('[data-cancelled]')), puzzle.title).toMatch(
        /^Stytt(i|a)st út: /
      );
      expect(flagged()).toEqual([]);
      advance(page);
    }
  });

  it('agrees in number with what cancels', () => {
    const { container, page } = open();
    const seen = new Set<string>();
    for (const puzzle of PUZZLES) {
      solvePuzzle(page, container, puzzle);
      const line = read(container.querySelector('[data-cancelled]'));
      const count = line.split(/, | og /).length;
      expect(line.startsWith(count === 1 ? 'Styttist út: ' : 'Styttast út: '), line).toBe(true);
      seen.add(count === 1 ? 'one' : 'many');
      advance(page);
    }
    // Both forms are in use, so both are held.
    expect([...seen].sort()).toEqual(['many', 'one']);
  });
});
