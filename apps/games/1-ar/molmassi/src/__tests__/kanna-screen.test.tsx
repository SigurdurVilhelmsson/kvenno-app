// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { KannaScreen } from '../components/KannaScreen';
import { KANNA_PREDICTIONS, KANNA_SUMMARY, TRIES_BEFORE_NUDGE } from '../data/kanna';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Kanna played through its real buttons: four predictions whose outcome shows
 * only once the student has committed, then Mólvogin, where a mole of two
 * substances has to be weighed before the section can end. Nothing in it is
 * called right or wrong, and it ends in `Lokið` whatever was picked.
 *
 * Queries are scoped to the render's container because the repo runs vitest with `retry: 2`.
 */

clockPastNextGuard();
afterEach(cleanup);
beforeEach(() => localStorage.clear());

type Page = ReturnType<typeof within>;

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<KannaScreen onComplete={onComplete} onBack={onBack} />);
  return { container, page: within(container), onComplete, onBack };
}

function predict(page: Page, label: string) {
  fireEvent.click(page.getByRole('radio', { name: label }));
  fireEvent.click(page.getByRole('button', { name: 'Sjá hvað gerist' }));
}

/** Go through the four predictions, picking what happens each time. */
function toBalance(page: Page) {
  for (const step of KANNA_PREDICTIONS) {
    predict(page, step.options.find((o) => o.id === step.outcome)!.label);
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
  }
}

function weigh(page: Page, typed: string) {
  fireEvent.change(page.getByLabelText('Massi'), { target: { value: typed } });
  fireEvent.click(page.getByRole('button', { name: 'Vigta' }));
}

const status = (container: HTMLElement) =>
  container.querySelector('[role="status"]')?.textContent ?? '';
const display = (container: HTMLElement) =>
  container.querySelector('[data-balance] svg')?.getAttribute('aria-label');
const readout = (container: HTMLElement) => ({
  moles: container.querySelector('[data-moles]')?.textContent,
  count: container.querySelector('[data-count]')?.textContent,
});
const forward = (page: Page) => page.getByRole('button', { name: 'Áfram' }) as HTMLButtonElement;
/** The record's cells for one substance, in column order. */
const recordRow = (page: Page, name: RegExp) =>
  within(page.getByRole('rowheader', { name }).closest('tr')!)
    .getAllByRole('cell')
    .map((cell) => cell.textContent);

/** What marks each step's outcome picture, absent until the prediction is in. */
const OUTCOME_MARK: Record<string, (page: Page, container: HTMLElement) => unknown> = {
  skrufur: (page) => page.queryByText('500 skrúfur'),
  raer: (page) => page.queryByText('1250 rær'),
  'jafn-morg': (_, container) => container.querySelector('[data-count-table]'),
  'jafn-thungt': (_, container) => container.querySelector('[data-count-table]'),
};

