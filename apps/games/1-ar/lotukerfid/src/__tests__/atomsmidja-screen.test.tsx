/**
 * Atómsmiðjan and Smíðað eftir pöntun, played through the menu as a student would.
 *
 * `atomsmidja.test.ts` holds the arithmetic, the wording and the orders. These hold the screens:
 * that the prediction is in before the atom changes, that the readouts follow the buttons, that
 * the opening ends `Lokið` and counts nothing, and that the practice shows no readout, asks twice
 * and prints the counts only after the second try.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import {
  ATOMSMIDJA_TITLE,
  FINDS,
  HINT,
  ORDERS,
  PONTUN_TITLE,
  PRACTICE,
  PREDICTIONS,
} from '../data/atomsmidja';
import { PARTICLES, type Atom, type Particle } from '../utils/atom';
import { clockPastNextGuard } from './next-guard-clock';
import { check, next, retry, verdict } from './play';

// The action row and Áfram ignore a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const plain = (text: string) => text.replace(/[{}]/g, '');
const page = () => document.body.textContent ?? '';
const position = () => page().match(/(\d+)\/(\d+)/)?.[0];
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const card = (name: 'atom' | 'pontun') =>
  document.querySelector<HTMLElement>(`[data-level-card="${name}"]`)!;
const row = (particle: Particle) =>
  document.querySelector<HTMLElement>(`[data-particle="${particle}"]`)!;
const count = (particle: Particle) =>
  Number(row(particle).querySelector('[data-count]')!.textContent);
const readout = (name: string) =>
  document.querySelector(`[data-readout="${name}"] dd`)?.textContent ?? null;
const moved = () =>
  [...document.querySelectorAll('[data-moved]')].map((e) => e.getAttribute('data-readout'));
const checkButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Athuga' });

function add(particle: Particle, by: number) {
  const button = within(row(particle)).getAllByRole('button')[by > 0 ? 1 : 0];
  for (let i = 0; i < Math.abs(by); i++) fireEvent.click(button);
}

function build(atom: Atom) {
  for (const particle of PARTICLES) add(particle, atom[particle] - count(particle));
}

function open(name: 'atom' | 'pontun') {
  render(<App />);
  fireEvent.click(card(name));
}

function predict(index: number, held = true) {
  const { options, outcome } = PREDICTIONS[index];
  const option = options.find(({ id }) => (id === outcome) === held)!;
  fireEvent.click(screen.getByRole('radio', { name: plain(option.label) }));
  press('Sjá hvað gerist');
}

function toWorkshop() {
  open('atom');
  PREDICTIONS.forEach((_, index) => {
    predict(index);
    press('Áfram');
  });
}

describe('Atómsmiðjan', () => {
  it('is the first card on the menu, before the practice and part 1, with Mynstrið before part 2', () => {
    render(<App />);
    const cards = [...document.querySelectorAll('[data-level-card]')].map((e) =>
      e.getAttribute('data-level-card')
    );
    expect(cards.slice(0, 5)).toEqual(['atom', 'pontun', '3', 'mynstur', '1']);
  });

  it('shows the atom before the prediction, and the change only after it', () => {
    open('atom');
    expect(position()).toBe('1/4');
    expect(readout('element')).toBe('kolefni');
    expect(moved()).toEqual([]);
    expect(page()).not.toContain('nitur');
    predict(0, false);
    expect(page()).toContain('Spáin stóðst ekki');
    expect(readout('element')).toBe('nitur');
    expect(moved()).toEqual(['element', 'atomicNumber', 'massNumber', 'charge']);
    press('Áfram');
    expect(position()).toBe('2/4');
    expect(readout('element')).toBe('kolefni');
    predict(1);
    expect(page()).toContain('Spáin stóðst');
    expect(moved()).toEqual(['massNumber']);
    press('Áfram');
    predict(2);
    expect(moved()).toEqual(['charge']);
  });

  it('lets the student change one particle at a time and says what it made', () => {
    toWorkshop();
    expect(position()).toBe('4/4');
    expect(screen.getByRole('status').textContent).toBe(
      'Þetta er kolefni-12, skrifað ¹²C. Talan framan við táknið er massatalan.'
    );
    add('neutrons', 1);
    expect([count('protons'), count('neutrons'), count('electrons')]).toEqual([6, 7, 6]);
    expect(readout('massNumber')).toBe('13');
    expect(screen.getByRole('status').textContent).toContain(
      '¹³C er önnur samsæta kolefnis en ¹²C'
    );
    expect(document.querySelectorAll('[data-met]')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();
  });

  it('speaks of the atom on screen, not of the last find', () => {
    toWorkshop();
    const line = () => screen.getByRole('status').textContent!;
    add('neutrons', 1);
    add('neutrons', 1);
    expect(line()).toContain('¹⁴C er önnur samsæta kolefnis en ¹²C');
    expect(line()).not.toContain('¹³C');
    add('neutrons', -2);
    expect(line()).toMatch(/^Þetta er kolefni-12/);
    // The find stays ticked with the atom that first made it.
    expect(document.querySelectorAll('[data-met]')).toHaveLength(1);
  });

  it('ticks two finds when one press makes both, and names both', () => {
    toWorkshop();
    add('protons', 1);
    expect(
      [...document.querySelectorAll('[data-met]')].map((e) => e.getAttribute('data-find'))
    ).toEqual(['element', 'cation']);
    const line = screen.getByRole('status').textContent!;
    expect(line).toContain('¹³N⁺ er nitur');
    expect(line).toContain('¹³N⁺ er katjón');
  });

  it('keeps a find that the atom no longer is, with the atom that met it', () => {
    toWorkshop();
    add('electrons', -1);
    add('electrons', 1);
    const cation = document.querySelector('[data-find="cation"]')!;
    expect(cation.hasAttribute('data-met')).toBe(true);
    expect(cation.textContent).toContain('(¹²C⁺)');
  });

  it('never leaves the atom without a proton, and keeps the button that is at its limit', () => {
    toWorkshop();
    add('protons', -9);
    expect(count('protons')).toBe(1);
    expect(readout('element')).toBe('vetni');
    const minus = within(row('protons')).getAllByRole<HTMLButtonElement>('button')[0];
    expect(minus.getAttribute('aria-disabled')).toBe('true');
    expect(minus.disabled).toBe(false);
  });

  it('ends once all four are found, and the menu then says Lokið', () => {
    toWorkshop();
    add('neutrons', 1);
    add('electrons', 1);
    add('protons', 2);
    expect(document.querySelectorAll('[data-met]')).toHaveLength(FINDS.length);
    press('Áfram');
    expect(card('atom').textContent).toContain('Lokið');
    expect(card('atom').textContent).not.toMatch(/\d+ af \d+ rétt/);
    expect(JSON.parse(localStorage.getItem('lotukerfidProgress')!).atomCompleted).toBe(true);
  });
});

describe('Smíðað eftir pöntun', () => {
  it('shows the atom and no readout', () => {
    open('pontun');
    expect(position()).toBe(`1/${ORDERS.length}`);
    expect(document.querySelector('[data-readouts]')).toBeNull();
    expect(document.querySelector('[data-lit-table]')).toBeNull();
    expect(page()).toContain('Í byrjun er þetta kolefni-12, ¹²C.');
  });

  it('is checked only once the atom is another than the one it started with', () => {
    open('pontun');
    expect(checkButton().disabled).toBe(true);
    add('neutrons', 1);
    expect(checkButton().disabled).toBe(false);
    add('neutrons', -1);
    expect(checkButton().disabled).toBe(true);
  });

  it('says what a first wrong try made, keeps the atom, and prints the counts after a second', () => {
    open('pontun');
    add('protons', 1);
    check();
    const first = verdict()!.textContent!;
    expect(first).toContain('Þú smíðaðir ¹³N⁺. Það er nitur, með 7 róteindir.');
    expect(page()).not.toContain('8 nifteindir');
    expect(document.querySelector('[data-order-worked]')).toBeNull();
    retry();
    expect(count('protons')).toBe(7);
    check();
    expect(verdict()!.textContent).toContain(
      'Þú smíðaðir ¹³N⁺. Rétt svar: 6 róteindir, 8 nifteindir og 6 rafeindir.'
    );
    expect(document.querySelector('[data-order-worked]')!.textContent).toContain(
      'massatala 6 + 8 = 14'
    );
    expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('gives the three definitions for nothing, and focus follows to them', async () => {
    open('pontun');
    press('Vísbending');
    const hint = document.querySelector<HTMLElement>('[data-order-hint]')!;
    for (const line of HINT) expect(hint.textContent).toContain(line);
    await waitFor(() => expect(document.activeElement).toBe(hint));
    expect(screen.queryByRole('button', { name: 'Vísbending' })).toBeNull();
    build(ORDERS[0].ordered);
    check();
    expect(verdict()!.textContent).toContain('Rétt');
    // A right atom is written out too, as the reason under the verdict.
    expect(verdict()!.textContent).toContain('massatala 6 + 8 = 14');
    next();
    // The next order starts without it, and with its own atom.
    expect(document.querySelector('[data-order-hint]')).toBeNull();
    expect(count('protons')).toBe(ORDERS[1].start.protons);
  });

  it('locks the atom while the verdict stands', () => {
    open('pontun');
    build(ORDERS[0].ordered);
    check();
    for (const particle of PARTICLES) {
      for (const button of within(row(particle)).getAllByRole<HTMLButtonElement>('button')) {
        expect(button.disabled).toBe(true);
      }
    }
  });

  it('counts a right second try, ends on the count, and keeps the best run on the menu', () => {
    open('pontun');
    ORDERS.forEach(({ ordered }, index) => {
      if (index === 0) {
        // Wrong, then right: it counts.
        add('protons', 1);
        check();
        retry();
      }
      if (index === 1) {
        // Wrong and passed over: it does not.
        add('protons', 1);
        check();
        next();
        return;
      }
      build(ordered);
      check();
      next();
    });
    expect(document.querySelector('[data-result]')!.textContent).toBe('7 af 8 rétt');
    expect(page()).toContain(PRACTICE.closing);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(PONTUN_TITLE);
    press('Æfa aftur');
    ORDERS.forEach(() => {
      add('protons', 1);
      check();
      next();
    });
    expect(document.querySelector('[data-result]')!.textContent).toBe('0 af 8 rétt');
    press(/^Til baka/);
    expect(card('pontun').textContent).toContain('7 af 8 rétt');
    expect(card('atom').textContent).toContain(ATOMSMIDJA_TITLE);
  });
});
