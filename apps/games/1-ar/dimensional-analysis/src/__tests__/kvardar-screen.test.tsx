/**
 * Tveir kvarðar, played through the menu as a student would: no picture gives a prediction's
 * answer away, the way on comes only with the sum that holds, and the section ends `Lokið`.
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import {
  FIRST_PREDICTION,
  KVARDAR_TITLE,
  LATER_PREDICTIONS,
  RULER_PAGE,
  STRIPS,
} from '../data/kvardar';
import { clockPastNextGuard } from './next-guard-clock';

// Áfram ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const PREDICTIONS = [FIRST_PREDICTION, ...LATER_PREDICTIONS];
const plain = (text: string) => text.replace(/[{}]/g, '');
const page = () => document.body.textContent ?? '';
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const card = () => document.querySelector<HTMLElement>('[data-level-card="kvardar"]')!;
const onward = () => screen.queryByRole('button', { name: 'Áfram' });
const line = () => document.querySelector('[data-ruler-line]')!.textContent;
const read = () =>
  [...document.querySelectorAll('[data-measured]')].map((r) => r.getAttribute('data-measured'));
const pictures = () =>
  [...document.querySelectorAll('[role="img"]')].map((n) => n.getAttribute('aria-label')).join(' ');

function open() {
  render(<App />);
  fireEvent.click(card());
}

function predict(index: number, held = true) {
  const { options, outcome } = PREDICTIONS[index];
  const option = options.find(({ id }) => (id === outcome) === held)!;
  fireEvent.click(screen.getByRole('radio', { name: plain(option.label) }));
  press('Sjá hvað gerist');
}

function toRuler() {
  open();
  predict(0);
  press('Áfram');
}

function findIt() {
  press('B');
  press('C');
  press('cm / tommur');
}

describe('the ruler', () => {
  it('opens with the first strip read and a row waiting for each of the others', () => {
    toRuler();
    expect(document.activeElement?.textContent).toBe(RULER_PAGE.heading);
    expect(read()).toEqual(['A']);
    expect(document.querySelectorAll('[data-readings] tbody tr')).toHaveLength(STRIPS.length);
    expect(line()).toBe('Mældu tvo borða í viðbót.');
  });

  it('lays the strip chosen on the ruler and keeps what was read', () => {
    toRuler();
    press('D');
    expect(pictures()).toBe('Borði D við reglustiku: 25,40 cm og 10,00 tommur.');
    expect(read()).toEqual(['A', 'D']);
    press('A');
    expect(read()).toEqual(['A', 'D']);
    expect(screen.getByRole('button', { name: 'A' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('works the sum chosen for every strip read, and only for those', () => {
    toRuler();
    press('B');
    press('cm − tommur');
    const rows = [...document.querySelectorAll('[data-readings] tbody tr')];
    expect(rows.map((row) => row.lastElementChild!.textContent)).toEqual(['4,62', '12,32', '', '']);
  });

  it('opens the way on with the sum that holds and three strips, in either order', () => {
    toRuler();
    press('cm / tommur');
    press('B');
    expect(onward()).toBeNull();
    press('C');
    expect(onward()).not.toBeNull();
    expect(line()).toBe('Sama talan fyrir alla borðana.');
    cleanup();

    toRuler();
    press('B');
    press('C');
    for (const wrong of ['cm − tommur', 'cm × tommur']) {
      press(wrong);
      expect(onward()).toBeNull();
      expect(line()).toBe('Ekki sama talan fyrir alla borðana.');
    }
    press('cm / tommur');
    expect(onward()).not.toBeNull();
  });

  it('keeps the way on when the student goes on trying, and focus where it was', () => {
    toRuler();
    press('B');
    press('C');
    const right = screen.getByRole('button', { name: 'cm / tommur' });
    right.focus();
    fireEvent.click(right);
    expect(document.activeElement).toBe(right);
    press('cm × tommur');
    expect(onward()).not.toBeNull();
    expect(page()).toContain(plain(RULER_PAGE.found[0]));
  });
});

describe('the predictions', () => {
  it('show nothing of the answer until it is given, in words or in a picture', () => {
    open();
    expect(pictures()).not.toMatch(/dL/);
    expect(page()).not.toContain('2,5 dL');
    predict(0, false);
    expect(page()).toContain('Spáin stóðst ekki');
    expect(pictures()).toMatch(/2,5 dL/);
    press('Áfram');
    findIt();
    press('Áfram');

    expect(pictures()).not.toMatch(/5,00/);
    predict(1);
    expect(page()).toContain('Spáin stóðst');
    expect(pictures()).toMatch(/er 5,00 tommur/);
    expect(document.querySelectorAll('[data-factor-line] s')).toHaveLength(2);
    press('Áfram');

    expect(pictures()).not.toMatch(/313/);
    expect(document.querySelector('[data-warm-sums]')).toBeNull();
    predict(2, false);
    expect(pictures()).toMatch(/313 K/);
    expect(document.querySelector('[data-warm-sums]')!.textContent).toMatch(/273273/);
  });
});

describe('the section', () => {
  it('is the menu’s first card, counts nothing and ends Lokið with Markverðir stafir next', () => {
    render(<App />);
    const first = document.querySelector('[data-level-card]')!;
    expect(first).toBe(card());
    expect(within(card()).getByText('Kanna')).toBeTruthy();
    expect(within(card()).getByText(KVARDAR_TITLE)).toBeTruthy();
    expect(card().textContent).not.toContain('Lokið');
    fireEvent.click(card());
    predict(0);
    press('Áfram');
    findIt();
    press('Áfram');
    predict(1);
    press('Áfram');
    predict(2);
    press('Áfram');
    expect(card().textContent).toContain('Lokið');
    expect(card().textContent).not.toMatch(/rétt/);
    const saved = JSON.parse(localStorage.getItem('dimensional-analysis-progress')!);
    expect(saved.kvardarCompleted).toBe(true);
    expect(saved.completed).toEqual([]);
  });

  it('left part-way is not done', () => {
    toRuler();
    press('← Til baka');
    expect(card().textContent).not.toContain('Lokið');
  });
});
