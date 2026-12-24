// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { WIDE_QUERY } from '@shared/utils';

import { Level2, LIVE_SUM_PUZZLES, SUM_NOW_WAITS } from '../components/Level2';
import {
  advance,
  clockPastNextGuard,
  openExtras,
  playAll,
  solvePuzzle,
  solveTaught,
  TAUGHT,
  verdictText,
} from './level-play';

/**
 * Stig 2 writes out what the chosen cards add up to: the summed equation, what was struck
 * from both sides, and in a `Rangt` verdict the first thing in the sum that is not as the
 * target has it. The verdict is the shared panel.
 *
 * In the first two puzzles the sum follows the cards, so the student sees what turning and
 * scaling a card does to it. From the third it is written out only once the answer is
 * checked (Siggi, 2026-12-24): a sum that follows the cards says the target is reached
 * before the check, which is why the target line on the energy drawing waits for a solved
 * puzzle in every puzzle (decisions item 76).
 *
 * Queries are scoped to the render's container because the repo runs vitest with `retry: 2`.
 */

clockPastNextGuard();
const noMatchMedia = window.matchMedia;
afterEach(() => {
  cleanup();
  window.matchMedia = noMatchMedia;
});

/** Draw the laptop layout: `useIsWide` asks for this one query. */
function onLaptop() {
  window.matchMedia = vi.fn((query: string) => ({
    matches: query === WIDE_QUERY,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

function open() {
  const { container } = render(<Level2 onComplete={() => {}} onBack={() => {}} />);
  const page = within(container);
  const cards = () => Array.from(container.querySelectorAll<HTMLElement>('[data-equation-card]'));
  const sums = () => Array.from(container.querySelectorAll<HTMLElement>('[data-summed-equation]'));
  const sum = () => container.querySelector<HTMLElement>('[data-summed-equation]');
  const group = () =>
    container.querySelector<HTMLElement>('[role="group"][aria-label="Niðurstaða"]');
  const flagged = () =>
    Array.from(container.querySelectorAll('[data-flagged]')).map((el) => el.textContent);
  const check = () => fireEvent.click(page.getByRole('button', { name: 'Athuga' }));
  const verdict = () => verdictText(container);
  return { container, page, cards, sum, sums, group, flagged, check, verdict };
}

/** Stig 2 at taught puzzle `n`, counted from 0, the ones before it solved. */
function openAt(n: number) {
  const ui = open();
  for (const puzzle of TAUGHT.slice(0, n)) {
    solvePuzzle(ui.page, ui.container, puzzle);
    advance(ui.page);
  }
  return ui;
}

const turn = (card: HTMLElement) =>
  fireEvent.click(within(card).getByRole('button', { name: 'Snúa við jöfnu' }));
const scale = (card: HTMLElement, by: number) =>
  fireEvent.click(within(card).getByRole('button', { name: `Margfalda með ${by}` }));

/** The text of a node with runs of whitespace as one space, as it is read. */
const read = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('hess-law level 2 summed equation, as it forms in the first two puzzles', () => {
  it('counts two puzzles', () => {
    expect(LIVE_SUM_PUZZLES).toBe(2);
  });

  it('follows the cards in puzzle 1: chosen, turned, scaled and added', () => {
    const { cards, sum, flagged, verdict } = open();
    const [combustion, monoxide] = cards();
    expect(sum()).toBeNull();

    fireEvent.click(combustion);
    expect(read(sum())).toBe('Samanlögð jafna:C(s) + O₂(g)→CO₂(g)Ekkert styttist út.');
    turn(combustion);
    expect(read(sum())).toContain('CO₂(g)→C(s) + O₂(g)');
    scale(combustion, 2);
    expect(read(sum())).toContain('2CO₂(g)→2C(s) + 2O₂(g)');
    turn(combustion);
    scale(combustion, 1);

    fireEvent.click(monoxide);
    expect(read(sum())).toContain('C(s) + 3/2O₂(g) + CO(g)→2CO₂(g)');
    turn(monoxide);
    expect(read(sum())).toBe('Samanlögð jafna:C(s) + ½O₂(g)→CO(g)Styttast út: ½O₂(g) og CO₂(g)');

    // A value, not a verdict: nothing is marked and nothing is said until Athuga.
    expect(flagged()).toEqual([]);
    expect(verdict()).toBe('');

    fireEvent.click(combustion);
    fireEvent.click(monoxide);
    expect(sum()).toBeNull();
  });

  it('follows the cards in puzzle 2 as well', () => {
    const { cards, sum, flagged } = openAt(1);
    const [liquid, vapour] = cards();
    fireEvent.click(liquid);
    expect(read(sum())).toBe('Samanlögð jafna:H₂(g) + ½O₂(g)→H₂O(l)Ekkert styttist út.');
    fireEvent.click(vapour);
    expect(read(sum())).toBe('Samanlögð jafna:H₂(g) + ½O₂(g)→H₂O(g)Styttist út: H₂O(l)');
    expect(flagged()).toEqual([]);
  });

  it('is drawn once: under the cards while the student works, in the verdict after a check', () => {
    const { cards, sums, group, check, flagged } = open();
    fireEvent.click(cards()[0]);
    expect(sums()).toHaveLength(1);
    expect(group()).toBeNull();

    check();
    expect(sums()).toHaveLength(1);
    expect(group()!.contains(sums()[0])).toBe(true);
    expect(flagged()).toEqual(['CO₂(g)']);

    // A changed card withdraws the verdict, and the sum goes on following the cards.
    turn(cards()[0]);
    expect(group()).toBeNull();
    expect(sums()).toHaveLength(1);
    expect(flagged()).toEqual([]);
  });

  it('stays under the target on a laptop, where the verdict comes in under the drawing', () => {
    onLaptop();
    const { container, cards, sums, group, check, flagged, verdict } = open();
    fireEvent.click(cards()[0]);
    const place = () => sums()[0].previousElementSibling?.textContent ?? '';
    expect(sums()).toHaveLength(1);
    expect(place()).toContain('Markmiðsjafna');

    check();
    expect(verdict()).toMatch(/^✗\s*Rangt/);
    expect(sums()).toHaveLength(1);
    expect(place()).toContain('Markmiðsjafna');
    expect(group()!.contains(sums()[0])).toBe(false);
    expect(flagged()).toEqual(['CO₂(g)']);
    // The verdict follows the sum on the page, so the sentence is read after what it names.
    expect(
      sums()[0].compareDocumentPosition(group()!) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(container.querySelectorAll('[data-flagged]')).toHaveLength(1);
  });
});

describe('hess-law level 2 summed equation, from the third puzzle', () => {
  it('is not shown before the answer is checked', () => {
    const { cards, sum, check } = openAt(LIVE_SUM_PUZZLES);
    const [first, second] = cards();
    fireEvent.click(first);
    turn(first);
    fireEvent.click(second);
    expect(sum()).toBeNull();
    check();
    expect(sum()).not.toBeNull();
  });

  it('is not shown early on a laptop either, and stands in the verdict there', () => {
    onLaptop();
    const { cards, sums, group, check } = openAt(LIVE_SUM_PUZZLES);
    fireEvent.click(cards()[0]);
    expect(sums()).toHaveLength(0);
    check();
    expect(sums()).toHaveLength(1);
    expect(group()!.contains(sums()[0])).toBe(true);
  });

  it('says so on the third puzzle, and on no other', () => {
    const { container, page } = open();
    const said: number[] = [];
    TAUGHT.forEach((puzzle, n) => {
      const note = container.querySelector('[data-sum-now-waits]');
      if (note) {
        said.push(n);
        expect(note.textContent).toBe(SUM_NOW_WAITS);
      }
      solvePuzzle(page, container, puzzle);
      advance(page);
    });
    expect(said).toEqual([LIVE_SUM_PUZZLES]);
  });

  it('never follows the cards in the Ítarefni puzzles, which are counted from one again', () => {
    const { container, page, cards, sum } = open();
    solveTaught(page, container);
    openExtras(page);
    fireEvent.click(cards()[0]);
    expect(sum()).toBeNull();
    expect(container.querySelector('[data-sum-now-waits]')).toBeNull();
  });
});

describe('hess-law level 2 summed equation, under a verdict', () => {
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
    const { cards, sum, check, verdict } = openAt(LIVE_SUM_PUZZLES);
    fireEvent.click(cards()[0]);
    check();
    expect(sum()).not.toBeNull();
    expect(verdict()).toMatch(/^✗\s*Rangt/);

    turn(cards()[0]);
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
    playAll(page, (puzzle) => {
      solvePuzzle(page, container, puzzle);
      expect(page.getByText('Rétt!')).toBeTruthy();

      const { reactants, products } = puzzle.targetEquation;
      expect(read(sum()), puzzle.title).toContain(`${reactants}→${products}`);
      // A puzzle is a puzzle because something has to cancel.
      expect(read(container.querySelector('[data-cancelled]')), puzzle.title).toMatch(
        /^Stytt(i|a)st út: /
      );
      expect(flagged()).toEqual([]);
    });
  });

  it('agrees in number with what cancels', () => {
    const { container, page } = open();
    const seen = new Set<string>();
    playAll(page, (puzzle) => {
      solvePuzzle(page, container, puzzle);
      const line = read(container.querySelector('[data-cancelled]'));
      const count = line.split(/, | og /).length;
      expect(line.startsWith(count === 1 ? 'Styttist út: ' : 'Styttast út: '), line).toBe(true);
      seen.add(count === 1 ? 'one' : 'many');
    });
    // Both forms are in use, so both are held.
    expect([...seen].sort()).toEqual(['many', 'one']);
  });
});
