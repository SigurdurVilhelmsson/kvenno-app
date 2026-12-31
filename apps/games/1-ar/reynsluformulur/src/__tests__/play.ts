import { fireEvent, within } from '@testing-library/react';

import { AEFA_ITEMS, type TableItem } from '../components/aefaItems';
import { BEITA_EXTRAS, BEITA_TAUGHT, type BeitaItem } from '../components/beitaItems';
import { solveCombustion } from '../data/combustion';
import { ATOMS, BURNING, CRUCIBLE_PAGE, LONGER } from '../data/deigla';

/**
 * How the tests play parts 2 and 3: through the fields and buttons a student
 * uses, with the answers worked out from the same data the screens read.
 */

const comma = (n: number, decimals: number) => n.toFixed(decimals).replace('.', ',');

export const press = (container: HTMLElement, name: string) =>
  fireEvent.click(within(container).getByRole('button', { name }));

/** Kanna's first four pages, each prediction right, up to the page with the compounds. */
export function playCrucible(container: HTMLElement) {
  const predict = ({ options, outcome }: typeof BURNING) => {
    const { label } = options.find(({ id }) => id === outcome)!;
    fireEvent.click(within(container).getByRole('radio', { name: label }));
    press(container, 'Sjá hvað gerist');
    press(container, 'Áfram');
  };
  predict(BURNING);
  for (let i = 0; i < 3; i++) press(container, CRUCIBLE_PAGE.heat);
  press(container, CRUCIBLE_PAGE.stop);
  press(container, 'Áfram');
  predict(LONGER);
  predict(ATOMS);
}

/** Types into every field of the column on screen: the right values, or `value` in each. */
export function fillColumn(
  container: HTMLElement,
  item: TableItem,
  columnIndex: number,
  value?: string
) {
  const column = item.columns[columnIndex];
  for (const element of item.rows) {
    fireEvent.change(within(container).getByLabelText(`${column.label} fyrir ${element}`), {
      target: { value: value ?? comma(column.expected(element), column.decimals + 1) },
    });
  }
}

/**
 * One compound of part 2, start to finish. `wrongTries` wrong checks are made on
 * the first column before it is answered right: one leaves the compound
 * counting, two print the values, and it no longer counts.
 */
export function playTable(container: HTMLElement, item: TableItem, wrongTries = 0) {
  item.columns.forEach((_, columnIndex) => {
    if (columnIndex === 0) {
      for (let i = 0; i < wrongTries; i++) {
        fillColumn(container, item, 0, '0');
        press(container, 'Athuga');
        press(container, 'Reyna aftur');
      }
    }
    fillColumn(container, item, columnIndex);
    press(container, 'Athuga');
  });
}

/** Part 2 from compound `from` up to, not including, compound `to`, all right. */
export function playTables(container: HTMLElement, from: number, to: number) {
  for (let i = from; i < to; i++) {
    playTable(container, AEFA_ITEMS[i]);
    press(container, 'Næsta');
  }
}

/** Types an answer to the part 3 problem on screen: the right one, or the one given. */
export function answerBeita(
  container: HTMLElement,
  item: BeitaItem,
  given?: { n?: string; c?: number; h?: number }
) {
  const ui = within(container);
  if (item.kind === 'molecular') {
    fireEvent.change(ui.getByLabelText('n ='), {
      target: { value: given?.n ?? String(item.problem.n) },
    });
  } else {
    const solved = solveCombustion(item.problem);
    const target = solved.molecular ?? solved.empirical;
    fireEvent.change(ui.getByLabelText('Fjöldi C'), {
      target: { value: String(given?.c ?? target.C) },
    });
    fireEvent.change(ui.getByLabelText('Fjöldi H'), {
      target: { value: String(given?.h ?? target.H) },
    });
  }
  press(container, 'Athuga');
}

/** Part 3's problems from `from` up to, not including, `to`, all right. */
export function playBeita(
  container: HTMLElement,
  from: number,
  to: number,
  items: BeitaItem[] = BEITA_TAUGHT
) {
  for (let i = from; i < to; i++) {
    answerBeita(container, items[i]);
    press(container, i === items.length - 1 ? 'Sjá niðurstöður' : 'Næsta');
  }
}

/** From part 3's teaching page, through its counted problems, to the first Ítarefni problem. */
export function openCombustion(container: HTMLElement) {
  press(container, 'Byrja');
  playBeita(container, 0, BEITA_TAUGHT.length);
  press(container, 'Opna ítarefni');
  press(container, 'Byrja');
  return BEITA_EXTRAS;
}
