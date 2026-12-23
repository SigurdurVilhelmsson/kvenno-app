import { fireEvent, within } from '@testing-library/react';

import { FRACTIONAL_PROBLEMS, MIXING_PROBLEMS, SOLUBILITY_PROBLEMS } from '../data/problems';

/**
 * How the tests play Æfa and Beita: by the labels and roles a student meets
 * (`docs/game-ux-standard.md`), scoped to one render's container. The repo runs
 * vitest with retries and no automatic cleanup, so a document-wide query can
 * find what a failed attempt left behind.
 */

const DIFFICULTY = { ledd: 0, mid: 1, thung: 2 } as const;

/** Æfa's problems in the order it serves them. */
export const AEFA_RUN = [...SOLUBILITY_PROBLEMS].sort(
  (a, b) => DIFFICULTY[a.difficulty] - DIFFICULTY[b.difficulty]
);

/** Beita's items in the order it serves them. */
export const BEITA_RUN = [
  ...MIXING_PROBLEMS.map((problem) => ({ kind: 'mixing' as const, problem })),
  ...FRACTIONAL_PROBLEMS.map((problem) => ({ kind: 'fractional' as const, problem })),
];

/** A value as the two fields would hold it, to three significant figures. */
export function asEntry(value: number) {
  const power = Math.floor(Math.log10(value));
  return {
    mantissa: (value / 10 ** power).toFixed(2).replace('.', ','),
    exponent: String(power),
  };
}

/** Types a value into Æfa's two fields. */
export function type(
  container: HTMLElement,
  value: number | { mantissa: string; exponent: string }
) {
  const entry = typeof value === 'number' ? asEntry(value) : value;
  fireEvent.change(within(container).getByLabelText('Tala'), {
    target: { value: entry.mantissa },
  });
  fireEvent.change(within(container).getByLabelText('Veldisvísir'), {
    target: { value: entry.exponent },
  });
}

export const button = (container: HTMLElement, name: string | RegExp) =>
  within(container).getByRole('button', { name });

export const press = (container: HTMLElement, name: string | RegExp) =>
  fireEvent.click(button(container, name));

export const has = (container: HTMLElement, name: string | RegExp) =>
  within(container).queryByRole('button', { name }) !== null;

export const check = (container: HTMLElement) => press(container, 'Athuga');

/** `Næsta`, or `Sjá niðurstöður` on the last item. */
export const next = (container: HTMLElement) => press(container, /^(Næsta|Sjá niðurstöður)$/);

/** Types a value and checks it. */
export function answer(container: HTMLElement, value: number) {
  type(container, value);
  check(container);
}

/** The verdict panel's text: `Rétt!` or `Rangt`, and the reason under it. */
export const verdict = (container: HTMLElement) =>
  container.querySelector('.feedback-panel')?.textContent ?? null;

/** Everything in the group focus moves to after Athuga: the panel and what stands under it. */
export const verdictGroup = (container: HTMLElement) =>
  within(container).queryByRole('group', { name: 'Niðurstaða' });

/** Picks yes or no on a mixing item. */
export const pick = (container: HTMLElement, precipitates: boolean) =>
  fireEvent.click(
    within(container).getByRole('radio', { name: precipitates ? /^Já, Q/ : /^Nei, Q/ })
  );

/** Taps an order's formulas, first to last. */
export function rank(container: HTMLElement, formulas: string[]) {
  const group = within(container).getByRole('group', { name: 'Röðin sem efnin falla út í' });
  // Clear what is ranked, then tap in order.
  for (const pressed of within(group).queryAllByRole('button', { pressed: true })) {
    fireEvent.click(pressed);
  }
  for (const formula of formulas) {
    fireEvent.click(
      within(group)
        .getAllByRole('button')
        .find((b) => b.textContent === formula)!
    );
  }
}

/** Answers Beita's current item right (or wrong) and checks it. */
export function answerBeita(container: HTMLElement, index: number, right = true) {
  const item = BEITA_RUN[index];
  if (item.kind === 'mixing') {
    pick(container, right ? item.problem.precipitates : !item.problem.precipitates);
  } else {
    const order = item.problem.order.map((o) => o.formula);
    rank(container, right ? order : [...order].reverse());
  }
  check(container);
}

/** The result screen's count, `N af M rétt`. */
export const resultCount = (container: HTMLElement) =>
  container.querySelector('[data-result]')?.textContent ?? null;
