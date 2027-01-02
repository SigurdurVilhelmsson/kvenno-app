// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';

import { withVersions } from '@shared/components';

import App from '../App';
import { GRAMM_ITEMS, saturated } from '../data/gramm';
import { clockPastNextGuard } from './next-guard-clock';

/** Leysni í g/L og Ksp úr pH (2027-01-01). The answers stand here as worked by hand. */
clockPastNextGuard();
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});
afterEach(cleanup);

const ITEMS = GRAMM_ITEMS.flatMap(withVersions);

it('works every number out as on paper', () => {
  const answers = Object.fromEntries(
    ITEMS.flatMap((item) =>
      item.kind === 'number' ? [[item.id, Number(item.fields[0].answer.toPrecision(2))]] : []
    )
  );
  expect(answers).toEqual({
    'gramm-1': 0.51,
    'gramm-1b': 0.017,
    'gramm-2': 0.00013,
    'gramm-2b': 0.016,
    'gramm-3': 0.0067,
    'gramm-3b': 0.0024,
    'gramm-4': 4.5,
    'gramm-4b': 0.035,
    'gramm-5': 2.3e-10,
    'gramm-5b': 2.1e-11,
    'gramm-6': 3.5e-5,
    'gramm-6b': 5.8e-6,
    'gramm-7': 1.7e-13,
    'gramm-7b': 8e-16,
  });
});

it('gets back to Ksp from a pH rounded to two decimals, within a few per cent', () => {
  expect(saturated('Mn(OH)₂').ph).toBe(9.84);
  expect(saturated('Mn(OH)₂').ksp / 1.6e-13).toBeCloseTo(1, 1);
  expect(saturated('Fe(OH)₂').ksp / 7.9e-16).toBeCloseTo(1, 1);
});

it('takes the answer with two figures, as the verdict prints it', () => {
  for (const item of ITEMS) {
    if (item.kind !== 'number') continue;
    for (const { answer, percent } of item.fields) {
      const off = Math.abs(Number(answer.toPrecision(2)) / answer - 1) * 100;
      expect(off, item.id).toBeLessThanOrEqual(percent ?? 0);
    }
  }
});

it('never prints an answer in what a wrong try is told', () => {
  for (const item of ITEMS) {
    if (item.kind !== 'number') continue;
    const { answer } = item.fields[0];
    for (const factor of [2, 0.5, 10, 100])
      expect(item.slip([answer * factor]), item.id).not.toMatch(/\d,\d/);
  }
});

it('opens from the menu with its page, then the practice', () => {
  render(<App />);
  fireEvent.click(document.querySelector('[data-phase-card="gramm"]')!);
  fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
  expect(document.body.textContent).toContain('1/8');
});
