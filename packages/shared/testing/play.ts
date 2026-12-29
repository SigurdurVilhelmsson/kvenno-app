import { fireEvent, within } from '@testing-library/react';

import type { CustomItem, PracticeItem, PredictionCard } from '../components';
import { formatDecimal } from '../utils';

/** What a power of ten is typed as: `1,13` and `4`. */
const split = (value: number) => {
  const exponent = Math.floor(Math.log10(value));
  return { mantissa: formatDecimal(value / 10 ** exponent, 2), exponent: String(exponent) };
};

/** A text as it stands on screen, without the braces that keep a part of it on one line. */
export const shown = (text: string) => text.replace(/[{}]/g, '');

/** Answers a `custom` item in the game's own control, right or wrong. */
export type AnswerCustom = (container: HTMLElement, item: CustomItem, right: boolean) => void;

const noCustom: AnswerCustom = (_, item) => {
  throw new Error(`no way to answer ${item.id}`);
};

/**
 * Plays a part built on `ItemPractice` or `UncountedPages` through its real buttons. Queries are
 * scoped to the render's container because the repo runs vitest with `retry: 2`.
 */
export function player(container: HTMLElement, answerCustom: AnswerCustom = noCustom) {
  const ui = within(container);
  const press = (name: string | RegExp) => fireEvent.click(ui.getByRole('button', { name }));
  const has = (name: string) => ui.queryByRole('button', { name }) !== null;
  const type = (box: HTMLElement, value: string) => fireEvent.change(box, { target: { value } });

  /** Fills in an answer, the right one or a wrong one, and does not press `Athuga`. */
  const enter = (item: PracticeItem, right = true) => {
    switch (item.kind) {
      case 'choice': {
        const option = item.options.find((o) => Boolean(o.correct) === right)!;
        fireEvent.click(ui.getByRole('radio', { name: shown(option.text) }));
        break;
      }
      case 'several':
        for (const option of item.options) {
          const box = ui.getByRole('checkbox', { name: shown(option.text) });
          const wanted = right ? Boolean(option.correct) : !option.correct;
          if ((box.getAttribute('aria-checked') === 'true') !== wanted) fireEvent.click(box);
        }
        break;
      case 'number': {
        // A field with a power of ten has two boxes.
        const boxes = ui.getAllByRole('textbox');
        let at = 0;
        for (const field of item.fields) {
          const value = right ? field.answer : field.answer * 7 + 1.5;
          if (field.scientific) {
            const typed = split(value);
            type(boxes[at++], typed.mantissa);
            type(boxes[at++], typed.exponent);
          } else {
            type(boxes[at++], formatDecimal(value, 4));
          }
        }
        break;
      }
      case 'order':
        for (const placed of ui.queryAllByRole('button', { pressed: true })) {
          fireEvent.click(placed);
        }
        for (const thing of right ? item.order : [...item.order].reverse()) press(thing);
        break;
      case 'custom':
        answerCustom(container, item, right);
        break;
    }
  };

  /** Predicts something that does not happen, sees what does, and goes on. */
  const predict = (page: PredictionCard) => {
    const wrong = page.options.find((o) => o.id !== page.outcome)!;
    fireEvent.click(ui.getByRole('radio', { name: wrong.label as string }));
    if (container.textContent!.includes(shown(page.explanation))) {
      throw new Error('the explanation shows before the outcome');
    }
    press('Sjá hvað gerist');
    for (const words of ['Spáin stóðst ekki', shown(page.explanation)]) {
      if (!container.textContent!.includes(words)) throw new Error(`"${words}" is not on screen`);
    }
    press('Áfram');
  };

  const verdict = () => container.querySelector('.feedback-panel')?.textContent ?? '';
  const next = () => press(has('Næsta') ? 'Næsta' : 'Sjá niðurstöður');
  return { ui, press, has, enter, predict, verdict, next };
}
