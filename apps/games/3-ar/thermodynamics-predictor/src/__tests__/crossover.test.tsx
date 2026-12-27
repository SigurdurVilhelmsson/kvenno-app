import { cleanup, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { InteractiveGraphProps } from '@shared/components';

import { CrossoverPlace } from '../components/ProblemParts';
import { calculateDeltaG, crossoverTemperature } from '../utils/thermo-calculations';
import { ALL_PROBLEMS, answerRight, clockPastGuards, openProblem, stubBrowser } from './play';

/**
 * A crossover temperature is shown only where there is one.
 *
 * **Why this exists.** The game computed T = |ΔH° / ΔS°| for every problem. Where ΔH° and ΔS°
 * have opposite signs (scenarios 1 and 2) ΔG° never reaches 0 and the quotient is negative,
 * so the absolute value made one up: Demant → Grafít (id 15) was shown an
 * "Umbreytingarhitastig" of 576 K, told in red that 298 K was "undir T_cross", and its graph
 * drew a purple "ΔG = 0" point at 576 K where its own line stands at −3,8 kJ/mol. Id 27 (ATP)
 * had the same at 571 K, 40 kJ/mol off the line.
 */

const drawn: InteractiveGraphProps[] = [];

vi.mock('@shared/components', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@shared/components')>();
  return {
    ...actual,
    InteractiveGraph: (props: InteractiveGraphProps) => {
      drawn.push(props);
      return null;
    },
  };
});

clockPastGuards();

beforeEach(() => {
  drawn.length = 0;
  localStorage.clear();
  stubBrowser();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('crossoverTemperature', () => {
  it('is ΔH°/ΔS° where the two share a sign', () => {
    expect(crossoverTemperature(-92, -199)).toBeCloseTo(462.3, 1);
    expect(crossoverTemperature(44, 118)).toBeCloseTo(372.9, 1);
  });

  it('does not exist where they do not, or where ΔS° = 0', () => {
    expect(crossoverTemperature(-1.9, 3.3)).toBeNull();
    expect(crossoverTemperature(285, -137)).toBeNull();
    expect(crossoverTemperature(-50, 0)).toBeNull();
  });
});

/** The note that names the umbreytingarhitastig, under the problem or the graph. */
const NOTE = /^🎯 Umbreytingarhitastig:/;
/** The line that places the temperature against it, once the answer is out. */
const PLACE = / K er (undir|yfir|við) umbreytingarhitastigi/;
/** The purple point's entry in the graph's key. */
const KEY = 'Umbreytingarhitastig: ΔG° = 0';

describe('the crossover on screen', () => {
  it('every "ΔG° = 0" point on the graph lies on the problem’s own line', () => {
    for (const { problem } of ALL_PROBLEMS) {
      drawn.length = 0;
      openProblem(problem.id);
      const graph = drawn.at(-1)!;
      for (const line of graph.verticalLines ?? []) {
        const deltaG = calculateDeltaG(problem.deltaH, problem.deltaS, line.x);
        expect(Math.abs(deltaG), `id ${problem.id}: T_cross at ${line.x} K`).toBeLessThan(1e-9);
      }
      for (const marker of (graph.markers ?? []).filter((m) => m.y === 0)) {
        const deltaG = calculateDeltaG(problem.deltaH, problem.deltaS, marker.x);
        expect(Math.abs(deltaG - marker.y), `id ${problem.id}: marker`).toBeLessThan(1e-9);
      }
      cleanup();
    }
  });

  it('no crossover is named for a problem whose ΔG° never changes sign', () => {
    const oneSigned = ALL_PROBLEMS.filter(({ problem }) => problem.deltaH * problem.deltaS < 0);
    // Ids 15 and 27 are the two whose |ΔH°/ΔS°| lands inside the slider's 200–1200 K.
    expect(oneSigned.map(({ problem }) => problem.id)).toEqual(expect.arrayContaining([15, 27]));
    for (const { problem } of oneSigned) {
      const { container } = openProblem(problem.id);
      // Neither the note before the answer nor, once it is out, the line that places the
      // temperature against it.
      expect(within(container).queryByText(NOTE), `id ${problem.id}`).toBeNull();
      answerRight(container);
      expect(within(container).queryByText(NOTE), `id ${problem.id}`).toBeNull();
      expect(container.textContent, `id ${problem.id}`).not.toMatch(PLACE);
      // The key names the purple point only where one is drawn.
      expect(container.textContent, `id ${problem.id}`).not.toContain(KEY);
      cleanup();
    }
  });

  it('is still named where there is one', () => {
    // Id 11, Haber at 500 K: T = −91,8 / −0,199 = 461 K, with the book's ΔH°.
    const { container } = openProblem(11);
    expect(within(container).getByText(NOTE)).toBeTruthy();
    expect(container.textContent).toContain('461 K');
    answerRight(container);
    expect(container.textContent).toContain('500 K er yfir umbreytingarhitastiginu');
    expect(container.textContent).toMatch(PLACE);
    expect(container.textContent).toContain(KEY);
  });

  it('says undir, yfir or við with the case each takes', () => {
    const haber = ALL_PROBLEMS.find(({ problem }) => problem.id === 11)!.problem;
    const place = (temperature: number) => {
      const { container } = render(<CrossoverPlace problem={haber} temperature={temperature} />);
      const text = container.textContent!.replace(/^.* K er /, '');
      cleanup();
      return text;
    };
    expect(place(298)).toBe('undir umbreytingarhitastiginu');
    expect(place(700)).toBe('yfir umbreytingarhitastiginu');
    expect(place(crossoverTemperature(haber.deltaH, haber.deltaS)!)).toBe(
      'við umbreytingarhitastigið (jafnvægi)'
    );
  });

  it('marks it on the graph as a T, with no English word under the letter', () => {
    // The key under the graph names the point the dashed line runs to.
    const { container } = openProblem(11);
    expect(drawn.at(-1)!.verticalLines?.map((line) => line.label)).toEqual(['T = 461 K']);
    expect(container.textContent).toContain(KEY);
    expect(container.querySelector('sub')).toBeNull();
  });
});
