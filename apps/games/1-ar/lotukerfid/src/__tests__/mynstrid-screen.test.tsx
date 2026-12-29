/**
 * Mynstrið, played through the menu as a student would: the table follows the buttons, the way on
 * comes with the row length and the gaps that fit, no prediction's table gives its answer away,
 * and the section ends `Lokið` with nothing counted.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import { GAPS_PAGE, MYNSTRID_TITLE, PREDICTIONS, ROWS_PAGE } from '../data/mynstrid';
import { clockPastNextGuard } from './next-guard-clock';

// Áfram ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const plain = (text: string) => text.replace(/[{}]/g, '');
const page = () => document.body.textContent ?? '';
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const card = () => document.querySelector<HTMLElement>('[data-level-card="mynstur"]')!;
const onward = () => screen.queryByRole('button', { name: 'Áfram' });
const rows = () =>
  [...document.querySelectorAll('[data-pattern] tr')]
    .map((tr) =>
      [...tr.querySelectorAll('[data-element], [data-gap]')]
        .map((td) => td.getAttribute('data-element') ?? '_')
        .join(' ')
    )
    .filter(Boolean);
const ticks = () => document.querySelectorAll('[data-fits]').length;
const cell = (symbol: string) => document.querySelector(`[data-element="${symbol}"]`)!;
const read = (symbol: string) => cell(symbol).querySelector('.sr-only')!.textContent;

function open() {
  render(<App />);
  fireEvent.click(card());
}

function toPredictions(count = 0) {
  open();
  press('7');
  press('Áfram');
  press('2');
  press('Áfram');
  for (let index = 0; index < count; index++) {
    predict(index);
    press('Áfram');
  }
}

function predict(index: number, held = true) {
  const { options, outcome } = PREDICTIONS[index];
  const option = options.find(({ id }) => (id === outcome) === held)!;
  fireEvent.click(screen.getByRole('radio', { name: plain(option.label) }));
  press('Sjá hvað gerist');
}

describe('Mynstrið', () => {
  it('opens on rows of five, with the section named and no way on yet', () => {
    open();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(MYNSTRID_TITLE);
    expect(rows()).toEqual(['Li Be B C N', 'O F Na Mg Al', 'Si P S Cl K', 'Ca']);
    expect(ticks()).toBe(0);
    expect(read('C')).toBe('meðalatómmassi 12, vetnisatóm 4');
    expect(onward()).toBeNull();
  });

  it('lets the student try every length, and keeps what was found', () => {
    open();
    press('8');
    expect(rows()).toHaveLength(2);
    expect(ticks()).toBe(1);
    expect(onward()).toBeNull();
    press('7');
    expect(rows()).toEqual(['Li Be B C N O F', 'Na Mg Al Si P S Cl', 'K Ca']);
    expect(ticks()).toBe(7);
    expect(page()).toContain(ROWS_PAGE.found[0]);
    press('6');
    expect(screen.getByRole('status').textContent).toBe(plain(ROWS_PAGE.status(6)));
    expect(onward()).not.toBeNull();
  });

  it('leaves as many places empty as the student says', () => {
    open();
    press('7');
    press('Áfram');
    expect(page()).toContain('2/5');
    expect(rows()[2]).toBe('K Ca As Se Br');
    press('1');
    expect(rows()[2]).toBe('K Ca _ As Se Br');
    expect(screen.getByRole('status').textContent).toBe(GAPS_PAGE.status(1));
    expect(onward()).toBeNull();
    press('2');
    expect(rows()[2]).toBe('K Ca _ _ As Se Br');
    expect(ticks()).toBe(7);
    expect(onward()).not.toBeNull();
  });

  it('shows gallium and germanium only after the prediction', () => {
    toPredictions();
    expect(page()).not.toMatch(/germaníum|gallíum/i);
    expect(cell('Ge')).toBeNull();
    expect(document.querySelectorAll('[data-gap]')).toHaveLength(2);
    predict(0, false);
    expect(page()).toContain('Spáin stóðst ekki');
    expect(rows()[2]).toBe('K Ca Ga Ge As Se Br');
    expect(document.querySelectorAll('[data-gap]')).toHaveLength(0);
  });

  it('gives the noble gases their column, and the atomic numbers with them', () => {
    toPredictions(1);
    expect(page()).not.toContain('eðalgös');
    expect(cell('Ar')).toBeNull();
    expect(read('K')).toBe('meðalatómmassi 39, vetnisatóm 1');
    predict(1);
    expect(rows()[1]).toBe('Na Mg Al Si P S Cl Ar');
    expect(read('K')).toBe('sætistala 19, vetnisatóm 1');
    expect(page()).toContain('eðalgös');
  });

  it('shows the outer electrons only once the last prediction is in', () => {
    toPredictions(2);
    expect(read('Cl')).toBe('sætistala 17, vetnisatóm 1');
    predict(2);
    expect(read('Cl')).toBe('sætistala 17, rafeindir á ysta hvolfi 7');
    expect(read('K')).toBe('sætistala 19, rafeindir á ysta hvolfi 1');
  });

  it('ends Lokið on the menu and counts nothing', () => {
    toPredictions(3);
    expect(card().textContent).toContain('Lokið');
    expect(card().textContent).not.toMatch(/rétt/);
    expect(JSON.parse(localStorage.getItem('lotukerfidProgress')!)).toMatchObject({
      mynsturCompleted: true,
    });
  });
});
