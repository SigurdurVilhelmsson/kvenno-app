/**
 * How the tests play Jafnvægistilraunin: by the buttons a student presses.
 *
 * `Næsta`, `Áfram` and an act at the bench ignore a press within 400 ms of appearing, and
 * `Athuga` one within 400 ms of `Reyna aftur`. A test presses at once, which no student
 * does, so `settle` moves the clock past the guard before each press. The file that uses
 * these turns fake timers on.
 */
import { act, fireEvent, screen, within } from '@testing-library/react';
import { vi } from 'vitest';

import {
  AT,
  items,
  LABS,
  PREDICTIONS,
  rackLabel,
  RECORD,
  TARGETS,
  type FieldKey,
  type ItemId,
  type LabItem,
  type LineId,
  type Prediction,
} from '../data/jafnvaegisbekkur';
import { GLASSES } from '../engine/jafnvaegisbekkur';

export const ORDER = items.map((item) => item.id);
export const LAST = ORDER[ORDER.length - 1];
export const COUNT = items.length;

/** Past the 400 ms in which Næsta, Áfram and an act at the bench ignore a second press. */
export const settle = () => act(() => vi.advanceTimersByTime(450));

export const press = (name: string | RegExp) => {
  settle();
  fireEvent.click(screen.getByRole('button', { name }));
};
export const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
export const pick = (text: string) =>
  fireEvent.click(
    screen.getAllByRole('radio').find((option) => option.textContent?.endsWith(text))!
  );

export const record = () => screen.getByRole('table', { name: 'Mæliblað' });
/** What is written on each line of the Mæliblað, top to bottom; a dot where nothing is yet. */
export const lines = () =>
  RECORD.map(
    ({ label }) =>
      within(
        within(record())
          .getAllByRole('row')
          .find((row) => within(row).queryByRole('rowheader')?.textContent?.startsWith(label))!
      ).getByRole('cell').textContent
  );
export const EMPTY = RECORD.map(() => '·');
/** The Mæliblað with the lines named filled in. */
export const filled = (...keys: LineId[]) =>
  RECORD.map(({ key, value }) => (keys.includes(key) ? value : '·'));

export const page = () => document.body.textContent ?? '';
export const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' });
export const action = () => document.querySelector('[data-lab-action]') as HTMLElement | null;
export const check = () => screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
export const status = () => document.querySelector('[data-lab-status]')?.textContent ?? null;
export const picture = () =>
  document.querySelector('svg[role="img"]')?.getAttribute('aria-label') ?? null;

export const item = (id: ItemId): LabItem => items[AT[id]];
export const rightOf = (entry: LabItem) => entry.options!.find((option) => option.correct)!;
export const wrongOf = (entry: LabItem) => entry.options!.filter((option) => !option.correct);
export const shown = (key: string) => TARGETS[key as FieldKey].printed.text;

/** The five glasses once the changes up to glass `changed` have been made. */
export const rackAt = (changed: number) =>
  rackLabel(
    GLASSES.map((glass) => (glass.number <= changed ? glass.after : GLASSES[0].after)),
    GLASSES.map((glass) => glass.number <= changed && glass.precipitate)
  );

/** One act at the bench. */
export const doAct = () => {
  settle();
  fireEvent.click(action()!);
};
/** Every act of the lab that stands before an item's question. */
export const doLab = (entry: LabItem) => LABS[entry.lab!].actions.forEach(doAct);

/** The right answer to a typed item, in its fields. */
export const typeRight = (entry: LabItem) =>
  entry.fields!.forEach((field) => type(field.label, shown(field.key)));

/** One item, right at the first try. */
export function answer(id: ItemId) {
  const entry = item(id);
  if (entry.lab) doLab(entry);
  if (entry.options) pick(rightOf(entry).text);
  else typeRight(entry);
  press('Athuga');
}
export const forward = (id: ItemId) => press(id === LAST ? 'Sjá niðurstöður' : 'Næsta');

export const labelOf = (prediction: Prediction, id: string = prediction.outcome) =>
  prediction.options.find((option) => option.id === id)!.label;
/** One prediction: picked, seen and left. */
export const predict = (prediction: Prediction, label: string = labelOf(prediction)) => {
  fireEvent.click(screen.getByRole('radio', { name: label }));
  press('Sjá hvað gerist');
  press('Áfram');
};
/** The predictions that stand before an item, in their order, each as it turns out. */
export const before = (id: ItemId) =>
  PREDICTIONS.filter((prediction) => prediction.before === AT[id]);
export const predictBefore = (id: ItemId) =>
  before(id).forEach((prediction) => predict(prediction));

/** Everything up to an item's question or its lab: all right, each prediction as it turns out. */
export function playTo(id: ItemId) {
  for (const earlier of ORDER.slice(0, AT[id])) {
    predictBefore(earlier);
    answer(earlier);
    forward(earlier);
  }
  predictBefore(id);
}
/** The rest of the run from the item named, all right. Its own predictions are behind it. */
export function playFrom(id: ItemId) {
  ORDER.slice(AT[id]).forEach((later, i) => {
    if (i > 0) predictBefore(later);
    answer(later);
    forward(later);
  });
}
