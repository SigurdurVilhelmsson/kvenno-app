// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { Level2, NOT_POSITIVE, UNREADABLE } from '../components/Level2';
import {
  TITLES,
  check,
  entryAlert,
  field,
  retry,
  setup,
  verdict,
  verdictText,
  write,
} from './play';

/**
 * What part 2 shows after Athuga.
 *
 * - The worked solution was once printed twice after every answer: in
 *   FeedbackPanel's "Af hverju?" and again in the "Útreikningur" box beneath
 *   it. It is printed once, and only when the answer is out, since its last
 *   line is the answer (`docs/game-ux-standard.md`).
 * - An answer the parser could not read did nothing at all: no feedback, no
 *   message, the button still live. It is asked for again under the field,
 *   and is not a try.
 * - The reference card gave no molar volume: on a replay, which skips the
 *   teaching page, nothing on screen gave what a gas question needs.
 */

setup();

function start() {
  return render(<Level2 title={TITLES[2]} onBack={vi.fn()} onComplete={vi.fn()} initialProgress />);
}

/** Every worked solution stands under this, and the reference card does not. */
const SOLUTION_HEADING = 'Útreikningur';

function count(text: string, needle: string): number {
  return text.split(needle).length - 1;
}

describe('Part 2 feedback', () => {
  it('prints the worked solution once, and only when the answer is out', () => {
    const { container } = start();
    write('0,000001');
    check();
    expect(verdictText()).toContain('Rangt');
    expect(count(container.textContent ?? '', SOLUTION_HEADING)).toBe(0);

    retry();
    write('0,000002');
    check();
    expect(verdictText()).toContain(SOLUTION_HEADING);
    // The first problem of every run is one of mass: its line opens on the molar mass.
    expect(verdictText()).toMatch(/Mólmassi \S+: [\d,]+ g\/mól/);
    expect(count(container.textContent ?? '', SOLUTION_HEADING)).toBe(1);
    // The reason is in the open: the panel's "Af hverju?" starts expanded.
    expect(verdictText()).toContain('Rétt svar er');
  });

  it('asks again when an answer cannot be read, instead of doing nothing', () => {
    start();
    // Half a power of ten: the parser refuses it rather than grade the mantissa.
    write('3,5 × 10');
    check();
    expect(entryAlert()).toBe(UNREADABLE);
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(verdict()).toBeNull();

    // Typing again clears it.
    write('3,5');
    expect(entryAlert()).toBeNull();
  });

  it('asks again for zero or less, which no amount here is', () => {
    start();
    write('0');
    check();
    expect(entryAlert()).toBe(NOT_POSITIVE);
    expect(verdict()).toBeNull();
    write('-2');
    check();
    expect(entryAlert()).toBe(NOT_POSITIVE);
    expect(verdict()).toBeNull();
  });

  it('opens the periodic table, which four of its ten problems need', () => {
    start();
    fireEvent.click(screen.getByRole('button', { name: 'Lotukerfið' }));
    expect(screen.getByRole('dialog', { name: 'Lotukerfið' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Loka lotukerfinu' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement?.textContent).toBe('Lotukerfið');
  });

  it('keeps the three conversion factors beside the question', () => {
    const { container } = start();
    const question = container.querySelector('#molmassi-l2-question');
    // In one column the card stands above the question, which is against the field.
    const card = question?.previousElementSibling;
    expect(card?.querySelector('h2')?.textContent).toBe('Umreikningsstuðlar');
    // In words: `(1 mól / M g)` read as magnesium.
    expect(card?.textContent).toContain('mólmassi í g / 1 mól');
    expect(card?.textContent).toContain('6,022 × 10²³ eindir / 1 mól');
    // The molar volume never stands without its conditions.
    expect(card?.textContent).toContain('gas við STP og mól22,4 L / 1 mól');
  });

  it('names the unit of the answer beside the field', () => {
    start();
    // The first problem of every run asks for moles from grams.
    expect(field().labels?.[0]?.textContent).toBe('Svar (mól):');
  });
});
