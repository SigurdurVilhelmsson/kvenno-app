// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { KannaScreen } from '../components/KannaScreen';
import { KANNA_STEPS, KANNA_SUMMARY, SUCCESSIVE, firstEnergy, kJ } from '../data/jonunarorka';
import { clockPastNextGuard } from './next-guard-clock';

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

/** What the card's picture of atoms says to a screen reader. */
const pictureSays = (container: HTMLElement) =>
  container.querySelector('[data-kanna-picture] svg')!.getAttribute('aria-label')!;
/** How each of its atoms is drawn. */
const looks = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('[data-atom]')).map((g) => g.getAttribute('data-look'));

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

    // The first pair: the whole run of twenty.
    predict(page, KANNA_STEPS[5].options[0].label);
    expect(marked()).toEqual(['O', 'S']);
    expect(symbols()).toHaveLength(20);
  });

  it('keeps the asked energy and the shells out of the picture until the prediction is in', () => {
    const { container, page } = open();
    const played = KANNA_STEPS.filter((s) => s.id !== 'othekkt');
    const seen: Record<string, { before: string; after: string; looks: (string | null)[][] }> = {};
    for (const step of KANNA_STEPS) {
      const drawn = played.includes(step);
      const before = drawn ? pictureSays(container) : '';
      const looksBefore = looks(container);
      predict(page, step.options[0].label);
      if (drawn) {
        seen[step.id] = {
          before,
          after: pictureSays(container),
          looks: [looksBefore, looks(container)],
        };
      }
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    }
    const open_ = 'Orkan er það sem spurt er um.';
    const asked: Record<string, string[]> = {
      onnur: [kJ(SUCCESSIVE.K.kJ[1])],
      stokk: SUCCESSIVE.Ca.kJ.slice(0, 4).map(kJ),
      'nytt-hvolf': [kJ(firstEnergy('Li').kJ)],
      undirhvolf: [kJ(firstEnergy('B').kJ)],
      porun: ['tvær rafeindir'],
    };
    for (const step of played) {
      const { before, after } = seen[step.id];
      expect(before, step.id).toContain(open_);
      expect(before, step.id).not.toMatch(/stökk/i);
      expect(after, step.id).not.toContain(open_);
      for (const value of asked[step.id]) {
        expect(before, step.id).not.toContain(value);
        expect(after, step.id).toContain(value);
      }
    }
    // The shells are what kalíum's and kalsíum's numbers are evidence for, a second shell is
    // litíum's answer, and 2p is bór's.
    expect(seen.onnur.looks).toEqual([Array(2).fill('haze'), Array(2).fill('shells')]);
    expect(seen.stokk.looks).toEqual([Array(4).fill('haze'), Array(4).fill('shells')]);
    expect(seen['nytt-hvolf'].looks).toEqual([
      ['shells', 'shells', 'haze'],
      ['shells', 'shells', 'shells'],
    ]);
    expect(seen.undirhvolf.looks).toEqual([Array(3).fill('shells'), Array(3).fill('subshells')]);
  });

  it('draws the shells the game’s own configurations have, and súrefni’s pair', () => {
    const { container, page } = open();
    predict(page, KANNA_STEPS[0].options[0].label);
    expect(pictureSays(container)).toContain('Rafeindir í hvolfum: 2, 8, 8, 1.');
    expect(pictureSays(container)).toContain('Rafeindir í hvolfum: 2, 8, 8.');
    fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    for (const step of KANNA_STEPS.slice(1, 5)) {
      predict(page, step.options[0].label);
      fireEvent.click(page.getByRole('button', { name: 'Áfram' }));
    }
    const boxes = () =>
      Array.from(container.querySelectorAll('[data-subshell="2p"]')).map((g) =>
        g.getAttribute('data-boxes')
      );
    expect(boxes()).toEqual(['1,1,0', '1,1,1', 'asked']);
    predict(page, KANNA_STEPS[5].options[0].label);
    expect(boxes()).toEqual(['1,1,0', '1,1,1', '2,1,1']);
    expect(pictureSays(container)).toContain('2p: tvær rafeindir, ein rafeind, ein rafeind.');
  });
});
