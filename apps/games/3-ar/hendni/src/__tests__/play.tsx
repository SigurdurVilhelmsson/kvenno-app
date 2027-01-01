import { fireEvent, within } from '@testing-library/react';

import type { Relation } from '@shared/engine/chirality';
import { centresOf } from '@shared/engine/chirality';

import { PAIR_ITEMS, RELATION_WORDS, relationIn, USE_ITEMS } from '../data/handhverfur';
import { GROUP_COUNTS, GROUP_ROUNDS, rightCount } from '../data/hopar';
import { CENTRE_ROUNDS, moleculeOf } from '../data/midjur';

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
  const verdict = () => container.querySelector('.feedback-panel')?.textContent ?? '';
  const item = () => container.querySelector('[data-item]')!.getAttribute('data-item');
  const next = () => press(has('Næsta') ? 'Næsta' : 'Sjá niðurstöður');
  return { container, ui, press, has, pick, choose, verdict, item, next };
}

export type Player = ReturnType<typeof player>;

/** Marks these carbons in the drawing and no others. */
export function mark(game: Player, wanted: readonly number[]) {
  for (const carbon of game.container.querySelectorAll('[data-marking] [data-atom]')) {
    const on = carbon.getAttribute('aria-pressed') === 'true';
    if (on !== wanted.includes(Number(carbon.getAttribute('data-atom')))) fireEvent.click(carbon);
  }
}

const by = <T extends { id: string }>(items: readonly T[], id: string): T =>
  items.find((item) => item.id === id)!;

/** Fills in an answer to the item with this id, right or wrong, and does not press `Athuga`. */
export const ENTER = {
  hopar(game: Player, id: string, right: boolean) {
    const count = rightCount(by(GROUP_ROUNDS.flat(), id));
    game.choose(String(right ? count : GROUP_COUNTS.find((other) => other !== count)));
  },
  midjur(game: Player, id: string, right: boolean) {
    const mol = moleculeOf(by(CENTRE_ROUNDS.flat(), id));
    const centres = centresOf(mol);
    if (right && centres.length === 0) return game.press('Engin hendnimiðja');
    // Wrong is a carbon at the end of the chain beside the centres.
    const end = mol.atoms.find(({ element, id }) => element === 'C' && !centres.includes(id))!.id;
    mark(game, right ? centres : [...centres, end]);
  },
  handhverfur(game: Player, id: string, right: boolean) {
    const pair = PAIR_ITEMS.find((item) => item.id === id);
    if (pair) {
      const relations = Object.keys(RELATION_WORDS) as Relation[];
      const wanted = relations.find((each) => (each === relationIn(pair)) === right)!;
      return game.choose(RELATION_WORDS[wanted]);
    }
    const { options } = by(USE_ITEMS, id);
    game.choose(options.find(({ correct }) => Boolean(correct) === right)!.text);
  },
};
