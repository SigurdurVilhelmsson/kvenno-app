import { fireEvent, within } from '@testing-library/react';

import { acidInWords } from '../components/ChainView';
import type { Item } from '../components/tasks';
import { MIXED_ITEMS } from '../data/aefing';
import { FITUSYRUR_ITEMS, READ_ROWS, readingOf } from '../data/fitusyrur';
import { CLASSES, FLOKKAR_ITEMS } from '../data/flokkar';
import { SOAP_ITEMS } from '../data/sapa';
import { ESTER_BONDS, FAT_ITEMS, PARTS_ROWS } from '../data/thriglyserid';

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
  const type = (text: string) =>
    fireEvent.change(ui.getByRole('textbox'), { target: { value: text } });
  const verdict = () => container.querySelector('.feedback-panel')?.textContent ?? '';
  const item = () => container.querySelector('[data-item]')!.getAttribute('data-item');
  const next = () => press(has('Næsta') ? 'Næsta' : 'Sjá niðurstöður');
  return { container, ui, press, has, pick, choose, type, verdict, item, next };
}

export type Player = ReturnType<typeof player>;

const other = (options: readonly string[], answer: string) =>
  options.find((option) => option !== answer)!;

/** Fills in the rows of an answer in parts, the first of them wrong where the answer is to be. */
const fill = (
  game: Player,
  rows: readonly { key: string; options: readonly string[] }[],
  answers: readonly string[],
  right: boolean
) =>
  rows.forEach(({ key, options }, index) =>
    game.choose(
      right || index > 0 ? answers[index] : other(options, answers[index]),
      game.container.querySelector(`[data-row="${key}"]`)!
    )
  );

/** Presses the option whose drawing is described so. */
const drawing = (game: Player, words: RegExp | string) => {
  const option = game.ui
    .getAllByRole('radio')
    .find((radio) => radio.querySelector('svg')!.getAttribute('aria-label')!.match(words));
  if (!option) throw new Error(`No drawing is ${words}`);
  fireEvent.click(option);
};

/** Marks these bonds and no others. */
export function mark(game: Player, wanted: readonly string[]) {
  for (const bond of game.container.querySelectorAll('[data-marking] button[data-bond]')) {
    const on = bond.getAttribute('aria-pressed') === 'true';
    if (on !== wanted.includes(bond.getAttribute('data-bond')!)) fireEvent.click(bond);
  }
}

/** Fills in an answer to an item, right or wrong, and does not press `Athuga`. */
export function answer(game: Player, item: Item, right: boolean): void {
  switch (item.kind) {
    case 'read': {
      const reading = readingOf(item.acid);
      return fill(
        game,
        READ_ROWS,
        READ_ROWS.map(({ key }) => reading[key]),
        right
      );
    }
    case 'parts':
      return fill(
        game,
        PARTS_ROWS,
        item.fat.map(({ name }) => name),
        right
      );
    case 'mark':
      return mark(game, right ? ESTER_BONDS : ESTER_BONDS.slice(1));
    case 'pick':
      return drawing(
        game,
        acidInWords(
          right ? item.answer : item.options.find(({ acid }) => acid !== item.answer)!.acid
        )
      );
    case 'class':
      return game.choose(
        CLASSES[right ? item.answer : item.answer === 'vax' ? 'fita' : 'vax'].name
      );
    case 'number':
      return void game.type(right ? item.number.target.printed.text : '2');
    case 'picture':
      return drawing(game, right ? /hausarnir úti/ : /Hausar sápunnar/);
    case 'choice':
      return game.choose(
        item.choice.options.find(({ correct }) => Boolean(correct) === right)!.text
      );
  }
}

export const ITEMS = {
  fitusyrur: FITUSYRUR_ITEMS,
  thriglyserid: FAT_ITEMS,
  flokkar: FLOKKAR_ITEMS,
  sapa: SOAP_ITEMS,
  aefing: MIXED_ITEMS,
} satisfies Record<string, readonly Item[]>;
