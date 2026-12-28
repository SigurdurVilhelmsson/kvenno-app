import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { KannaScreen } from '../components/KannaScreen';
import { KANNA_PREDICTIONS } from '../data/kanna';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Kanna played through its real buttons: five predictions whose glass is
 * poured only once the student has committed, then the pouring bench, which
 * ends the section. Nothing in it is called right or wrong, and the menu says
 * `Lokið` whatever was picked.
 *
 * Queries are scoped to the render's container because the repo runs vitest
 * with `retry: 2`.
 */

clockPastNextGuard();
afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

type Page = ReturnType<typeof within>;

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<KannaScreen onComplete={onComplete} onBack={onBack} />);
  return { container, page: within(container), onComplete, onBack };
}

const STEPS = KANNA_PREDICTIONS.length + 1;
const position = (container: HTMLElement) =>
  container.querySelector('[aria-label$=" af ' + STEPS + '"]')?.getAttribute('aria-label');

function predict(page: Page, label: string) {
  fireEvent.click(page.getByRole('radio', { name: label }));
  fireEvent.click(page.getByRole('button', { name: 'Sjá hvað gerist' }));
}

const right = (index: number) => {
  const step = KANNA_PREDICTIONS[index];
  return step.options.find((o) => o.id === step.outcome)!.label;
};
const wrong = (index: number) => {
  const step = KANNA_PREDICTIONS[index];
  return step.options.find((o) => o.id !== step.outcome)!.label;
};

/** Go through the predictions, picking what happens (or not) each time. */
function toBench(page: Page, pick: (index: number) => string = right) {
  KANNA_PREDICTIONS.forEach((_, index) => {
    predict(page, pick(index));
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
  });
}

/** What marks each step's outcome picture, absent until the prediction is in. */
const outcomeOf = (container: HTMLElement) =>
  container.querySelector('[data-kanna-poured], [data-kanna-pairs]');

describe('Kanna in Útfellingarhvörf: the predictions', () => {
  it('opens on the first glass, unpoured, as step 1 of 6', () => {
    const { container, page } = open();
    expect(page.getByRole('heading', { level: 1 }).textContent).toBe('Kanna');
    expect(position(container)).toBe(`1 af ${STEPS}`);
    expect(page.getByText('Hvað gerist þegar lausnunum er hellt saman?')).toBeTruthy();
    expect(container.querySelector('[data-kanna-glasses]')?.textContent).toBe('AgNO₃NaCl?');
    expect(outcomeOf(container)).toBeNull();
    expect(page.queryByRole('button', { name: 'Helltu saman' })).toBeNull();
  });

  it('shows what happens only once the prediction is in', () => {
    const { container, page } = open();
    KANNA_PREDICTIONS.forEach((step, index) => {
      expect(outcomeOf(container), step.id).toBeNull();
      expect(page.queryByText(/^Spáin stóðst/), step.id).toBeNull();
      // Picking alone shows nothing either.
      fireEvent.click(page.getByRole('radio', { name: right(index) }));
      expect(outcomeOf(container), step.id).toBeNull();
      fireEvent.click(page.getByRole('button', { name: 'Sjá hvað gerist' }));
      expect(outcomeOf(container), step.id).not.toBeNull();
      expect(page.getByText(step.explanation), step.id).toBeTruthy();
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    });
  });

  it('says whether the prediction held, in the shared words, and nothing more', () => {
    const { page } = open();
    predict(page, wrong(0));
    expect(page.getByText('Spáin stóðst ekki')).toBeTruthy();
    expect(page.queryByText(/rétt|rangt/i)).toBeNull();
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    predict(page, right(1));
    expect(page.getByText('Spáin stóðst')).toBeTruthy();
    expect(page.queryByText(/rétt|rangt/i)).toBeNull();
  });

  it('does not name the first solid until the student has said which ions made it', () => {
    const { container, page } = open();
    predict(page, right(0));
    expect(container.textContent).not.toContain('AgCl');
    expect(
      page.getByText('Hvítt fast efni myndast og sest á botninn. Það heitir botnfall.')
    ).toBeTruthy();
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    // The pair question shows the poured glass beside its four ions, still unnamed.
    expect(container.querySelector('[data-kanna-glasses]')?.textContent).toContain(
      'Ag⁺, NO₃⁻, Na⁺ og Cl⁻'
    );
    expect(container.textContent).not.toContain('AgCl');
  });

  it('answers the pair question with all four pairs, one of them marked as the solid', () => {
    const { container, page } = open();
    predict(page, right(0));
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    predict(page, right(1));
    const rows = [...container.querySelectorAll('[data-kanna-pairs] tbody tr')].map(
      (row) => row.textContent
    );
    expect(rows).toEqual([
      'Ag⁺ og NO₃⁻AgNO₃tær lausn, var í glasi',
      'Na⁺ og Cl⁻NaCltær lausn, var í glasi',
      'Ag⁺ og Cl⁻AgCl▼ leysist ekki upp: botnfallið',
      'Na⁺ og NO₃⁻NaNO₃leysist upp í vatni',
    ]);
  });

  it('names the solid of the later glasses with its colour', () => {
    const { page } = open();
    const seen: string[] = [];
    KANNA_PREDICTIONS.forEach((_, index) => {
      predict(page, right(index));
      for (const line of ['Hvítt botnfall myndast: AgCl', 'Gult botnfall myndast: PbI₂']) {
        if (page.queryByText(line)) seen.push(line);
      }
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    });
    expect(seen).toEqual(['Hvítt botnfall myndast: AgCl', 'Gult botnfall myndast: PbI₂']);
  });

  it('counts the steps in the bar as the student goes', () => {
    const { container, page } = open();
    KANNA_PREDICTIONS.forEach((_, index) => {
      expect(position(container)).toBe(`${index + 1} af ${STEPS}`);
      predict(page, right(index));
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    });
    expect(position(container)).toBe(`${STEPS} af ${STEPS}`);
  });
});

