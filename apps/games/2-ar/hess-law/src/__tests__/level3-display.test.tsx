// @vitest-environment jsdom
import { render, fireEvent, cleanup, within } from '@testing-library/react';
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';

import { CO_COMBUSTION_RXN, Level3 } from '../components/Level3';
import { gameTranslations } from '../i18n';

/**
 * What Level 3 prints, read through the real Icelandic strings rather than a key stub,
 * since several of the defects lived in the translations: numbers with a decimal point,
 * ASCII formulas under a Unicode equation, a wrong-answer line that quoted a ±2 kJ/mol
 * tolerance beside a 2 % grader, and a "find ΔH°f(SO₂)" challenge whose table printed it.
 */

// Næsta ignores a press within 400 ms of appearing (the P3 double-tap guard,
// `useArmedAfter`), and so does the Athuga that comes back after Reyna aftur, so the
// clock is driven by hand: `advanceTo` and `again` wait it out.
let clock = 1000;
beforeEach(() => {
  clock = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const IS = (gameTranslations as unknown as { is: Record<string, unknown> }).is;
const SHARED: Record<string, string> = {
  'common.back': 'Til baka',
  'common.correct': 'Rétt!',
  'common.incorrect': 'Rangt',
};

function t(key: string, fallback?: string): string {
  const value = key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], IS);
  if (typeof value === 'string') return value;
  return SHARED[key] ?? fallback ?? key;
}

const ANSWERS = ['-890,6', '-91,8', '191,6', '-110,5', '-1366,9', '-851,8'];

function start() {
  const view = render(<Level3 t={t} onComplete={() => {}} onBack={() => {}} />);
  const page = within(view.container);
  fireEvent.click(page.getByRole('button', { name: 'Byrja' }));
  return { view, page };
}

function answer(page: ReturnType<typeof within>, value: string) {
  fireEvent.change(page.getByLabelText(/ΔH°/), { target: { value } });
  fireEvent.click(page.getByRole('button', { name: 'Athuga' }));
}

function advanceTo(page: ReturnType<typeof within>, index: number) {
  for (let i = 0; i < index; i++) {
    answer(page, ANSWERS[i]);
    clock += 500;
    fireEvent.click(page.getByRole('button', { name: 'Næsta' }));
  }
}

/** `Reyna aftur`, then `Athuga` on what is still in the field. */
function again(page: ReturnType<typeof within>) {
  clock += 500;
  fireEvent.click(page.getByRole('button', { name: 'Reyna aftur' }));
  clock += 500;
  fireEvent.click(page.getByRole('button', { name: 'Athuga' }));
}

const verdict = (view: { container: HTMLElement }) =>
  view.container.querySelector('.feedback-panel')?.textContent ?? '';

describe('hess-law level 3 wrong-answer line', () => {
  it('says "slóst" and quotes the tolerance the grader applies, with the last verdict', () => {
    const { page, view } = start();
    answer(page, '-800');
    // The first wrong verdict says how the sum is built, and prints no answer.
    expect(verdict(view)).toContain('Rangt');
    expect(verdict(view)).not.toMatch(/Rétt svar|890|slóst/);

    again(page);
    const text = verdict(view);
    expect(text).toContain('Þú slóst inn -800. Munurinn er +90,6 kJ/mól');
    // 2 % of 890,6 kJ/mol is 17,8 kJ/mol — the old line said ±2.
    expect(text).toMatch(/leyft svigrúm: ±17,8 kJ\/mól\)\./);
    expect(text).toContain('Rétt svar: -890,6 kJ/mól');
    expect(page.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('is right about the tolerance: an answer 17 kJ/mol out is accepted', () => {
    const { page } = start();
    answer(page, '-873,3');
    expect(page.getByText('Rétt!')).toBeTruthy();
  });
});

describe('hess-law level 3 reverse challenge', () => {
  it('does not show the ΔH°f it asks for until the answer is checked', () => {
    const { page } = start();
    advanceTo(page, 3);
    expect(page.getByText(/Finndu ΔH°f fyrir CO\(g\)/)).toBeTruthy();
    fireEvent.click(page.getByRole('button', { name: 'Sýna ΔH°f töflu' }));

    const card = page.getByText('CO(g)', { selector: '.font-mono.font-bold' }).parentElement!;
    expect(card.textContent).toContain('? kJ/mól');
    expect(card.textContent).not.toMatch(/110/);
    const total = page.getByText(/Samtals hvarfefni:/).textContent ?? '';
    expect(total).toMatch(/\?/);
    expect(total).not.toMatch(/110|221/);

    // A first wrong try leaves both in place: the table would answer the second.
    answer(page, '-300');
    expect(card.textContent).toContain('? kJ/mól');
    expect(page.getByText(/Samtals hvarfefni:/).textContent).toMatch(/\?/);

    again(page);
    expect(card.textContent).toContain('-110,52 kJ/mól');
  });

  it('shows no total before the last verdict on any challenge', () => {
    const { page } = start();
    for (let i = 0; i < ANSWERS.length; i++) {
      for (const label of [/Samtals myndefni:/, /Samtals hvarfefni:/]) {
        expect(page.getByText(label).textContent, `challenge ${i + 1}`).toMatch(/\? kJ$/);
      }
      answer(page, ANSWERS[i]);
      expect(page.getByText(/Samtals myndefni:/).textContent).not.toMatch(/\?/);
      clock += 500;
      fireEvent.click(page.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
    }
  });

  /**
   * Year-2 audit, 2026-11-15: the old item was S + O₂ → SO₂ with ΔH°rxn given, which is
   * ΔH°f(SO₂) itself, so the question printed its answer. The given value must differ from
   * the answer, and the answer must follow from it and the book's ΔH°f(CO₂).
   */
  it('gives a ΔH°rxn that is not the answer', () => {
    const { page } = start();
    advanceTo(page, 3);
    const desc = page.getByText(/Finndu ΔH°f fyrir CO\(g\)/).textContent ?? '';
    expect(desc).toContain('-566,0');
    expect(desc).not.toMatch(/110/);
    expect(CO_COMBUSTION_RXN).toBe(-566);
    expect((2 * -393.51 - CO_COMBUSTION_RXN) / 2).toBeCloseTo(-110.51, 2);
  });
});
