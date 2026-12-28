import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BeitaScreen } from '../components/BeitaScreen';
import { PRECIPITATING, SCENARIOS } from '../data/problems';
import { playScenario, start } from './beita-play';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();

/**
 * "Hvort efnið fellur út?" offered the two possible products in data order,
 * and every precipitating scenario is written with the precipitating cation in
 * the first bottle — so the precipitate was the left-hand button on all twelve,
 * and "tap the left one" passed the question without reading a rule. The
 * options now shuffle per scenario, the idiom `docs/README.md` records for
 * `2-ar/kinetics` and `2-ar/organic-nomenclature`.
 *
 * Grading compares formulas, not positions, so no answer key moved. These tests
 * play the real component through every scenario and choose by formula.
 *
 * Queries are scoped to the rendered container rather than `screen`: the repo
 * runs vitest with `retry: 2` and no RTL auto-cleanup, so a failed attempt
 * leaves its DOM behind.
 */

beforeEach(() => {
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * Play every scenario correctly, choosing by formula, and return where the
 * precipitate sat among the two options each time.
 */
function playRun(): number[] {
  const { container, unmount } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
  start(container);
  const positions: number[] = [];
  for (let n = 0; n < SCENARIOS.length; n++) {
    const { position, counted } = playScenario(container);
    expect(counted).toBe(true);
    if (position !== null) positions.push(position);
  }
  expect(container.textContent).toContain(`${SCENARIOS.length} af ${SCENARIOS.length} rétt`);
  unmount();
  return positions;
}

describe('the data the identify step draws from', () => {
  it('still lists the precipitate first in every scenario', () => {
    // Not a defect in itself — it is why the rendering must shuffle. If the data
    // is ever reordered instead, this says so rather than going vacuous.
    for (const s of PRECIPITATING) {
      expect(
        s.reaction.precipitates.map((p) => p.formula),
        s.id
      ).toEqual([s.reaction.products[0].formula]);
    }
  });
});

describe('Part 3: which product precipitates is not given away by position', () => {
  it('does not always put the precipitate on the same button', () => {
    // Twelve precipitating scenarios, played twice: without a shuffle every
    // position is 0; with one, all 24 landing on the same side is 2^-23.
    // Two full runs through the real component take about 10 s on their own,
    // which is the suite's default timeout, hence the explicit one below.
    const positions = [...playRun(), ...playRun()];
    expect(positions.length).toBe(2 * PRECIPITATING.length);
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect(new Set(positions).size, 'the precipitate is always the same button').toBe(2);
  }, 60_000);

  it('grades by formula, so the other product is wrong wherever it is shown', () => {
    for (let mount = 0; mount < 6; mount++) {
      const { container, unmount } = render(
        <BeitaScreen onComplete={() => {}} onBack={() => {}} />
      );
      start(container);
      // The helper asserts that the other product is marked wrong, and says
      // which rule makes it soluble, before it goes on to the right one.
      expect(playScenario(container, 'wrong-identify').counted).toBe(false);
      unmount();
    }
  });
});
