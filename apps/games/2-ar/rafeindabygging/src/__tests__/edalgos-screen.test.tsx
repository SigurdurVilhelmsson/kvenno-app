// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';

import App from '../App';
import { EDALGOS_ITEMS, labelOf, rightIons } from '../data/edalgos';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();
afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (text: string) =>
  fireEvent.click(
    [...document.querySelectorAll('[role="radio"], [role="checkbox"]')].find((option) =>
      option.textContent?.trim().endsWith(text)
    )!
  );
const card = () => document.querySelector('[data-level-card="edalgos"]')!;

it('counts every right answer and keeps the count on the menu', () => {
  render(<App />);
  fireEvent.click(card());
  press('Byrja');
  for (const one of EDALGOS_ITEMS) {
    if (one.kind === 'match') rightIons(one.item).map(labelOf).forEach(pick);
    else pick(one.item.options.find(({ correct }) => correct)!.text);
    press('Athuga');
    press(/^(Næsta|Sjá niðurstöður)$/);
  }
  expect(document.querySelector('[data-result]')?.textContent).toBe('7 af 7 rétt');
  press('Til baka í valmynd');
  expect(card().textContent).toContain('7 af 7 rétt');
});
