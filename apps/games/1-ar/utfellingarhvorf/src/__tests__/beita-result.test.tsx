import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { BeitaScreen } from '../components/BeitaScreen';
import { SCENARIOS } from '../data/problems';
import { playScenario, start, type How } from './beita-play';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();

/**
 * No running tally in part 3 — mobile-pass decision 1 (b). The counter read
 * `Dæmi 3 af 12 · 2 leyst` as the student went; the bar now reads `3/17`, the
 * run ends in the shared result screen with `N af M rétt`, and the menu's
 * part 3 card shows the best count.
 *
 * Queries are scoped to the rendered container (vitest runs with `retry: 2`
 * and no RTL auto-cleanup).
 */

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

/** Plays the run, the first scenarios as `slips` says and the rest right. Returns the count. */
function play(root: HTMLElement, slips: How[]): number {
  let counted = 0;
  for (let n = 0; n < SCENARIOS.length; n++) {
    expect(root.textContent).not.toMatch(/\d+ leyst/);
    expect(root.textContent).not.toMatch(/\d+ af \d+ rétt/);
    const played = playScenario(root, slips[n] ?? 'right');
    if (played.counted) counted++;
    expect(played.ended).toBe(n + 1 === SCENARIOS.length);
  }
  return counted;
}

describe('Part 3 reports a count at the end, not as it goes', () => {
  it('ends with "N af M rétt" and reports it', () => {
    const onComplete = vi.fn();
    const { container, unmount } = render(
      <BeitaScreen onComplete={onComplete} onBack={() => {}} />
    );
    start(container);
    const right = play(container, ['wrong-predict', 'wrong-identify', 'equation-twice']);
    expect(right).toBe(SCENARIOS.length - 3);
    expect(container.textContent).toContain(`${right} af ${SCENARIOS.length} rétt`);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(right, SCENARIOS.length);
    unmount();
  }, 30_000);

  it('counts an equation that is right at the second try', () => {
    const onComplete = vi.fn();
    const { container, unmount } = render(
      <BeitaScreen onComplete={onComplete} onBack={() => {}} />
    );
    start(container);
    expect(play(container, ['equation-second'])).toBe(SCENARIOS.length);
    expect(onComplete).toHaveBeenCalledWith(SCENARIOS.length, SCENARIOS.length);
    unmount();
  }, 30_000);

  it('"Æfa aftur" starts the run again from the first reaction, with no count', () => {
    const { container, unmount } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    start(container);
    play(container, ['wrong-predict']);
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    expect(container.textContent).toContain(`1/${SCENARIOS.length}`);
    expect(play(container, [])).toBe(SCENARIOS.length);
    expect(container.textContent).toContain(`${SCENARIOS.length} af ${SCENARIOS.length} rétt`);
    unmount();
  }, 30_000);

  it('shows the count on the menu’s part 3 card, and keeps the best run', () => {
    const { container, unmount } = render(<App />);
    const ui = within(container);
    const card = () => container.querySelector('[data-phase-card="beita"]')!;

    fireEvent.click(ui.getByRole('button', { name: /3\. Nettójónajafnan/ }));
    start(container);
    play(container, ['wrong-predict', 'equation-twice']);
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(card().textContent).toContain(`${SCENARIOS.length - 2} af ${SCENARIOS.length} rétt`);

    // A worse run afterwards does not take the better count off the card.
    fireEvent.click(ui.getByRole('button', { name: /3\. Nettójónajafnan/ }));
    start(container);
    play(container, ['wrong-predict', 'wrong-predict', 'wrong-predict']);
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(card().textContent).toContain(`${SCENARIOS.length - 2} af ${SCENARIOS.length} rétt`);
    unmount();
  }, 60_000);

  it('shows "Lokið" for a run finished before counts were kept', () => {
    localStorage.setItem('utfellingarhvorf-progress', JSON.stringify({ completed: ['beita'] }));
    const { container, unmount } = render(<App />);
    const card = container.querySelector('[data-phase-card="beita"]')!;
    expect(card.textContent).toContain('Lokið');
    expect(card.textContent).not.toMatch(/af \d+ rétt/);
    unmount();
  });
});
