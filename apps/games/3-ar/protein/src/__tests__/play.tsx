import { fireEvent, within } from '@testing-library/react';

import { aminoInWords, peptideInWords } from '../components/PeptideView';
import type { Item } from '../components/tasks';
import { MIXED_ITEMS } from '../data/aefing';
import { AMINO_ITEMS } from '../data/amino';
import { CLASSES } from '../data/aminos';
import { FORMS, formId, formInWords, HLEDSLA_ITEMS, rightForm } from '../data/hledsla';
import { peptideBonds, PEPTID_ITEMS, PLACES } from '../data/peptid';
import { HOLDS, LEVELS, UMBROT_ITEMS } from '../data/umbrot';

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

/** Presses the option whose drawing is described so. */
const drawing = (game: Player, words: string) => {
  const option = game.ui
    .getAllByRole('radio')
    .find((radio) => radio.querySelector('[aria-label]')!.getAttribute('aria-label') === words);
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
  const named = <Id extends string>(names: Record<Id, { name: string }>, wanted: Id) => {
    const ids = Object.keys(names) as Id[];
    game.choose(names[right ? wanted : ids.find((id) => id !== wanted)!].name);
  };
  switch (item.kind) {
    case 'part':
      return game.pick(`[data-part="${right ? item.answer : 'acid'}"]`);
    case 'class':
      return named(CLASSES, item.amino.class);
    case 'pair':
      return named(HOLDS, item.answer);
    case 'level':
      return named(LEVELS, item.answer);
    case 'pick':
      return drawing(
        game,
        aminoInWords(right ? item.answer : item.options.find((each) => each !== item.answer)!)
      );
    case 'fischer': {
      const { side, amine } = item.options.find(({ slip }) => (slip === undefined) === right)!;
      return drawing(
        game,
        `COOH efst, ${side} neðst og NH₂ til ${amine === 'left' ? 'vinstri' : 'hægri'}.`
      );
    }
    case 'form': {
      const wanted = rightForm(item);
      return drawing(game, formInWords(FORMS.find((form) => (formId(form) === wanted) === right)!));
    }
    case 'mark': {
      const bonds = peptideBonds(item.peptide);
      return mark(game, right ? bonds : bonds.slice(1));
    }
    case 'read':
      return PLACES.forEach((place, index) => {
        const wanted = item.peptide[index];
        const offered = item.offered[index];
        game.choose(
          (right || index > 0 ? wanted : offered.find((each) => each !== wanted)!).short,
          game.container.querySelector(`[data-row="${place}"]`)!
        );
      });
    case 'peptide': {
      const { peptide, turned } = item.options.find(({ slip }) => (slip === undefined) === right)!;
      return drawing(game, peptideInWords(peptide, turned));
    }
    case 'number':
      return void game.type(right ? item.number.target.printed.text : '2');
    case 'choice':
      return game.choose(
        item.choice.options.find(({ correct }) => Boolean(correct) === right)!.text
      );
  }
}

export const ITEMS = {
  aminosyrur: AMINO_ITEMS,
  hledsla: HLEDSLA_ITEMS,
  peptid: PEPTID_ITEMS,
  umbrot: UMBROT_ITEMS,
  aefing: MIXED_ITEMS,
} satisfies Record<string, readonly Item[]>;
