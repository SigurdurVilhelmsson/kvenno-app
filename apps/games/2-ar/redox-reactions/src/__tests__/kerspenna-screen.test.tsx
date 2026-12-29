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
 * Kerspenna: its three teaching pages, Kanna on the second, then ten items on the shared practice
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
  it('opens from the menu on its first teaching page, with its name focused', () => {
    const { container } = render(<App />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: /Kerspenna/ }));
    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.textContent).toBe('Kerspenna');
    // Taught before it is asked, a page at a time: the cell, the potentials, then acid.
    for (const [names, onward] of [
      [['Hvað er galvaníker?'], 'Áfram'],
      [['Staðalkerspenna', 'Er hvarfið sjálfgengt?', 'Kannaðu: settu saman galvaníker'], 'Áfram'],
      [['Hálfhvörf í súrri lausn'], 'Byrja'],
    ] as const) {
      const headings = ui.getAllByRole('heading', { level: 2 });
      expect(headings.map((heading) => heading.textContent)).toEqual(names);
      expect(ui.queryByRole('button', { name: 'Athuga' })).toBeNull();
      fireEvent.click(ui.getByRole('button', { name: onward }));
    }
    expect(ui.getByLabelText(`1 af ${KER_ITEMS.length}`)).toBeTruthy();
  });

  it('puts the katóða at the higher E° whichever half-cell comes first', () => {
    const { container } = render(<KerspennaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    const kanna = within(ui.getByRole('region', { name: /Kannaðu/ }));
    const reading = () => kanna.getByText(/^E°cell =/).textContent;
    // It opens on the worked example's own pair, iron and silver.
    expect(reading()).toContain('+1,25 V');
    fireEvent.change(ui.getByLabelText('Hálfker 1'), { target: { value: 'Cu2+/Cu' } });
    fireEvent.change(ui.getByLabelText('Hálfker 2'), { target: { value: 'Zn2+/Zn' } });
    expect(reading()).toContain('+1,10 V');
    fireEvent.change(ui.getByLabelText('Hálfker 1'), { target: { value: 'Zn2+/Zn' } });
    fireEvent.change(ui.getByLabelText('Hálfker 2'), { target: { value: 'Cu2+/Cu' } });
    expect(reading()).toContain('+1,10 V');
  });

  it('writes the reaction at the anóða the way it runs, opposite to the table', () => {
    const { container } = render(<KerspennaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    const kanna = ui.getByRole('region', { name: /Kannaðu/ });
    expect(kanna.querySelector('[data-half="oxun"]')?.textContent).toContain('Fe → Fe²⁺ + 2e⁻');
    expect(kanna.querySelector('[data-half="afoxun"]')?.textContent).toContain('2Ag⁺ + 2e⁻ → 2Ag');
  });

  it('puts what each half-cell is under its own menu', () => {
    const { container } = render(<KerspennaScreen onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    const roles = () =>
      [...ui.getByRole('region', { name: /Kannaðu/ }).querySelectorAll('[data-half]')].map((box) =>
        box.getAttribute('data-half')
      );
    expect(roles()).toEqual(['oxun', 'afoxun']);
    fireEvent.change(ui.getByLabelText('Hálfker 1'), { target: { value: 'Ag+/Ag' } });
    fireEvent.change(ui.getByLabelText('Hálfker 2'), { target: { value: 'Zn2+/Zn' } });
    expect(roles()).toEqual(['afoxun', 'oxun']);
  });

  it('plays all ten right, typing what a student works out from two decimals', () => {
    const run = playKerspenna('correct');
    expect(run).toMatchObject({ correct: 10, total: 10, reports: 1 });
    expect(run.result).toContain('10 af 10 rétt');
    expect(run.result).toContain('E°cell = E°katóða − E°anóða og ΔG° = −nFE°cell.');
  });

  it('names a reversed subtraction first, and shows the answer and the working after it', () => {
    const { container, ui } = startKerspenna();
    fireEvent.change(ui.getByLabelText(/^Svar í/), { target: { value: '−0,59' } });
    check(ui);
    expect(verdictText(container)).toContain('Formerkið er öfugt');
    expect(verdictText(container)).not.toMatch(/Rétt svar|\+0,59 V|E°cell = \+0,337/);

    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    check(ui);
    expect(verdictText(container)).toContain('Rétt svar: +0,59 V');
    expect(verdictText(container)).toContain('Formerkið er öfugt');
    expect(verdictText(container)).toContain('E°cell = +0,337 − (−0,257)');
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('gives the formula where no slip can be told', () => {
    const { container, ui } = startKerspenna();
    fireEvent.change(ui.getByLabelText(/^Svar í/), { target: { value: '0,5' } });
    check(ui);
    expect(verdictText(container)).toContain(
      'E°cell = E°katóða − E°anóða og katóðan er hálfkerið með hærra E°.'
    );
    expect(verdictText(container)).not.toMatch(/Rétt svar|\+0,59/);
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

  it('opens from a question the one page that question is about, and leads back to it', () => {
    const section = startKerspenna();
    const { ui } = section;
    KER_ITEMS.forEach((item, index) => {
      fireEvent.click(ui.getByRole('button', { name: 'Skýring' }));
      const page = item.kind === 'halfhvarf' ? 'Hálfhvörf í súrri lausn' : 'Staðalkerspenna';
      expect(ui.getAllByRole('heading', { level: 2 })[0].textContent).toBe(page);
      // `Byrja` would read as a new run (docs/game-ux-standard.md).
      expect(ui.queryByRole('button', { name: 'Byrja' })).toBeNull();
      fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
      expect(ui.getByLabelText(`${index + 1} af ${KER_ITEMS.length}`)).toBeTruthy();
      answerKerspenna(section, item, true);
      check(ui);
      advance(ui);
    });
  });
});
