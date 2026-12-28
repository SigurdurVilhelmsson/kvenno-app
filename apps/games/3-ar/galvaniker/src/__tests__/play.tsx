import { fireEvent, within } from '@testing-library/react';

import type { PracticeItem } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { isLine } from '../data/kerritun';
import { kerritun, SIGNS } from '../engine/ker';

/** What a power of ten is typed as: `1,13` and `4`. */
const split = (value: number) => {
  const exponent = Math.floor(Math.log10(value));
  return { mantissa: formatDecimal(value / 10 ** exponent, 2), exponent: String(exponent) };
};

/**
 * Plays a counted section through its real buttons. Queries are scoped to the render's
 * container because the repo runs vitest with `retry: 2`.
 */
export function player(container: HTMLElement) {
  const ui = within(container);
  const press = (name: string | RegExp) => fireEvent.click(ui.getByRole('button', { name }));
  const has = (name: string) => ui.queryByRole('button', { name }) !== null;
  const type = (box: HTMLElement, value: string) => fireEvent.change(box, { target: { value } });

  /** Sets a line of kerritun down, in place of whatever stands there. */
  const setLine = (pieces: readonly string[]) => {
    const undo = ui.getByRole('button', { name: 'Taka síðasta' });
    while (undo.getAttribute('aria-disabled') !== 'true') fireEvent.click(undo);
    for (const piece of pieces) {
      press(SIGNS.find(({ sign }) => sign === piece)?.name ?? piece);
    }
  };

  /** Fills in an answer, the right one or a wrong one, and does not press `Athuga`. */
  const enter = (item: PracticeItem, right = true) => {
    switch (item.kind) {
      case 'choice': {
        const option = item.options.find((o) => Boolean(o.correct) === right)!;
        fireEvent.click(ui.getByRole('radio', { name: option.text.replace(/[{}]/g, '') }));
        break;
      }
      case 'several':
        for (const option of item.options) {
          const box = ui.getByRole('checkbox', { name: option.text });
          const wanted = right ? Boolean(option.correct) : !option.correct;
          if ((box.getAttribute('aria-checked') === 'true') !== wanted) fireEvent.click(box);
        }
        break;
      case 'number': {
        const boxes = ui.getAllByRole('textbox');
        const [field] = item.fields;
        const value = right ? field.answer : field.answer * 7 + 1.5;
        if (field.scientific) {
          const typed = split(value);
          type(boxes[0], typed.mantissa);
          type(boxes[1], typed.exponent);
        } else {
          type(boxes[0], formatDecimal(value, 4));
        }
        break;
      }
      case 'order': {
        for (const placed of ui.queryAllByRole('button', { pressed: true })) {
          fireEvent.click(placed);
        }
        for (const thing of right ? item.order : [...item.order].reverse()) press(thing);
        break;
      }
      case 'custom':
        if (!isLine(item)) throw new Error(`no way to answer ${item.id}`);
        setLine(right ? kerritun(item.halves) : [...kerritun(item.halves)].reverse());
        break;
    }
  };

  const verdict = () => container.querySelector('.feedback-panel')?.textContent ?? '';
  const next = () => press(has('Næsta') ? 'Næsta' : 'Sjá niðurstöður');
  return { ui, press, has, enter, setLine, verdict, next };
}
