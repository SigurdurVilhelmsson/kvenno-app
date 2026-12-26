// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { KerspennaScreen } from '../components/KerspennaScreen';
import { KER_ITEMS } from '../data/kerspenna';
import { clockPastNextGuard } from './next-guard-clock';
import {
  advance,
  answerKerspenna,
  check,
  playKerspenna,
  startKerspenna,
  verdictText,
} from './playthrough';

/**
 * Kerspenna: its teaching page with the ungraded Kanna, then ten items on the shared practice
 * loop. Queries are scoped to the rendered container (vitest `retry: 2`, no RTL auto-cleanup).
 */
clockPastNextGuard();
beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('Kerspenna screen', () => {
  it('opens from the menu on its teaching page, with its name focused', () => {
    const { container } = render(<App />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: /Kerspenna/ }));
    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.textContent).toBe('Kerspenna');
    // Taught before it is asked: the three sections, Kanna among them, then one way on.
    for (const name of ['Staðalkerspenna', 'Stefna hvarfs og ΔG°', 'Hálfhvörf í súrri lausn']) {
      expect(ui.getByRole('heading', { level: 2, name })).toBeTruthy();
    }
    expect(ui.getByRole('button', { name: 'Byrja' })).toBeTruthy();
    expect(ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
  });

  it('puts the katóða at the higher E° whichever half-cell comes first', () => {
    const { container } = render(<KerspennaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    const kanna = within(ui.getByRole('region', { name: /Kannaðu/ }));
    const reading = () => kanna.getByText(/^E°ker =/).textContent;
    const before = reading();
    fireEvent.change(ui.getByLabelText('Hálfker 1'), { target: { value: 'Cu2+/Cu' } });
    fireEvent.change(ui.getByLabelText('Hálfker 2'), { target: { value: 'Zn2+/Zn' } });
    expect(reading()).toBe(before);
    expect(reading()).toContain('+1,10 V');
  });

  it('plays all ten right, typing what a student works out from two decimals', () => {
    const run = playKerspenna('correct');
    expect(run).toMatchObject({ correct: 10, total: 10, reports: 1 });
    expect(run.result).toContain('10 af 10 rétt');
    expect(run.result).toContain('E°ker = E°katóða − E°anóða og ΔG° = −nFE°ker.');
  });

  it('names a reversed subtraction first, and shows the answer and the working after it', () => {
    const { container, ui } = startKerspenna();
    fireEvent.change(ui.getByLabelText(/^Svar í/), { target: { value: '−1,10' } });
    check(ui);
    expect(verdictText(container)).toContain('Formerkið snýst við');
    expect(verdictText(container)).not.toMatch(/Rétt svar|\+1,10 V|E°ker = \+0,337/);

    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    check(ui);
    expect(verdictText(container)).toContain('Rétt svar: +1,10 V');
    expect(verdictText(container)).toContain('Formerkið snýst við');
    expect(verdictText(container)).toContain('E°ker = +0,337 − (−0,7618)');
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('gives the formula where no slip can be told', () => {
    const { container, ui } = startKerspenna();
    fireEvent.change(ui.getByLabelText(/^Svar í/), { target: { value: '0,5' } });
    check(ui);
    expect(verdictText(container)).toContain(
      'E°ker = E°katóða − E°anóða, og katóðan er hálfkerið með hærra E°.'
    );
    expect(verdictText(container)).not.toMatch(/Rétt svar|\+1,10/);
  });

  it('names the slip of a wrong half-reaction', () => {
    const section = startKerspenna();
    const { container, ui } = section;
    for (const item of KER_ITEMS.slice(0, 8)) {
      answerKerspenna(section, item, true);
      check(ui);
      advance(ui);
    }
    fireEvent.click(ui.getByRole('radio', { name: 'MnO₄⁻ + 8H⁺ + 3e⁻ → Mn²⁺ + 4H₂O' }));
    check(ui);
    expect(verdictText(container)).toMatch(/hleðslan ekki/);
    expect(verdictText(container)).not.toContain('Rétt svar');
  });

  it('leads back to the teaching page from a question, and on again', () => {
    const { ui } = startKerspenna();
    fireEvent.click(ui.getByRole('button', { name: 'Skýring' }));
    expect(ui.getByRole('heading', { level: 2, name: 'Staðalkerspenna' })).toBeTruthy();
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    expect(ui.getByLabelText(`1 af ${KER_ITEMS.length}`)).toBeTruthy();
  });
});
