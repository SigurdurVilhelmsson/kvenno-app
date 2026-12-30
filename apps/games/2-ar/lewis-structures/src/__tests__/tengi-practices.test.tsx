// @vitest-environment jsdom
/** Tegundir tengja and Grindarorka: the data against its own rules, and both played through. */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { Blank, BlanksItem, ChoiceItem } from '@shared/components/Sections';

import App from '../App';
import { GRINDARORKA_ITEMS } from '../data/grindarorka';
import { KINDS, TEGUNDIR_ITEMS, kindOf, sortSlip, type SortItem } from '../data/tegundir';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();
afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

const ALL = [...TEGUNDIR_ITEMS, ...GRINDARORKA_ITEMS];
const blanksOf = (item: BlanksItem) =>
  item.line.filter((part): part is Blank => typeof part !== 'string');

describe('the data', () => {
  it('gives every choice one right answer', () => {
    for (const one of ALL)
      if (one.kind === 'choice')
        expect(
          one.item.options.filter(({ correct }) => correct),
          one.item.id
        ).toHaveLength(1);
  });

  it('gives every order the places 1 to 4', () => {
    const orders = ALL.flatMap((one) => (one.kind === 'blanks' ? [one.item] : []));
    expect(orders.map(({ answer }) => answer)).toEqual([
      'C–Br < C–N < C–O < C–F',
      'KI < LiF < BaO < SrO',
    ]);
    for (const item of orders)
      expect(
        blanksOf(item)
          .map(({ answer }) => answer)
          .sort()
      ).toEqual([1, 2, 3, 4]);
  });

  it('sorts by the atoms and not by the difference alone', () => {
    const kinds = TEGUNDIR_ITEMS.flatMap((one) =>
      one.kind === 'sort' ? one.item.substances.map((s) => [s.formula, kindOf(s)]) : []
    );
    expect(Object.fromEntries(kinds)).toEqual({
      HBr: 'skautad',
      KBr: 'jona',
      'Br₂': 'oskautad',
      'CaF₂': 'jona',
      HF: 'skautad',
      'PCl₃': 'skautad',
      'MgI₂': 'jona',
      'F₂': 'oskautad',
    });
  });

  it('never tells the kind in a first wrong verdict', () => {
    for (const one of TEGUNDIR_ITEMS)
      if (one.kind === 'sort')
        for (const substance of one.item.substances)
          for (const { value } of KINDS)
            if (value !== kindOf(substance))
              expect(sortSlip(substance, value)).not.toMatch(/jónatengi|skautað|samgilt/i);
  });

  it('tells a reversed order, a repeated number and a slip in size apart', () => {
    const { item } = GRINDARORKA_ITEMS.find((one) => one.kind === 'blanks')!;
    const { slip } = item as BlanksItem;
    // BaO, LiF, SrO, KI are 3, 2, 4, 1.
    expect(slip([2, 3, 1, 4])).toContain('öfug');
    expect(slip([3, 3, 4, 1])).toContain('hverja einu sinni');
    expect(slip([4, 2, 3, 1])).toContain('stærð');
    expect(slip([1, 2, 4, 3])).toContain('hleðslur');
  });
});

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const choose = (item: ChoiceItem) => {
  const right = item.options.find(({ correct }) => correct)!.text;
  fireEvent.click(
    [...document.querySelectorAll('[role="radio"]')].find((option) =>
      option.textContent?.trim().endsWith(right)
    )!
  );
};
const sort = (item: SortItem) => {
  for (const one of item.substances) {
    const row = screen.getByRole('group', { name: one.formula });
    const word = KINDS.find(({ value }) => value === kindOf(one))!.text;
    fireEvent.click([...row.querySelectorAll('button')].find((b) => b.textContent === word)!);
  }
};
const write = (item: BlanksItem) =>
  blanksOf(item).forEach(({ name, answer }) =>
    fireEvent.change(screen.getByLabelText(name), { target: { value: String(answer) } })
  );

it.each([
  ['tegundir', TEGUNDIR_ITEMS],
  ['grindarorka', GRINDARORKA_ITEMS],
] as const)('%s counts every right answer and keeps the count on the menu', (id, items) => {
  render(<App />);
  const card = () => document.querySelector(`[data-level-card="${id}"]`)!;
  fireEvent.click(card());
  press('Byrja');
  for (const one of items) {
    if (one.kind === 'sort') sort(one.item);
    else if (one.kind === 'blanks') write(one.item);
    else choose(one.item);
    press('Athuga');
    press(/^(Næsta|Sjá niðurstöður)$/);
  }
  expect(document.querySelector('[data-result]')?.textContent).toBe('6 af 6 rétt');
  press('Til baka í valmynd');
  expect(card().textContent).toContain('6 af 6 rétt');
});
