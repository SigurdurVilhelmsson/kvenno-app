/**
 * Stærri eða minni tala?, played from the menu: the rules first, eight items on the shared loop,
 * a wrong first try that is told which judgement to make again, and a free hint.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import {
  SIZE_ITEMS,
  STAERD_TITLE,
  TEACH,
  answerOf,
  optionText,
  sizeOptions,
  slipText,
  whyText,
  type SizeItem,
} from '../data/staerd';
import { clockPastNextGuard } from './next-guard-clock';

// Næsta ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const plain = (text: string) => text.replace(/[{}]/g, '');
const page = () => (document.body.textContent ?? '').replace(/\u00a0/g, ' ');
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const card = () => document.querySelector<HTMLElement>('[data-level-card="staerd"]')!;
const working = () => document.querySelector('[data-size-working]');
const hint = () => document.querySelector('[data-size-hint]');

function start() {
  render(<App />);
  fireEvent.click(card());
  press('Byrja');
}

function pick(item: SizeItem, value: number) {
  const place = sizeOptions(item).findIndex((option) => option.value === value);
  fireEvent.click(screen.getAllByRole('radio')[place]);
}

const answer = (item: SizeItem) => {
  pick(item, answerOf(item));
  press('Athuga');
};
const next = () => press(/Næsta|Sjá niðurstöður/);

describe('before the items', () => {
  it('teaches the two questions and an example', () => {
    render(<App />);
    fireEvent.click(card());
    expect(document.activeElement?.textContent).toBe(STAERD_TITLE);
    for (const { question, answer: told } of TEACH.rules) {
      expect(page()).toContain(question);
      expect(page()).toContain(told);
    }
    expect(page()).toContain(plain(TEACH.example));
  });
});

describe('an item', () => {
  it('takes the right number and shows the sum that gives it', () => {
    start();
    expect(working()).toBeNull();
    answer(SIZE_ITEMS[0]);
    expect(page()).toContain('Rétt!');
    expect(page()).toContain(whyText(SIZE_ITEMS[0]));
    expect(working()!.textContent).toBe('1,80 m × (100 cm / 1 m) = 180 cm');
  });

  it('tells a wrong first try what to judge again, for each kind of slip, and no answer', () => {
    const [item] = SIZE_ITEMS;
    for (const slip of ['direction', 'size'] as const) {
      start();
      pick(item, sizeOptions(item).find((option) => option.slip === slip)!.value);
      press('Athuga');
      expect(page()).toContain(plain(slipText(item, slip)));
      expect(page()).not.toContain('Rétt svar');
      expect(working()).toBeNull();
      expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
      cleanup();
    }
  });

  it('counts a right second try, and prints the answer after a wrong one', () => {
    const [item] = SIZE_ITEMS;
    const wrong = sizeOptions(item).find(({ slip }) => slip === 'direction')!.value;
    start();
    pick(item, wrong);
    press('Athuga');
    press('Reyna aftur');
    answer(item);
    expect(page()).toContain('Rétt!');
    cleanup();

    start();
    pick(item, wrong);
    press('Athuga');
    press('Reyna aftur');
    pick(item, wrong);
    press('Athuga');
    expect(page()).toContain(`Rétt svar: ${optionText(item, answerOf(item))}`);
    expect(working()).not.toBeNull();
  });

  it('gives the rules as its hint, with focus on them, and opens the next item without', async () => {
    start();
    expect(hint()).toBeNull();
    press(/Vísbending/);
    await waitFor(() => expect(document.activeElement).toBe(hint()));
    expect(hint()!.textContent).toContain(TEACH.rules[0].answer);
    expect(screen.queryByRole('button', { name: /Vísbending/ })).toBeNull();
    answer(SIZE_ITEMS[0]);
    next();
    expect(hint()).toBeNull();
    expect(screen.getByRole('button', { name: /Vísbending/ })).toBeTruthy();
  });
});

describe('the run', () => {
  it('counts a right answer after a hint and a retry, and ends on the count', () => {
    start();
    SIZE_ITEMS.forEach((item, index) => {
      if (index === 1) press(/Vísbending/);
      if (index === 2) {
        pick(item, sizeOptions(item).find(({ slip }) => slip)!.value);
        press('Athuga');
        press('Reyna aftur');
      }
      if (index === 3) {
        pick(item, sizeOptions(item).find(({ slip }) => slip)!.value);
        press('Athuga');
      } else {
        answer(item);
      }
      next();
    });
    expect(page()).toContain('7 af 8 rétt');
    press(/Til baka/);
    expect(card().textContent).toContain('7 af 8 rétt');
  });

  it('keeps the best run and starts a new one on the items, not on the rules', () => {
    localStorage.setItem(
      'dimensional-analysis-progress',
      JSON.stringify({ completed: [], staerdCorrect: 8, staerdTotal: 8 })
    );
    start();
    SIZE_ITEMS.forEach((item, index) => {
      if (index === 0) pick(item, sizeOptions(item).find(({ slip }) => slip)!.value);
      else pick(item, answerOf(item));
      press('Athuga');
      next();
    });
    expect(page()).toContain('7 af 8 rétt');
    press('Æfa aftur');
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    press(/Til baka/);
    expect(card().textContent).toContain('8 af 8 rétt');
  });

  it('is not the menu’s next card: the levels are', () => {
    localStorage.setItem(
      'dimensional-analysis-progress',
      JSON.stringify({ completed: [1], level0Correct: 16, level0Total: 16 })
    );
    render(<App />);
    fireEvent.click(card());
    press(/Til baka/);
    expect(document.activeElement?.getAttribute('data-level-card')).toBe('2');
  });
});
