// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';

import App from '../App';
import { JONIR_ITEMS } from '../data/jonir';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();
afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const fields = () => [
  ...document.querySelectorAll<HTMLInputElement>('[data-blanks] input, [data-lab-field] input'),
];
const type = (values: string[]) =>
  values.forEach((value, i) => fireEvent.change(fields()[i], { target: { value } }));
const open = () => {
  render(<App />);
  fireEvent.click(document.querySelector('[data-level-card="jonir"]')!);
  press('Byrja');
};
const answerOf = (one: (typeof JONIR_ITEMS)[number]) =>
  one.kind === 'number'
    ? [one.item.target.printed.text]
    : one.item.line.flatMap((part) => (typeof part === 'string' ? [] : [String(part.answer)]));

it('counts every right answer and keeps the count on the menu', () => {
  open();
  for (const one of JONIR_ITEMS) {
    type(answerOf(one));
    press('Athuga');
    press(/^(Næsta|Sjá niðurstöður)$/);
  }
  expect(document.querySelector('[data-result]')?.textContent).toBe('8 af 8 rétt');
  press('Til baka í valmynd');
  expect(document.querySelector('[data-level-card="jonir"]')!.textContent).toContain('8 af 8 rétt');
});

it('says what is wrong first, and gives the equation after the second try', () => {
  open();
  type(['1', '1']);
  press('Athuga');
  const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' }).textContent;
  expect(verdict()).toContain('Hleðslurnar jafnast ekki út');
  expect(verdict()).not.toContain('3Cl⁻');
  press('Reyna aftur');
  type(['1', '2']);
  press('Athuga');
  expect(verdict()).toContain('FeCl₃ → Fe³⁺ + 3Cl⁻');
});