describe('Kanna in Mólhugtakið: the predictions', () => {
  it('shows what happens only once the prediction is in', () => {
    const { container, page } = open();
    for (const step of KANNA_PREDICTIONS) {
      expect(page.getByText(step.question)).toBeTruthy();
      expect(OUTCOME_MARK[step.id](page, container), step.id).toBeNull();
      expect(container.textContent, step.id).not.toContain(step.explanation);
      expect(
        (page.getByRole('button', { name: 'Sjá hvað gerist' }) as HTMLButtonElement).disabled
      ).toBe(true);

      predict(page, step.options.find((o) => o.id === step.outcome)!.label);
      expect(OUTCOME_MARK[step.id](page, container), step.id).not.toBeNull();
      expect(page.getByText('Spáin stóðst')).toBeTruthy();
      expect(container.textContent).toContain(step.explanation);
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    }
  });

  it('says a prediction did not hold without calling it wrong', () => {
    const { container, page, onComplete } = open();
    for (const step of KANNA_PREDICTIONS) {
      predict(page, step.options.find((o) => o.id !== step.outcome)!.label);
      expect(page.getByText('Spáin stóðst ekki')).toBeTruthy();
      expect(container.textContent).not.toMatch(/Rangt|Rétt!/);
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    }
    // The predictions are not the end: the balance comes after them.
    expect(onComplete).not.toHaveBeenCalled();
    expect(page.getByRole('button', { name: 'Vigta' })).toBeTruthy();
  });

  it('weighs the samples of the first two steps on the balance, each named', () => {
    const { container, page } = open();
    expect(page.getByText('10 skrúfur')).toBeTruthy();
    expect(display(container)).toBe('Vog. Skjárinn sýnir 25,0 g.');
    predict(page, '1250 g');
    const shown = Array.from(container.querySelectorAll('[data-balance] svg')).map((svg) =>
      svg.getAttribute('aria-label')
    );
    expect(shown).toEqual(['Vog. Skjárinn sýnir 25,0 g.', 'Vog. Skjárinn sýnir 1250,0 g.']);
  });

  it('counts the atoms of both samples once the prediction is in', () => {
    const { container, page } = open();
    for (const step of KANNA_PREDICTIONS.slice(0, 2)) {
      predict(page, step.options[0].label);
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    }
    // The balances read what the question says is on them, to the same 0,1 g.
    expect(
      Array.from(container.querySelectorAll('[data-balance] svg')).map((svg) =>
        svg.getAttribute('aria-label')
      )
    ).toEqual(['Vog. Skjárinn sýnir 12,0 g.', 'Vog. Skjárinn sýnir 24,3 g.']);
    predict(page, 'Í kolefninu');
    const rows = Array.from(container.querySelectorAll('[data-count-table] tbody tr')).map((tr) =>
      Array.from(tr.children).map((cell) => cell.textContent)
    );
    expect(rows).toEqual([
      ['12,0 g af kolefni', '1,00 mól', '6,02 × 10²³'],
      ['24,3 g af magnesíum', '1,00 mól', '6,02 × 10²³'],
    ]);
    expect(page.getByText('Spáin stóðst ekki')).toBeTruthy();
  });
});

