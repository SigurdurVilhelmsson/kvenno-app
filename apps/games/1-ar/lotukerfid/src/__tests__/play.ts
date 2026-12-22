import { fireEvent, screen } from '@testing-library/react';

import { ELEMENTS, type Element } from '../data/elements';

/**
 * How a test plays a level: the fixed buttons of `docs/game-ux-standard.md`
 * and the parts of this game's own frame. jsdom has no layout and matches no
 * media query, so every screen is the one-column one.
 */

/** The question on screen. */
export const question = (): string =>
  document.getElementById('lotukerfid-question')?.textContent ?? '';

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

/** Leaves the teaching page. */
export const start = () => press('Byrja');
export const check = () => press('Athuga');
export const retry = () => press('Reyna aftur');
/** On to the next item, or to the result after the last. */
export const next = () => press(/^(Næsta|Sjá niðurstöður)$/);

/** The options of a multiple-choice item; empty where the answer is typed or a cell. */
export const options = () => screen.queryAllByRole<HTMLButtonElement>('radio');

/** The cell of the element with this sætistala. */
export const cell = (z: number) =>
  screen.getByRole<HTMLButtonElement>('button', { name: new RegExp(`, sætistala ${z}(,|$)`) });

/** The verdict group, or null before `Athuga`. */
export const verdict = () => screen.queryByRole('group', { name: 'Niðurstaða' });

/** The answer field of a typed item, or null. */
export const field = () => document.querySelector<HTMLInputElement>('#lotukerfid-answer');

export const bySymbol = (symbol: string): Element => ELEMENTS.find((e) => e.symbol === symbol)!;

/** Types into the answer field. */
export function type(value: string | number) {
  fireEvent.change(field()!, { target: { value: String(value) } });
}

/**
 * Answers the item on screen with whatever comes first: the first option, the
 * cell for vetni, or the number 1. Then `Athuga`. Says what it answered with.
 */
export function answerAnyhow(): 'option' | 'cell' | 'typed' {
  if (field()) {
    type(1);
    check();
    return 'typed';
  }
  const [first] = options();
  if (first) {
    fireEvent.click(first);
    check();
    return 'option';
  }
  fireEvent.click(cell(1));
  check();
  return 'cell';
}
