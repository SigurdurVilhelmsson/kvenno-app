// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import App from '../App';
import { TABLE_PROBLEMS, gramsTarget, limitingOptions } from '../data/moltafla';
import { begin, check, next, retry, setup } from './play';

setup();

const card = () => document.querySelector<HTMLElement>('[data-level-card="moltafla"]')!;
const open = () => {
  render(<App />);
  fireEvent.click(card());
  begin();
};
const inputs = () => [...document.querySelectorAll<HTMLInputElement>('input')];
const fill = (values: string[]) =>
  values.forEach((value, index) => fireEvent.change(inputs()[index], { target: { value } }));
const comma = (value: number) => String(value).replace('.', ',');
const pick = (id: string, problem = TABLE_PROBLEMS[0]) => {
  const said = limitingOptions(problem)
    .find((option) => option.id === id)!
    .text.replace(/[{}]/g, '');
  fireEvent.click(screen.getAllByRole('radio').find((radio) => radio.textContent!.includes(said))!);
};
const verdict = () => document.querySelector('.feedback-panel')!.textContent!;

it('counts every step of the four problems, and keeps the count on the menu', () => {
  open();
  for (const problem of TABLE_PROBLEMS) {
    pick('right', problem);
    check();
    next();
    for (const row of ['change', 'end'] as const) {
      fill(problem.species.map((one) => comma(one[row])));
      check();
      next();
    }
    fill([gramsTarget(problem).printed.text]);
    check();
    next();
  }
  expect(document.body.textContent).toContain('16 af 16 rétt');
  fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
  expect(card().textContent).toContain('16 af 16 rétt');
});

it('tells a wrong row what it shows, then gives the row and its working', () => {
  open();
  pick('fewer');
  check();
  expect(verdict()).toContain('Fjöldi móla dugar ekki einn');
  next();
  fill(['3', '3', '3']);
  check();
  expect(verdict()).toContain('í hlutfalli við stuðlana');
  expect(verdict()).not.toContain('1,5');
  retry();
  check();
  expect(verdict()).toContain('O₂: −1,5');
  expect(verdict()).toContain('3,0 ÷ 2 × 1 = 1,5 mól');
});

it('asks again for a field that is no number, and spends no try', () => {
  open();
  pick('right');
  check();
  next();
  fill(['3', 'allt', '3']);
  check();
  expect(document.querySelector('[data-entry-alert]')).not.toBeNull();
  fill(['3', '1,5', '3']);
  check();
  expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
});
