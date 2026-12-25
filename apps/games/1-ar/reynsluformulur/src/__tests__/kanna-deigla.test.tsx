/**
 * Kanna's crucible, played as a student would: nothing gives a prediction's answer away before it
 * is made, the way on from the weighings comes only once the mass stands still, and the phase
 * ends on the compounds it always held.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { KannaScreen } from '../components/KannaScreen';
import { ATOMS, BURNING, CRUCIBLE_PAGE, LONGER, STILL_RISING } from '../data/deigla';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();

const onComplete = vi.fn();

beforeEach(() => {
  onComplete.mockClear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const page = () => document.body.textContent ?? '';
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const onward = () => screen.queryByRole('button', { name: 'Áfram' });
const line = () => document.querySelector('[data-weighing-line]')?.textContent;
const rows = (table: string) =>
  [...document.querySelectorAll(`[${table}] tbody tr`)].map((row) =>
    [...row.children].map((cell) => cell.textContent)
  );
const labels = () =>
  [...document.querySelectorAll('[role="img"]')]
    .map((node) => node.getAttribute('aria-label'))
    .join(' ');

type Prediction = typeof BURNING;
function predict({ options, outcome }: Prediction, held = true) {
  const option = options.find(({ id }) => (id === outcome) === held)!;
  fireEvent.click(screen.getByRole('radio', { name: option.label }));
  press('Sjá hvað gerist');
}

const open = () => render(<KannaScreen onComplete={onComplete} onBack={() => {}} />);

function toWeighings() {
  open();
  predict(BURNING);
  press('Áfram');
}
function burnItAll() {
  for (let i = 0; i < 3; i++) press(CRUCIBLE_PAGE.heat);
  press(CRUCIBLE_PAGE.stop);
}
function toLonger() {
  toWeighings();
  burnItAll();
  press('Áfram');
}
function toAtoms() {
  toLonger();
  predict(LONGER);
  press('Áfram');
}

describe('the first weighing', () => {
  it('hides the second reading until the prediction is made', () => {
    open();
    expect(page()).toContain('31,725 g');
    expect(page() + labels()).not.toContain('31,837');
    predict(BURNING, false);
    expect(page()).toContain('Spáin stóðst ekki');
    expect(labels()).toContain('31,837 g');
  });
});

describe('heating until the mass stands still', () => {
  it('opens after the first heating, with focus on the heading and no way on', () => {
    toWeighings();
    expect(document.activeElement?.textContent).toBe(CRUCIBLE_PAGE.heading);
    expect(line()).toBe('Eftir 1. hitun sýnir vogin 31,837 g.');
    expect(rows('data-weighings')).toHaveLength(3);
    expect(onward()).toBeNull();
  });

  it('answers a stop while the mass still rises with a question, and lets the student go on', () => {
    toWeighings();
    press(CRUCIBLE_PAGE.stop);
    expect(line()).toBe(STILL_RISING);
    expect(onward()).toBeNull();
    press(CRUCIBLE_PAGE.heat);
    expect(line()).toBe('Eftir 2. hitun sýnir vogin 31,875 g.');
    press(CRUCIBLE_PAGE.heat);
    // All of it has burnt, but one weighing cannot show that.
    press(CRUCIBLE_PAGE.stop);
    expect(line()).toBe(STILL_RISING);
    expect(onward()).toBeNull();
  });

  it('gives the two masses once a heating changed nothing', async () => {
    toWeighings();
    burnItAll();
    expect(rows('data-weighings').slice(-2)).toEqual([
      ['Eftir 3. hitun', '31,885 g'],
      ['Eftir 4. hitun', '31,885 g'],
    ]);
    expect(page()).toContain('Magnesíum: 31,725 − 31,482 = 0,243 g');
    expect(page()).toContain('Súrefni: 31,885 − 31,725 = 0,160 g');
    expect(screen.queryByRole('button', { name: CRUCIBLE_PAGE.heat })).toBeNull();
    await waitFor(() =>
      expect(document.activeElement?.getAttribute('aria-label')).toBe('Niðurstaða')
    );
  });

  it('stops at five heatings without taking the button from under the finger', () => {
    toWeighings();
    const heat = screen.getByRole('button', { name: CRUCIBLE_PAGE.heat });
    heat.focus();
    for (let i = 0; i < 8; i++) fireEvent.click(heat);
    expect(line()).toBe('Eftir 5. hitun sýnir vogin 31,885 g.');
    expect(rows('data-weighings')).toHaveLength(7);
    expect(heat.getAttribute('aria-disabled')).toBe('true');
    expect(heat.hasAttribute('disabled')).toBe(false);
    expect(document.activeElement).toBe(heat);
  });
});

describe('the longer strip', () => {
  it('keeps its oxygen and the ratio back until the prediction is made', () => {
    toLonger();
    expect(rows('data-strips')).toEqual([
      ['', '0,243 g', '0,160 g'],
      ['', '0,486 g', '?'],
    ]);
    expect(page()).not.toContain('0,66');
    predict(LONGER, false);
    expect(rows('data-strips')).toEqual([
      ['', '0,243 g', '0,160 g', '0,66 g'],
      ['', '0,365 g', '0,240 g', '0,66 g'],
      ['', '0,486 g', '0,320 g', '0,66 g'],
    ]);
  });
});

describe('the atoms in the powder', () => {
  const pieces = (element: string) => document.querySelectorAll(`[data-piece="${element}"]`).length;

  it('shows the share of the mass alone, then as many atoms of each', () => {
    toAtoms();
    expect([pieces('Mg'), pieces('O')]).toEqual([1, 1]);
    expect(labels()).toBe('Massi duftsins: magnesíum 60 %, súrefni 40 %.');
    expect(page()).not.toContain('MgO');
    predict(ATOMS);
    expect([pieces('Mg'), pieces('O')]).toEqual([10, 10]);
    expect(page()).toContain('Það er ein frumeind á móti einni, MgO.');
  });

  it('leads on to the compounds, the last page, and then out', () => {
    toAtoms();
    predict(ATOMS);
    press('Áfram');
    expect(screen.getByLabelText('5 af 5')).toBeTruthy();
    expect(document.activeElement?.textContent).toBe('Massi er ekki fjöldi');
    expect(onComplete).not.toHaveBeenCalled();
    press('Áfram');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
