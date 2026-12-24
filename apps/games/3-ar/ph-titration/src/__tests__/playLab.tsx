/**
 * How the tests play Ediksýrutilraunin: by the buttons a student presses.
 *
 * `Næsta`, `Áfram` and an act at the lab ignore a press within 400 ms of appearing, and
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
  RECORD,
  SHOWN,
  TARGETS,
  type ItemId,
  type LabItem,
  type LineId,
  type Prediction,
  type TargetKey,
} from '../data/ediksyrubekkur';

export const ORDER = items.map((item) => item.id);
export const LAST = ORDER[ORDER.length - 1];
export const COUNT = items.length;

/** Past the 400 ms in which Næsta, Áfram and an act at the lab ignore a second press. */
export const settle = () => act(() => vi.advanceTimersByTime(450));

export const press = (name: string | RegExp) => {
  settle();
  fireEvent.click(screen.getByRole('button', { name }));
};
export const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
export const type = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } });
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
export const hasVerdict = () => screen.queryByRole('group', { name: 'Niðurstaða' }) !== null;
export const action = () => document.querySelector('[data-lab-action]') as HTMLElement | null;
export const check = () => screen.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement;
export const status = () => document.querySelector('[data-lab-status]')?.textContent ?? null;
export const entryAlert = () => document.querySelector('[data-entry-alert]')?.textContent ?? null;
/** What each drawing on screen is read out as, in the order they stand. */
export const pictures = () =>
  [...document.querySelectorAll('svg[role="img"]')].map((svg) => svg.getAttribute('aria-label'));

export const item = (id: ItemId): LabItem => items[AT[id]];
export const rightOf = (entry: LabItem) => entry.options!.find((option) => option.correct)!;
export const wrongOf = (entry: LabItem) => entry.options!.filter((option) => !option.correct);

/** The two values read off the curve, as the Mæliblað records them. */
const READ_OFF: Record<string, string> = {
  jafngildi: SHOWN.equivalence.text,
  pka: SHOWN.pKa.text,
};
/** A typed field's value as the Mæliblað prints it. */
export const shown = (key: string): string =>
  key in TARGETS ? TARGETS[key as TargetKey].printed.text : READ_OFF[key];

/** The one field of a typed item. */
export const fieldOf = (id: ItemId) => item(id).fields![0];

/** One act at the lab. */
export const doAct = () => {
  settle();
  fireEvent.click(action()!);
};
/** Every act of the lab that stands before an item's question. */
export const doLab = (entry: LabItem) => LABS[entry.lab!].actions.forEach(doAct);

/** The right answer to a typed item, in its field. */
export const typeRight = (entry: LabItem) =>
  entry.fields!.forEach((one) => type(one.label, shown(one.key)));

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
/** The predictions that stand before an item, in their order. */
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
