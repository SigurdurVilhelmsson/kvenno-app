import { fireEvent, within } from '@testing-library/react';

import { ATTACKED, MIXED_ITEMS, RING_CENTRES, type MixedItem } from '../data/aefing';
import { POLYMER_ITEMS } from '../data/fjolsykrur';
import { RING_ITEMS, settable, targetOf, type BuildItem } from '../data/hringur';
import { CHAIN_ITEMS, classOf, ROWS, type ChainItem } from '../data/kedja';
import {
  BOND_ROWS,
  DOUBLE_ITEMS,
  OPEN_OPTIONS,
  openAnswer,
  type BondItem,
  type OpenItem,
} from '../data/tvisykrur';
import { bondName, carbonylCarbon, pointsUp } from '../engine/sugar';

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
  const choose = (text: string, within: Element = container) => {
    const option = [...within.querySelectorAll('[role="radio"]')].find(
      (radio) => radio.textContent!.trim() === onScreen(text)
    );
    if (!option) throw new Error(`No option says ${text}`);
    fireEvent.click(option);
  };
  const verdict = () => container.querySelector('.feedback-panel')?.textContent ?? '';
  const item = () => container.querySelector('[data-item]')!.getAttribute('data-item');
  const next = () => press(has('Næsta') ? 'Næsta' : 'Sjá niðurstöður');
  return { container, ui, press, has, pick, choose, verdict, item, next };
}

export type Player = ReturnType<typeof player>;

const other = (options: readonly string[], answer: string) =>
  options.find((option) => option !== answer)!;

/** Fills in a row of an answer in parts. */
const row = (game: Player, key: string, option: string) =>
  game.choose(option, game.container.querySelector(`[data-row="${key}"]`)!);

const classify = (game: Player, item: ChainItem, right: boolean) => {
  const answer = classOf(item.chain);
  for (const { key, options } of ROWS)
    row(game, key, right || key !== 'series' ? answer[key]! : other(options, answer[key]!));
};

/** Sets every OH, the first of them the wrong way round where the answer is to be wrong. */
export function build(game: Player, item: BuildItem, right: boolean) {
  const ring = targetOf(item);
  settable(ring).forEach((carbon, index) => {
    const up = pointsUp(
      ring.carbons.find(({ number }) => number === carbon)!,
      'OH'
    );
    const wanted = right || index > 0 ? up : !up;
    const button = () =>
      game.container.querySelector(`[data-building] button[data-carbon="${carbon}"]`)!;
    const says = () => button().getAttribute('aria-label')!;
    for (let tries = 0; tries < 2 && !says().endsWith(wanted ? 'upp' : 'niður'); tries += 1)
      fireEvent.click(button());
  });
}

const bond = (game: Player, item: BondItem, right: boolean) => {
  const [form, carbons] = bondName(item.sugar).split('-');
  row(game, 'form', right ? form : other(BOND_ROWS[0].options, form));
  row(game, 'carbons', carbons);
};

const opens = (game: Player, item: OpenItem, right: boolean) =>
  game.choose(OPEN_OPTIONS.find(({ id }) => (id === openAnswer(item)) === right)!.text);

interface Options {
  options: readonly { text: string; correct?: boolean }[];
}
const pickOne = (game: Player, { options }: Options, right: boolean) =>
  game.choose(options.find(({ correct }) => Boolean(correct) === right)!.text);

/** Marks these carbons in the ring and no others. */
export function mark(game: Player, wanted: readonly number[]) {
  for (const carbon of game.container.querySelectorAll('[data-marking] button[data-carbon]')) {
    const on = carbon.getAttribute('aria-pressed') === 'true';
    if (on !== wanted.includes(Number(carbon.getAttribute('data-carbon')))) fireEvent.click(carbon);
  }
}

const mixed = (game: Player, item: MixedItem, right: boolean) => {
  switch (item.kind) {
    case 'centres':
      return mark(game, right ? RING_CENTRES : [...RING_CENTRES, 6]);
    case 'attacked': {
      const carbons = game.container.querySelectorAll('[data-marking] button[data-atom]');
      return fireEvent.click(carbons[carbonylCarbon(ATTACKED.chain) - (right ? 1 : 0)]);
    }
    case 'choice':
      return pickOne(game, item.choice, right);
    case 'class':
      return classify(game, item, right);
    case 'build':
      return build(game, item, right);
    case 'bond':
      return bond(game, item, right);
    case 'open':
      return opens(game, item, right);
  }
};

const by = <T extends { id: string }>(items: readonly T[], id: string): T =>
  items.find((item) => item.id === id)!;

/** Fills in an answer to the item with this id, right or wrong, and does not press `Athuga`. */
export const ENTER = {
  kedja: (game: Player, id: string, right: boolean) => classify(game, by(CHAIN_ITEMS, id), right),
  hringur(game: Player, id: string, right: boolean) {
    const item = by(RING_ITEMS, id);
    if ('choice' in item) return pickOne(game, item.choice, right);
    if (!('others' in item)) return build(game, item, right);
    const name = right ? item.sugar.name : item.others[0].name;
    // The options are drawings with the name under each.
    const option = game.ui.getAllByRole('radio').find((radio) => radio.textContent!.includes(name));
    fireEvent.click(option!);
  },
  tvisykrur(game: Player, id: string, right: boolean) {
    const item = by(DOUBLE_ITEMS, id);
    if (item.kind === 'bond') return bond(game, item, right);
    if (item.kind === 'open') return opens(game, item, right);
    pickOne(game, item.choice, right);
  },
  fjolsykrur: (game: Player, id: string, right: boolean) =>
    pickOne(game, by(POLYMER_ITEMS, id).choice, right),
  aefing: (game: Player, id: string, right: boolean) => {
    mixed(game, by(MIXED_ITEMS, id), right);
  },
};