describe('Kanna in Mólhugtakið: Mólvogin', () => {
  it('starts with nothing weighed and no way on', () => {
    const { container, page } = open();
    toBalance(page);
    expect(display(container)).toBe('Vog. Ekkert er á henni enn.');
    expect(readout(container)).toEqual({ moles: '—', count: '—' });
    expect(forward(page).disabled).toBe(true);
    expect((page.getByRole('button', { name: 'Vigta' }) as HTMLButtonElement).disabled).toBe(true);
    // Four substances, two columns, nothing filled in.
    expect(page.getAllByLabelText('óútfyllt')).toHaveLength(8);
    expect(container.querySelector('[data-particle-line]')?.textContent).toBe(
      'Eitt atóm af kolefni vegur 12,011 amu.'
    );
  });

  it('shows the moles and the particles in what is weighed, and records only a mole', () => {
    const { container, page } = open();
    toBalance(page);

    weigh(page, '10');
    expect(display(container)).toBe('Vog. Skjárinn sýnir 10,00 g.');
    expect(readout(container)).toEqual({ moles: '0,833 mól', count: '5,01 × 10²³ atóm' });
    expect(status(container)).toBe('10,00 g af kolefni eru 0,833 mól. Það vantar upp á 1,000 mól.');
    expect(page.getAllByLabelText('óútfyllt')).toHaveLength(8);

    // The decimal comma, as a student types it.
    weigh(page, '12,01');
    expect(readout(container)).toEqual({ moles: '1,000 mól', count: '6,02 × 10²³ atóm' });
    expect(recordRow(page, /^Kolefni/)).toEqual(['12,011', '12,01']);
    expect(status(container)).toContain('Vigtaðu nú 1,000 mól af öðru efni.');
    expect(forward(page).disabled).toBe(true);
    expect(container.textContent).not.toMatch(/Rangt|Rétt!/);
  });

  it('asks for a mole of two substances, and then ends in Lokið', () => {
    const { container, page, onComplete } = open();
    toBalance(page);
    weigh(page, '12,01');

    fireEvent.click(page.getByRole('radio', { name: /^Vatn/ }));
    // A new substance: the pan is empty and the field is clear.
    expect(display(container)).toBe('Vog. Ekkert er á henni enn.');
    expect((page.getByLabelText('Massi') as HTMLInputElement).value).toBe('');
    expect(container.querySelector('[data-particle-line]')?.textContent).toBe(
      'Ein sameind af vatni vegur 18,015 amu.'
    );

    // Enter in the field weighs, as the button does.
    const field = page.getByLabelText('Massi');
    fireEvent.change(field, { target: { value: '18,02' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(readout(container)).toEqual({ moles: '1,000 mól', count: '6,02 × 10²³ sameindir' });
    expect(recordRow(page, /^Vatn/)).toEqual(['18,015', '18,02']);
    expect(status(container)).toContain('eitt mól vegur jafnmörg grömm og ein eind vegur í amu');

    expect(onComplete).not.toHaveBeenCalled();
    expect(forward(page).disabled).toBe(false);
    fireEvent.click(forward(page));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(page.getByText('Lokið')).toBeTruthy();
    expect(page.getByText(KANNA_SUMMARY)).toBeTruthy();
    expect(container.textContent).not.toMatch(/af \d+ rétt/);
  });

  it('keeps a mole on the record when the same substance is weighed again', () => {
    const { page } = open();
    toBalance(page);
    weigh(page, '12,01');
    weigh(page, '5');
    expect(recordRow(page, /^Kolefni/)).toEqual(['12,011', '12,01']);
  });

  it('takes no mass it cannot weigh', () => {
    const { container, page } = open();
    toBalance(page);
    for (const typed of ['abc', '0', '-3', '600']) {
      weigh(page, typed);
      expect(status(container), typed).toContain('Vogin tekur mest 500 g.');
      expect(display(container), typed).toBe('Vog. Ekkert er á henni enn.');
    }
  });

  it('counts formula units in a salt', () => {
    const { container, page } = open();
    toBalance(page);
    fireEvent.click(page.getByRole('radio', { name: /^Matarsalt/ }));
    weigh(page, '58,44');
    expect(readout(container)).toEqual({
      moles: '1,000 mól',
      count: '6,02 × 10²³ formúlueiningar',
    });
  });

  it('points at what one particle weighs only after several misses', () => {
    const { container, page } = open();
    toBalance(page);
    for (let n = 1; n < TRIES_BEFORE_NUDGE; n++) {
      weigh(page, String(n));
      expect(status(container), `try ${n}`).not.toContain('amu');
    }
    weigh(page, '11');
    expect(status(container)).toContain('Skoðaðu hvað eitt atóm vegur í amu.');
  });
});

describe('Kanna on the menu of Mólhugtakið', () => {
  it('is the first card, and shows Lokið once it has been played through', () => {
    const { container } = render(<App />);
    const page = within(container);
    const cards = Array.from(container.querySelectorAll('[data-level-card]')).map((card) =>
      card.getAttribute('data-level-card')
    );
    expect(cards).toEqual(['kanna', '1', '2', '3', 'flest', 'blad']);
    const card = () => container.querySelector('[data-level-card="kanna"]') as HTMLElement;
    expect(card().textContent).not.toContain('Lokið');

    fireEvent.click(card());
    toBalance(page);
    weigh(page, '12,01');
    fireEvent.click(page.getByRole('radio', { name: /^Súkrósi/ }));
    weigh(page, '342,3');
    fireEvent.click(forward(page));
    fireEvent.click(page.getByRole('button', { name: 'Til baka í valmynd' }));

    expect(card().textContent).toContain('Lokið');
    // No level was finished by it.
    for (const level of [1, 2, 3]) {
      expect(container.querySelector(`[data-level-card="${level}"]`)?.textContent).not.toContain(
        'Lokið'
      );
    }
    expect(JSON.parse(localStorage.getItem('molhugtakidProgress') ?? '{}').kannaCompleted).toBe(
      true
    );
  });
});
