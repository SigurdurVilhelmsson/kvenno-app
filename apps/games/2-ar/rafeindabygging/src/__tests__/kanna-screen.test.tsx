// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { KannaScreen } from '../components/KannaScreen';
import { KANNA_STEPS, KANNA_SUMMARY, SUCCESSIVE, kJ } from '../data/jonunarorka';

/**
 * Kanna played through its real buttons: every prediction shows its outcome only once the
 * student has committed, a prediction is never called right or wrong, and the section ends in
 * `Lokið` whatever was picked.
 *
 * Queries are scoped to the render's container because the repo runs vitest with `retry: 2`.
 */

clockPastNextGuard();
afterEach(cleanup);

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<KannaScreen onComplete={onComplete} onBack={onBack} />);
  return { container, page: within(container), onComplete, onBack };
}

/** A picture that is only an outcome: bars with the jump marked, or the dots. */
const OUTCOME_VIEW = '[data-successive-bars][data-jump], [data-energy-dots]';

function predict(page: ReturnType<typeof within>, label: string) {
  fireEvent.click(page.getByRole('radio', { name: label }));
  fireEvent.click(page.getByRole('button', { name: 'Sjá hvað gerist' }));
}

describe('Kanna in Rafeindabygging', () => {
  it('shows what happens only once the prediction is in', () => {
    const { container, page } = open();
    for (const step of KANNA_STEPS) {
      expect(page.getByText(step.question)).toBeTruthy();
      expect(container.querySelector(OUTCOME_VIEW), step.id).toBeNull();
      expect(container.textContent, step.id).not.toContain(step.explanation);
      expect(
        (page.getByRole('button', { name: 'Sjá hvað gerist' }) as HTMLButtonElement).disabled
      ).toBe(true);

      predict(page, step.options.find((o) => o.id === step.outcome)!.label);
      expect(container.querySelector(OUTCOME_VIEW), step.id).not.toBeNull();
      expect(page.getByText('Spáin stóðst')).toBeTruthy();
      expect(container.textContent).toContain(step.explanation);
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    }
  });

  it('says a prediction did not hold without calling it wrong, and still ends in Lokið', () => {
    const { container, page, onComplete } = open();
    for (const step of KANNA_STEPS) {
      predict(page, step.options.find((o) => o.id !== step.outcome)!.label);
      expect(page.getByText('Spáin stóðst ekki')).toBeTruthy();
      expect(container.textContent).not.toMatch(/Rangt|Rétt!/);
      expect(onComplete).not.toHaveBeenCalled();
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    }
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(page.getByText('Lokið')).toBeTruthy();
    expect(page.getByText(KANNA_SUMMARY)).toBeTruthy();
    expect(container.textContent).not.toMatch(/af \d+ rétt/);
  });

  it('shows the unknown element’s bars before the question, unnamed and with no jump marked', () => {
    const { container, page } = open();
    for (const step of KANNA_STEPS.slice(0, 2)) {
      predict(page, step.options[0].label);
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    }
    const before = container.querySelector('[data-successive-bars]');
    expect(before).not.toBeNull();
    expect(before!.hasAttribute('data-jump')).toBe(false);
    const said = before!.querySelector('svg')!.getAttribute('aria-label')!;
    expect(said).toContain('Óþekkt frumefni X');
    expect(said).not.toMatch(/arsen|stökk/i);
    // All six of the book's values are there to read.
    for (const value of SUCCESSIVE.As.kJ) expect(said).toContain(kJ(value));

    predict(page, KANNA_STEPS[2].options[0].label);
    const after = container.querySelector('[data-successive-bars][data-jump]');
    expect(after!.querySelector('svg')!.getAttribute('aria-label')).toContain(
      'Stóra stökkið kemur á eftir 5. rafeindinni.'
    );
  });

  it('draws the dips only once they have been predicted', () => {
    const { container, page } = open();
    const marked = () =>
      Array.from(container.querySelectorAll('[data-energy-dots] [data-marked]')).map(
        (g) => g.querySelector('text:last-of-type')!.textContent
      );
    const symbols = () =>
      Array.from(container.querySelectorAll('[data-energy-dots] g')).map(
        (g) => g.querySelector('text:last-of-type')!.textContent
      );
    for (const step of KANNA_STEPS.slice(0, 3)) {
      predict(page, step.options[0].label);
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    }
    // A new shell: each noble gas and the element after it, and nothing from inside a period.
    predict(page, KANNA_STEPS[3].options[0].label);
    expect(marked()).toEqual(['Li', 'Na', 'K']);
    expect(symbols()).toEqual(['He', 'Li', 'Ne', 'Na', 'Ar', 'K']);
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));

    // A new subshell: as far as bór and ál, so nitur and súrefni are still unseen.
    predict(page, KANNA_STEPS[4].options[0].label);
    expect(marked()).toEqual(['B', 'Al']);
    expect(symbols()).not.toContain('O');
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));

    // The first pair: the whole run of twenty, and the two 2p subshells side by side.
    predict(page, KANNA_STEPS[5].options[0].label);
    expect(marked()).toEqual(['O', 'S']);
    expect(symbols()).toHaveLength(20);
    const boxes = Array.from(container.querySelectorAll('[data-subshell="2p"]')).map((el) =>
      el.getAttribute('aria-label')
    );
    expect(boxes).toEqual([
      'Nitur, 2p: ein rafeind, ein rafeind, ein rafeind',
      'Súrefni, 2p: tvær rafeindir, ein rafeind, ein rafeind',
    ]);
  });
});
