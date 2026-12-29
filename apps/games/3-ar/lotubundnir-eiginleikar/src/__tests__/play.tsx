import { fireEvent, within } from '@testing-library/react';

import { formatDecimal } from '@shared/utils';

import { LINE_VALUE } from '../data/linurit';
import { isPlot, type Item } from '../items';

/**
 * Plays a counted section through its real buttons. Queries are scoped to the render's
 * container because the repo runs vitest with `retry: 2`.
 */
export function player(container: HTMLElement) {
  const ui = within(container);
  const press = (name: string | RegExp) => fireEvent.click(ui.getByRole('button', { name }));
  const has = (name: string) => ui.queryByRole('button', { name }) !== null;

  /** Sets a point on the graph from the keyboard, half a unit at a time from the bottom. */
  const place = (symbol: string, value: number) => {
    const slider = ui.getByRole('slider', { name: symbol });
    fireEvent.keyDown(slider, { key: 'Home' });
    for (let i = 0; i < Math.round(value * 10); i++) fireEvent.keyDown(slider, { key: 'ArrowUp' });
  };

  /** Fills in an answer, the right one or a wrong one, and does not press `Athuga`. */
  const enter = (item: Item, right = true) => {
    switch (item.kind) {
      case 'choice': {
        const option = item.options.find((o) => Boolean(o.correct) === right)!;
        fireEvent.click(ui.getByRole('radio', { name: option.text }));
        break;
      }
      case 'number':
        item.fields.forEach((field, i) => {
          const value = right ? field.answer : field.answer + 1.5;
          fireEvent.change(ui.getAllByRole('textbox')[i], {
            target: { value: formatDecimal(value) },
          });
        });
        break;
      case 'order': {
        const things = right ? item.order : [...item.order].reverse();
        for (const placed of ui.queryAllByRole('button', { pressed: true })) {
          fireEvent.click(placed);
        }
        for (const thing of things) press(thing);
        break;
      }
      case 'custom':
        if (!isPlot(item)) throw new Error(`no way to answer ${item.id}`);
        for (const slider of ui.getAllByRole('slider')) {
          const z = Number(slider.getAttribute('data-point'));
          const value = LINE_VALUE[item.line](z);
          place(slider.getAttribute('aria-label')!, right ? value : value > 4 ? 1 : 8);
        }
        break;
    }
  };

  const verdict = () => container.querySelector('.feedback-panel')?.textContent ?? '';
  const next = () => press(has('Næsta') ? 'Næsta' : 'Sjá niðurstöður');
  return { ui, press, has, enter, verdict, next };
}
