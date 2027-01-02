import { fireEvent, within } from '@testing-library/react';

import type { AnyTask } from '@shared/components/Sections';
import { parseFormula } from '@shared/utils';

export const onScreen = (text: string) => text.replace(/[{}]/g, '');

/** The number that belongs in a blank, read from the finished line the task gives as its answer. */
function inBlank(name: string, answer: string): string {
  const [, kind, formula] = name.match(/^(Stuðull við|Fjöldi) (.+)$/)!;
  if (kind === 'Fjöldi')
    return String(parseFormula(answer).find(({ symbol }) => symbol === formula)!.count);
  const term = answer.split(/ [+→] /).find((part) => part.replace(/^\d+/, '') === formula)!;
  return term.match(/^\d+/)?.[0] ?? '1';
}

/** Plays a review through its real buttons, whatever kind of item comes up. */
export function player(container: HTMLElement, tasks: readonly AnyTask[]) {
  const ui = within(container);
  const has = (name: string) => ui.queryByRole('button', { name }) !== null;
  const press = (name: string | RegExp) => fireEvent.click(ui.getByRole('button', { name }));
  const itemId = () => container.querySelector('[data-item]')!.getAttribute('data-item')!;
  const task = () => tasks.find(({ id }) => id === itemId())!;
  const answer = (right: boolean) => {
    const item = task();
    const radios = ui.queryAllByRole('radio');
    if (radios.length > 0) {
      fireEvent.click(
        radios.find((radio) => (radio.textContent!.trim() === onScreen(item.answer)) === right)!
      );
      return;
    }
    const boxes = ui.getAllByRole('textbox') as HTMLInputElement[];
    for (const box of boxes) {
      const name = box.getAttribute('aria-label') ?? '';
      const blank = /^(Stuðull við|Fjöldi) /.test(name) && boxes.length > 1;
      const value = blank
        ? right
          ? inBlank(name, item.answer)
          : '9'
        : right
          ? item.answer.split(' ')[0]
          : '7777';
      fireEvent.change(box, { target: { value } });
    }
  };
  return {
    container,
    ui,
    has,
    press,
    itemId,
    task,
    answer,
    verdict: () => container.querySelector('.feedback-panel')?.textContent ?? '',
    next: () => press(has('Næsta') ? 'Næsta' : 'Sjá niðurstöður'),
  };
}
