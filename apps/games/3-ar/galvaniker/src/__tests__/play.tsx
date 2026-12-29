import { fireEvent, within } from '@testing-library/react';

import type { AnswerCustom } from '@shared/testing/play';

import { isLine } from '../data/kerritun';
import { kerritun, SIGNS } from '../engine/ker';

/** Sets a line of kerritun down, in place of whatever stands there. */
export function setLine(container: HTMLElement, pieces: readonly string[]) {
  const button = (name: string) => within(container).getByRole('button', { name });
  const undo = button('Taka síðasta');
  while (undo.getAttribute('aria-disabled') !== 'true') fireEvent.click(undo);
  for (const piece of pieces) {
    fireEvent.click(button(SIGNS.find(({ sign }) => sign === piece)?.name ?? piece));
  }
}

/** Kerritun is the one kind of item the shared player does not know. */
export const answerLine: AnswerCustom = (container, item, right) => {
  if (!isLine(item)) throw new Error(`no way to answer ${item.id}`);
  const line = kerritun(item.halves);
  setLine(container, right ? line : [...line].reverse());
};
