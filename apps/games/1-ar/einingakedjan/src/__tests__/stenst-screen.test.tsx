/**
 * Getur svarið staðist?, played from the menu: the three questions first, eight answers on the
 * shared loop, a first wrong try that never gives the answer, a free hint, and a counted result.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import {
  STENST_ITEMS,
  STENST_TITLE,
  TEACH,
  VERDICTS,
  slipText,
  verdictLabel,
  type StenstItem,
  type Verdict,
} from '../data/stenst';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();
beforeEach(() => localStorage.clear());
afterEach(cleanup);

const plain = (text: string) => text.replace(/[{}]/g, '');
const page = () => document.body.textContent ?? '';
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const card = () => document.querySelector<HTMLElement>('[data-phase-card="stenst"]')!;
const hint = () => document.querySelector('[data-stenst-hint]');
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' }).textContent;
const wrongFor = ({ verdict: right }: StenstItem) =>
  VERDICTS.map(({ id }) => id).filter((id) => id !== right);

function start() {
  render(<App />);
  fireEvent.click(card());
  press('Byrja');
}

function answer(picked: Verdict) {
  fireEvent.click(screen.getByRole('radio', { name: verdictLabel(picked) }));
  press('Athuga');
}
const next = () => press(/Næsta|Sjá niðurstöður/);

function play(wrong: readonly number[] = []) {
  STENST_ITEMS.forEach((item, index) => {
    answer(wrong.includes(index) ? wrongFor(item)[0] : item.verdict);
    next();
  });
}

describe('before the items', () => {
  it('teaches the three questions on an answer that fails the last of them', () => {
    render(<App />);
    fireEvent.click(card());
    expect(document.activeElement?.textContent).toBe(STENST_TITLE);
    for (const { name, text } of TEACH.checks) expect(page()).toContain(`${name} ${text}`);
    expect(page()).toContain(TEACH.exampleAnswer);
    expect(page()).toContain(plain(TEACH.exampleText));
  });

  it('stands after part 3 and before the set with solutions', () => {
    render(<App />);
    const cards = [...document.querySelectorAll('[data-phase-card]')].map((one) =>
      one.getAttribute('data-phase-card')
    );
    expect(cards.slice(-3)).toEqual(['beita', 'stenst', 'lausnir']);
  });
});

describe('an item', () => {
  it('takes the right verdict and says why', () => {
    start();
    const [item] = STENST_ITEMS;
    expect(page()).toContain(item.answer);
    answer(item.verdict);
    expect(verdict()).toContain('Rétt!');
    expect(verdict()).toContain(plain(item.why));
  });

  it('says what holds after every first wrong try, and never the answer', () => {
    for (const [place, item] of STENST_ITEMS.entries()) {
      for (const picked of wrongFor(item)) {
        start();
        STENST_ITEMS.slice(0, place).forEach((one) => {
          answer(one.verdict);
          next();
        });
        answer(picked);
        expect(verdict()).toContain(plain(slipText(item, picked)));
        expect(verdict()).not.toContain('Rétt svar');
        expect(verdict()).not.toContain(verdictLabel(item.verdict));
        expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
        cleanup();
      }
    }
  });

  it('shows the answer after a second wrong try', () => {
    start();
    const [item] = STENST_ITEMS;
    const [first, second] = wrongFor(item);
    answer(first);
    press('Reyna aftur');
    answer(second);
    expect(verdict()).toContain(`Rétt svar: ${verdictLabel(item.verdict)}. ${plain(item.why)}`);
  });

  it('keeps the options in one order, so that they read as the checks do', () => {
    start();
    const labels = () => screen.getAllByRole('radio').map((option) => option.textContent);
    const order = VERDICTS.map(({ label }) => label);
    expect(labels()).toEqual(order);
    answer(STENST_ITEMS[0].verdict);
    next();
    expect(labels()).toEqual(order);
  });

  it('gives the three questions as its hint, with focus on them, and the next opens without', async () => {
    start();
    expect(hint()).toBeNull();
    press(/Vísbending/);
    await waitFor(() => expect(document.activeElement).toBe(hint()));
    for (const { name } of TEACH.checks) expect(hint()!.textContent).toContain(name);
    expect(screen.queryByRole('button', { name: /Vísbending/ })).toBeNull();
    answer(STENST_ITEMS[0].verdict);
    next();
    expect(hint()).toBeNull();
    expect(screen.getByRole('button', { name: /Vísbending/ })).toBeTruthy();
  });
});

describe('the run', () => {
  it('counts a right second try and a right answer after a hint', () => {
    start();
    press(/Vísbending/);
    answer(wrongFor(STENST_ITEMS[0])[0]);
    press('Reyna aftur');
    answer(STENST_ITEMS[0].verdict);
    next();
    STENST_ITEMS.slice(1).forEach((item) => {
      answer(item.verdict);
      next();
    });
    expect(page()).toContain('8 af 8 rétt');
  });

  it('keeps the best run on the menu, and the sets beside it uncounted', () => {
    start();
    play([1, 4]);
    expect(page()).toContain('6 af 8 rétt');
    press('Æfa aftur');
    play([0, 2, 5]);
    expect(page()).toContain('5 af 8 rétt');
    press(/Til baka/);
    expect(card().textContent).toContain('6 af 8 rétt');
    expect(JSON.parse(localStorage.getItem('einingakedjan-progress')!)).toEqual({
      completed: ['stenst'],
      stenstCorrect: 6,
    });
  });

  it('is not done until it is played to its end', () => {
    start();
    answer(STENST_ITEMS[0].verdict);
    press('← Til baka');
    expect(card().textContent).not.toMatch(/af 8 rétt|Lokið/);
  });
});
