// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { KannaScreen } from '../components/KannaScreen';
import { KANNA_STEPS, KANNA_SUMMARY } from '../data/kanna';
import { clockPastNextGuard } from './level-play';

/**
 * Kanna played through its real buttons: every prediction shows its outcome only once
 * the student has committed, a prediction is never called right or wrong, and the
 * section ends in `Lokið` whatever was picked.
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

const OUTCOME_VIEW = '[data-system-view="shown"], [data-cups="after"], [data-ledger]';

/** Pick `label`, commit, and return whether the game said the prediction held. */
function predict(page: ReturnType<typeof within>, label: string) {
  fireEvent.click(page.getByRole('radio', { name: label }));
  fireEvent.click(page.getByRole('button', { name: 'Sjá hvað gerist' }));
}

describe('Kanna in Lögmál Hess', () => {
  it('shows what happens only once the prediction is in', () => {
    const { container, page } = open();
    for (const step of KANNA_STEPS) {
      expect(page.getByText(step.question)).toBeTruthy();
      expect(container.querySelector(OUTCOME_VIEW), step.id).toBeNull();
      expect(container.textContent, step.id).not.toContain(step.explanation);
      // Nothing can be seen before an option is picked.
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

  it('shows both cups with their first reading, and the second once the prediction is in', () => {
    const { container, page } = open();
    for (const step of KANNA_STEPS.slice(0, 2)) {
      predict(page, step.options[0].label);
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    }
    const read = () =>
      Array.from(container.querySelectorAll('[data-cup-reading]')).map((el) => el.textContent);
    // As much of the reactants in each cup, whatever the water.
    const reactants = container.querySelectorAll('[data-particle="efni"]').length;
    expect(reactants).toBe(12);
    expect(read()).toEqual(['20,0 °C → ?', '20,0 °C → ?']);
    predict(page, KANNA_STEPS[2].options[0].label);
    expect(read()).toEqual(['20,0 °C → 30,0 °C', '20,0 °C → 25,0 °C']);
  });

  it('names the system and its surroundings before the prediction, and says what is asked', () => {
    const { container } = open();
    const label = container.querySelector('[data-system-view] svg')?.getAttribute('aria-label');
    expect(label).toContain('Kerfi: efnin í pokanum.');
    expect(label).toContain('Umhverfi: höndin og loftið.');
    expect(label).toContain('það sem spurt er um');
    expect(container.querySelector('[data-flow]')).toBeNull();
    expect(container.querySelector('[data-note]')).toBeNull();
  });

  it('draws the heat leaving the system for the hand warmer and entering it for the cold pack', () => {
    const { container, page } = open();
    const label = () =>
      container.querySelector('[data-system-view] svg')?.getAttribute('aria-label') ?? '';

    predict(page, KANNA_STEPS[0].options[0].label);
    expect(label()).toContain('Varmi, q, fer úr kerfinu í umhverfið.');
    expect(container.querySelector('[data-note]')?.textContent).toBe('q < 0: útvermið ferli');
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));

    predict(page, KANNA_STEPS[1].options[0].label);
    expect(label()).toContain('Varmi, q, fer úr umhverfinu í kerfið.');
    expect(container.querySelector('[data-note]')?.textContent).toBe('q > 0: innvermið ferli');
  });

  it('goes back from the bar and from the result', () => {
    const { page, onBack } = open();
    fireEvent.click(page.getByRole('button', { name: /Til baka/ }));
    expect(onBack).toHaveBeenCalledTimes(1);
    for (const step of KANNA_STEPS) {
      predict(page, step.options[0].label);
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    }
    fireEvent.click(page.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(2);
  });
});
