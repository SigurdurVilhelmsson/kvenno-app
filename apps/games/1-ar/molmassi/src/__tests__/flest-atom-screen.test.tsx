// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';

import App from '../App';
import { FLEST_PROBLEMS, atomsAsked, mostAtoms, targetOf } from '../data/flestAtom';
import { begin, check, next, result, retry, setup, verdictText } from './play';

setup();
beforeEach(() => localStorage.clear());

const pick = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));
const type = (value: string) =>
  fireEvent.change(document.querySelector('[data-lab-field] input')!, { target: { value } });
const open = () => {
  render(<App />);
  fireEvent.click(document.querySelector('[data-level-card="flest"]')!);
  begin();
};

it('counts a right sample with its number, and keeps the count on the menu', () => {
  open();
  FLEST_PROBLEMS.forEach((problem) => {
    const most = mostAtoms(problem);
    pick(most.given);
    type(targetOf(most, atomsAsked(problem)).printed.text);
    check();
    next();
  });
  expect(result()).toBe('8 af 8 rétt');
  fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
  expect(document.querySelector('[data-level-card="flest"]')!.textContent).toContain('8 af 8 rétt');
});

it('does not count the right sample with a wrong number, and gives the working last', () => {
  open();
  pick('1,2 mól af NH₃');
  type('1,2');
  check();
  expect(verdictText()).toContain('Sýnið er rétt valið en talan ekki');
  expect(verdictText()).not.toContain('4,8');
  retry();
  type('9,9');
  check();
  expect(verdictText()).toContain('1,20 × 4 = 4,8 mól');
});

it('asks again for an entry that is no number, and spends no try', () => {
  open();
  pick('1,2 mól af NH₃');
  type('margt');
  check();
  expect(document.querySelector('[data-entry-alert]')).not.toBeNull();
  type('4,8');
  check();
  expect(screen.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
});
