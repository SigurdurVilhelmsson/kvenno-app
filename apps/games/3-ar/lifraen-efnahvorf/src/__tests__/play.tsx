import { fireEvent, within } from '@testing-library/react';

import { MARKED_ITEMS, REASONS } from '../data/hverGefur';
import { PATH_ITEMS } from '../data/leidir';
import { ARROW_TASKS } from '../data/orvar';
import { rightSwap, SWAP_ITEMS } from '../data/skipti';
import type { Source } from '../engine/push';

/** A text as the screen reads it: the braces that keep a part on one line are not written. */
export const onScreen = (text: string) => text.replace(/[{}]/g, '');

/**
 * Plays the game through its real buttons. Queries are scoped to the render's container because
 * the repo runs vitest with `retry: 2`.
 */
export function player(container: HTMLElement) {
  const ui = within(container);
  const press = (name: string | RegExp) => fireEvent.click(ui.getByRole('button', { name }));
  const has = (name: string) => ui.queryByRole('button', { name }) !== null;
  const pick = (selector: string) => {
    const found = container.querySelector(selector);
    if (!found) throw new Error(`Nothing on screen matches ${selector}`);
    fireEvent.click(found);
  };
  const choose = (text: string) => {
    const option = ui
      .getAllByRole('radio')
      .find((radio) => radio.textContent!.trim() === onScreen(text));
    if (!option) throw new Error(`No option says ${text}`);
    fireEvent.click(option);
  };
  /** A place in a drawing with its electrons: an atom or a bond. */
  const place = (at: Source) =>
    pick('atom' in at ? `[data-press-atom="${at.atom}"]` : `[data-press-bond="${at.bond}"]`);

  const verdict = () => container.querySelector('.feedback-panel')?.textContent ?? '';
  const item = () => container.querySelector('[data-item]')!.getAttribute('data-item');
  const next = () => press(has('Næsta') ? 'Næsta' : 'Sjá niðurstöður');
  return { container, ui, press, has, pick, choose, place, verdict, item, next };
}

type Player = ReturnType<typeof player>;

/** Fills in an answer to the item with this id, right or wrong, and does not press `Athuga`. */
export const ENTER = {
  hver(game: Player, id: string, right: boolean) {
    const { answer } = MARKED_ITEMS.find((item) => item.id === id)!;
    game.choose(REASONS.find((reason) => (reason.id === answer) === right)!.text);
  },
  orvar(game: Player, id: string, right: boolean) {
    const task = ARROW_TASKS.find((each) => each.id === id)!;
    while (
      !(game.ui.getByRole('button', { name: 'Eyða síðustu ör' }) as HTMLButtonElement).disabled
    )
      game.press('Eyða síðustu ör');
    const [{ from, to }] = task.arrows;
    // Wrong is half of the answer or, where one arrow is all of it, that arrow turned round.
    const other = 'atom' in from ? from.atom : from.bond.split('-').find((id) => id !== to)!;
    const arrows = right
      ? task.arrows
      : task.arrows.length > 1
        ? [task.arrows[0]]
        : [{ from: { atom: to }, to: other }];
    for (const arrow of arrows) {
      game.place(arrow.from);
      game.place({ atom: arrow.to });
    }
  },
  skipti(game: Player, id: string, right: boolean) {
    const item = SWAP_ITEMS.find((each) => each.id === id)!;
    const { breaks, attacks } = rightSwap(item);
    const figure = (side: number) =>
      `[aria-label="Efnin sem hvarfast"] > div:nth-child(${side + 1}) figure`;
    game.press(/^Tengi( ✓)?$/);
    const bond = right ? breaks.bond : breaks.bond === 0 ? 1 : breaks.bond - 1;
    game.pick(`${figure(breaks.side)} [data-press-bond="${bond}"]`);
    game.press(/^Atóm( ✓)?$/);
    game.pick(`${figure(attacks.side)} [data-press-atom="${attacks.atom}"]`);
  },
  leidir(game: Player, id: string, right: boolean) {
    const item = PATH_ITEMS.find((each) => each.id === id)!;
    game.choose(item.options.find(({ correct }) => Boolean(correct) === right)!.text);
  },
};