describe('Kanna in Útfellingarhvörf: the pouring bench after the predictions', () => {
  it('comes last, with every pair still to pour and the way on closed', () => {
    const { page, onComplete } = open();
    toBench(page);
    expect(page.getByRole('heading', { name: 'Helltu saman og sjáðu' })).toBeTruthy();
    expect(page.getByRole('button', { name: 'Helltu saman' })).toBeTruthy();
    expect(page.queryByRole('radio')).toBeNull();
    expect(page.getByRole('button', { name: 'Áfram' })).toHaveProperty('disabled', true);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('is reached the same whatever was predicted', () => {
    const { page } = open();
    toBench(page, wrong);
    expect(page.getByRole('button', { name: 'Helltu saman' })).toBeTruthy();
  });

  it('ends the section once a glass of each kind has been poured', () => {
    const { page, onComplete } = open();
    toBench(page);
    fireEvent.click(page.getByRole('button', { name: 'Helltu saman' }));
    fireEvent.click(page.getByRole('button', { name: 'NaCl + KNO₃' }));
    fireEvent.click(page.getByRole('button', { name: 'Helltu saman' }));
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('goes back to the menu from any step by the bar', () => {
    const { page, onBack } = open();
    predict(page, right(0));
    fireEvent.click(page.getByRole('button', { name: /Til baka/ }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('Kanna in the game', () => {
  it('is marked Lokið on the menu, with no count, after wrong predictions too', () => {
    const { container, unmount } = render(<App />);
    const page = within(container);
    fireEvent.click(container.querySelector<HTMLElement>('[data-phase-card="kanna"]')!);
    toBench(page, wrong);
    fireEvent.click(page.getByRole('button', { name: 'Helltu saman' }));
    fireEvent.click(page.getByRole('button', { name: 'NaCl + KNO₃' }));
    fireEvent.click(page.getByRole('button', { name: 'Helltu saman' }));
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    expect(page.getByRole('heading', { level: 1 }).textContent).toBe(
      '1. Leysnireglur og jónajöfnur'
    );
    fireEvent.click(page.getByRole('button', { name: /Til baka/ }));
    const card = container.querySelector<HTMLElement>('[data-phase-card="kanna"]')!;
    expect(card.textContent).toContain('✓ Lokið');
    expect(card.textContent).not.toMatch(/af \d+ rétt/);
    unmount();
  }, 30_000);

  it('starts again at the first glass when reopened', () => {
    const { container, unmount } = render(<App />);
    const page = within(container);
    fireEvent.click(container.querySelector<HTMLElement>('[data-phase-card="kanna"]')!);
    predict(page, right(0));
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    fireEvent.click(page.getByRole('button', { name: /Til baka/ }));
    fireEvent.click(container.querySelector<HTMLElement>('[data-phase-card="kanna"]')!);
    expect(page.getByText('Hvað gerist þegar lausnunum er hellt saman?')).toBeTruthy();
    unmount();
  }, 30_000);
});
