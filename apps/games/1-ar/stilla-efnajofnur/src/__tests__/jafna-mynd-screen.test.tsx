/**
 * Jafna og mynd, played from the menu: the two rules first, eight items on the shared loop,
 * options in an order of their own each round, a wrong pick drawn beside its reason, and a
 * free hint.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import {
  JAFNA_MYND_ITEMS,
  JAFNA_MYND_TITLE,
  TEACH,
  optionsOf,
  pictureLabel,
  slipText,
  whyText,
  writtenAs,
  type JafnaMyndItem,
  type JafnaMyndOption,
} from '../data/jafna-mynd';
import { clockPastNextGuard } from './next-guard-clock';

// Næsta ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

const STORE = 'stillaEfnajofnurProgress';
beforeEach(() => localStorage.clear());
afterEach(cleanup);

const plain = (text: string) => text.replace(/[{}]/g, '');
const page = () => document.body.textContent ?? '';
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const card = () => document.querySelector<HTMLElement>('[data-level-card="mynd"]')!;
const hint = () => document.querySelector('[data-mynd-hint]');
const verdict = () => screen.getByRole('group', { name: 'Niðurstaða' });

function start() {
  render(<App />);
  fireEvent.click(card());
  press('Byrja');
}

const nameOf = (item: JafnaMyndItem, { sides }: JafnaMyndOption) =>
  item.kind === 'toEquation' ? writtenAs(sides) : pictureLabel(sides);
const pick = (item: JafnaMyndItem, option: JafnaMyndOption) =>
  fireEvent.click(screen.getByRole('radio', { name: nameOf(item, option) }));
const right = (item: JafnaMyndItem) => optionsOf(item).find(({ slip }) => slip === null)!;
const wrong = (item: JafnaMyndItem) => optionsOf(item).filter(({ slip }) => slip !== null);

function answer(item: JafnaMyndItem, option = right(item)) {
  pick(item, option);
  press('Athuga');
}
const next = () => press(/Næsta|Sjá niðurstöður/);
const pastTo = (index: number) =>
  JAFNA_MYND_ITEMS.slice(0, index).forEach((item) => {
    answer(item);
    next();
  });

describe('before the items', () => {
  it('teaches the two numbers and an example', () => {
    render(<App />);
    fireEvent.click(card());
    expect(document.activeElement?.textContent).toBe(JAFNA_MYND_TITLE);
    for (const { name, text } of TEACH.rules) {
      expect(page()).toContain(name);
      expect(page()).toContain(text);
    }
    expect(screen.getByRole('img', { name: pictureLabel(TEACH.example) })).toBeTruthy();
  });

  it('stands between Stig 1 and Stig 2', () => {
    render(<App />);
    const cards = [...document.querySelectorAll('[data-level-card]')].map((element) =>
      element.getAttribute('data-level-card')
    );
    const place = cards.indexOf('mynd');
    expect(cards.slice(place - 1, place + 2)).toEqual(['1', 'mynd', '2']);
  });
});

describe('an item', () => {
  it('draws every molecule of an option in a frame of its own', () => {
    start();
    const [item] = JAFNA_MYND_ITEMS;
    const option = screen.getByRole('radio', { name: pictureLabel(item.sides) });
    expect(option.querySelectorAll('[data-unit]')).toHaveLength(3);
  });

  it('takes the right one and says why', () => {
    start();
    answer(JAFNA_MYND_ITEMS[0]);
    expect(page()).toContain('Rétt!');
    expect(page()).toContain(plain(whyText(JAFNA_MYND_ITEMS[0])));
  });

  it('says what a wrong picture shows, for each slip, and never the answer', () => {
    for (const index of [0, 1, 2]) {
      const item = JAFNA_MYND_ITEMS[index];
      for (const option of wrong(item)) {
        start();
        pastTo(index);
        answer(item, option);
        expect(verdict().textContent).toContain(plain(slipText(item, option)));
        expect(verdict().textContent).not.toContain('Rétt svar');
        expect(within(verdict()).queryByRole('img', { name: pictureLabel(item.sides) })).toBeNull();
        expect(screen.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
        cleanup();
      }
    }
  });

  it('draws the molecules of a wrong equation under its reason', () => {
    const item = JAFNA_MYND_ITEMS[3];
    for (const option of wrong(item)) {
      start();
      pastTo(3);
      answer(item, option);
      expect(verdict().textContent).toContain(plain(slipText(item, option)));
      expect(within(verdict()).getByRole('img', { name: pictureLabel(option.sides) })).toBeTruthy();
      cleanup();
    }
  });

  it('counts a right second try', () => {
    start();
    const [item] = JAFNA_MYND_ITEMS;
    answer(item, wrong(item)[0]);
    press('Reyna aftur');
    answer(item);
    expect(page()).toContain('Rétt!');
  });

  it('shows the answer after a second wrong try: the picture, or the equation', () => {
    for (const index of [2, 3]) {
      const item = JAFNA_MYND_ITEMS[index];
      start();
      pastTo(index);
      answer(item, wrong(item)[0]);
      press('Reyna aftur');
      answer(item, wrong(item)[1]);
      expect(verdict().textContent).toContain('Rétt svar:');
      expect(verdict().textContent).toContain(plain(whyText(item)));
      if (item.kind === 'toPicture') {
        expect(within(verdict()).getByRole('img', { name: pictureLabel(item.sides) })).toBeTruthy();
      } else {
        expect(verdict().textContent).toContain(`Rétt svar: ${writtenAs(item.sides)}.`);
      }
      cleanup();
    }
  });

  it('gives the rules as its hint, with focus on them, and opens the next item without', async () => {
    start();
    expect(hint()).toBeNull();
    press(/Vísbending/);
    await waitFor(() => expect(document.activeElement).toBe(hint()));
    expect(hint()!.textContent).toContain(TEACH.rules[0].text);
    expect(screen.queryByRole('button', { name: /Vísbending/ })).toBeNull();
    answer(JAFNA_MYND_ITEMS[0]);
    next();
    expect(hint()).toBeNull();
    expect(screen.getByRole('button', { name: /Vísbending/ })).toBeTruthy();
  });
});

describe('the run', () => {
  it('counts a right answer after a hint and a retry, and ends on the count', () => {
    start();
    JAFNA_MYND_ITEMS.forEach((item, index) => {
      if (index === 1) press(/Vísbending/);
      if (index === 2) {
        answer(item, wrong(item)[2]);
        press('Reyna aftur');
      }
      answer(item, index === 3 ? wrong(item)[0] : right(item));
      next();
    });
    expect(page()).toContain('7 af 8 rétt');
    press(/Til baka/);
    expect(card().textContent).toContain('7 af 8 rétt');
  });

  it('keeps the best run and starts a new one on the items, not on the rules', () => {
    localStorage.setItem(STORE, JSON.stringify({ myndCorrect: 8, myndTotal: 8 }));
    start();
    JAFNA_MYND_ITEMS.forEach((item, index) => {
      answer(item, index === 0 ? wrong(item)[0] : right(item));
      next();
    });
    expect(page()).toContain('7 af 8 rétt');
    press('Æfa aftur');
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    press(/Til baka/);
    expect(card().textContent).toContain('8 af 8 rétt');
  });

  it('does not keep the right option in one place', () => {
    const places = new Set<number>();
    for (let round = 0; round < 6; round += 1) {
      start();
      JAFNA_MYND_ITEMS.forEach((item) => {
        const names = screen
          .getAllByRole('radio')
          .map((option) =>
            item.kind === 'toEquation'
              ? option.textContent
              : option.querySelector('[role="img"]')!.getAttribute('aria-label')
          );
        places.add(names.indexOf(nameOf(item, right(item))));
        answer(item);
        next();
      });
      cleanup();
    }
    expect([...places].sort()).toEqual([0, 1, 2, 3]);
  });

  it('is not the menu’s next card: the levels are', () => {
    render(<App />);
    fireEvent.click(card());
    press(/Til baka/);
    expect(document.activeElement?.getAttribute('data-level-card')).toBe('1');
  });
});
