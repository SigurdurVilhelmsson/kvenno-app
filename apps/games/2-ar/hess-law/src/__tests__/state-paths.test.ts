import { describe, expect, it } from 'vitest';

import { printDecimal } from '@shared/utils';

import { STATE_PATHS } from '../data/state-paths';
import { netChange, parseSide } from '../utils/equation-math';

/**
 * The panel under Stig 1 claims that two routes between the same states have the same ΔH. These
 * hold the data to it: the steps add up to the whole as equations and as numbers, and the
 * numbers still add up the way they are printed.
 */

const amounts = (side: string) => Object.fromEntries(parseSide(side));

/** A side with what is on both sides of a step taken in: CO is made while ½O₂ waits. */
function plus(side: Record<string, number>, change: Record<string, number>, sign: 1 | -1) {
  const total = { ...side };
  for (const [species, n] of Object.entries(change)) {
    total[species] = (total[species] ?? 0) + sign * n;
    if (Math.abs(total[species]) < 1e-9) delete total[species];
  }
  return total;
}

describe.each(STATE_PATHS)('$id', (example) => {
  const { start, middle, end, steps, middleH, totalDeltaH } = example;

  it('goes from the start by way of the middle to the end', () => {
    let state = amounts(start);
    for (const [step, next] of [
      [steps[0], middle],
      [steps[1], end],
    ] as const) {
      // Every step uses only what is there.
      for (const [species, n] of Object.entries(amounts(step.reactants))) {
        expect(state[species] ?? 0).toBeGreaterThanOrEqual(n - 1e-9);
      }
      state = plus(state, amounts(step.reactants), -1);
      state = plus(state, amounts(step.products), 1);
      expect(state).toEqual(amounts(next));
    }
  });

  it('has steps that sum to the whole equation', () => {
    expect(Object.fromEntries(netChange(steps))).toEqual(
      Object.fromEntries(netChange([{ reactants: start, products: end }]))
    );
  });

  it('has the same ΔH both ways, and in the numbers as printed', () => {
    expect(steps[0].deltaH).toBeCloseTo(middleH, 9);
    expect(steps[0].deltaH + steps[1].deltaH).toBeCloseTo(totalDeltaH, 9);
    const printed = (value: number) =>
      Math.round(Number(printDecimal(value, 1).replace('−', '-').replace(',', '.')) * 10);
    expect(printed(steps[0].deltaH) + printed(steps[1].deltaH)).toBe(printed(totalDeltaH));
  });

  it('says in words what lies between, and that it cancels', () => {
    expect(example.stepwise).toMatch(/^Fyrst .+ Síðan /);
    expect(example.cancels).toMatch(/í skrefi 1 og .+ í skrefi 2, svo að .+ stytt[ai]st út\.$/);
  });
});

describe('the values', () => {
  it('are the book’s', () => {
    const values = Object.fromEntries(
      STATE_PATHS.map((e) => [
        e.id,
        [...e.steps.map((s) => s.deltaH), e.totalDeltaH].map((v) => Number(v.toFixed(1))),
      ])
    );
    expect(values).toEqual({
      'carbon-dioxide': [-110.5, -283, -393.5],
      'water-formation': [-241.8, -44, -285.8],
      ammonia: [1126.6, -1172.5, -45.9],
    });
  });
});
