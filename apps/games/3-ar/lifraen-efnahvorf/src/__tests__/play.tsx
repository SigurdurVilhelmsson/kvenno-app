import { fireEvent, within } from '@testing-library/react';

import { parseSmiles } from '@shared/engine/molecule';

import { ADD_ITEMS, cationDegree, degreeWord, type AddItem } from '../data/alagning';
import { NEW_GROUPS, RING_ITEMS, type RingItem } from '../data/bensen';
import { KIND_NAMES, MIXED, type Kind } from '../data/blandad';
import { MARKED_ITEMS, REASONS } from '../data/hverGefur';
import { PATH_ITEMS } from '../data/leidir';
import type { MoleculeChoice } from '../data/moleculeChoice';
import { ARROW_TASKS } from '../data/orvar';
import { KINDS, kindOf, REDOX_ITEMS, redoxOptions, type RedoxItem } from '../data/redox';
import { rightSwap, SWAP_ITEMS, type SwapItem } from '../data/skipti';
import { RADICAL_ITEMS } from '../data/stakeindir';
import { alkeneEnds, hydrogenGoesTo } from '../engine/addition';
import type { Source } from '../engine/push';
import { groupsOn, landsOn, ringOfSix } from '../engine/ring';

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

/** One way to answer each kind of task, right or wrong. */
const FILL = {
  swap(game: Player, item: SwapItem, right: boolean) {
    const { breaks, attacks } = rightSwap(item);
    const figure = (side: number) =>
      `[aria-label="Efnin sem hvarfast"] > div:nth-child(${side + 1}) figure`;
    game.press(/^Tengi( ✓)?$/);
    const bond = right ? breaks.bond : breaks.bond === 0 ? 1 : breaks.bond - 1;
    game.pick(`${figure(breaks.side)} [data-press-bond="${bond}"]`);
    game.press(/^Atóm( ✓)?$/);
    game.pick(`${figure(attacks.side)} [data-press-atom="${attacks.atom}"]`);
  },
  ring(game: Player, item: RingItem, right: boolean) {
    const mol = parseSmiles(item.smiles);
    const taken = groupsOn(mol).map(({ at }) => at);
    const free = ringOfSix(mol).filter((_, at) => !taken.includes(at));
    const lands = landsOn(mol);
    const wanted = right ? lands : free.filter((carbon) => !lands.includes(carbon));
    game.press(right ? item.adds : NEW_GROUPS.find((group) => group !== item.adds)!);
    for (const carbon of free) {
      const on = game.container.querySelector(`[data-ring] [data-atom="${carbon}"]`)!;
      if ((on.getAttribute('aria-pressed') === 'true') !== wanted.includes(carbon))
        fireEvent.click(on);
    }
  },
  add(game: Player, item: AddItem, right: boolean) {
    const mol = parseSmiles(item.smiles);
    const goes = hydrogenGoesTo(mol);
    const other = mol.atoms.find(({ id }) => !alkeneEnds(mol).includes(id))!.id;
    game.pick(`[data-alkene] [data-atom="${right ? goes[0] : other}"]`);
    game.press(degreeWord(cationDegree(item)));
  },
  redox(game: Player, item: RedoxItem, right: boolean) {
    const { name } = redoxOptions(item).find((option) => option.right === right)!;
    const label = [...game.container.querySelectorAll('[data-product-name]')].find(
      (each) => each.textContent === name
    )!;
    fireEvent.click(label.closest('[role="radio"]')!);
    const kind = KINDS.find(({ value }) => value === kindOf(item))!.text;
    if (game.has(kind)) game.press(kind);
  },
  choice(game: Player, { options }: MoleculeChoice, right: boolean) {
    game.choose(options.find(({ correct }) => Boolean(correct) === right)!.text);
  },
};

const by = <T extends { id: string }>(items: readonly T[], id: string): T =>
  items.find((item) => item.id === id)!;

/** Fills in an answer to the item with this id, right or wrong, and does not press `Athuga`. */
export const ENTER = {
  hver(game: Player, id: string, right: boolean) {
    const { answer } = by(MARKED_ITEMS, id);
    game.choose(REASONS.find((reason) => (reason.id === answer) === right)!.text);
  },
  orvar(game: Player, id: string, right: boolean) {
    const task = by(ARROW_TASKS, id);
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
  skipti: (game: Player, id: string, right: boolean) => FILL.swap(game, by(SWAP_ITEMS, id), right),
  leidir: (game: Player, id: string, right: boolean) =>
    FILL.choice(game, by(PATH_ITEMS, id), right),
  bensen: (game: Player, id: string, right: boolean) => FILL.ring(game, by(RING_ITEMS, id), right),
  alagning: (game: Player, id: string, right: boolean) => FILL.add(game, by(ADD_ITEMS, id), right),
  redox: (game: Player, id: string, right: boolean) => FILL.redox(game, by(REDOX_ITEMS, id), right),
  stakeindir: (game: Player, id: string, right: boolean) =>
    FILL.choice(game, by(RADICAL_ITEMS, id), right),
  blandad(game: Player, id: string, right: boolean) {
    const reaction = MIXED.find((each) => each.id === id);
    if (reaction) {
      const kinds = Object.keys(KIND_NAMES) as Kind[];
      game.choose(KIND_NAMES[kinds.find((kind) => (kind === reaction.kind) === right)!]);
      return;
    }
    const { product } = MIXED.find((each) => each.product.item.id === id)!;
    if (product.by === 'swap') FILL.swap(game, product.item, right);
    if (product.by === 'ring') FILL.ring(game, product.item, right);
    if (product.by === 'add') FILL.add(game, product.item, right);
    if (product.by === 'redox') FILL.redox(game, product.item, right);
    if (product.by === 'choice') FILL.choice(game, product.item, right);
  },
};
