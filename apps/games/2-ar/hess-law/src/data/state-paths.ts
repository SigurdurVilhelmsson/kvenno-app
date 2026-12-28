import { FORMATION_ENTHALPY } from '@shared/data/thermo';

import { parseSide } from '../utils/equation-math';

/**
 * The state-function panel under part 1's items: one reaction reached in one step and in two.
 *
 * Each route is written out as equations, because a route's name alone says nothing. The panel
 * used to offer `Gegnum CO`, `Gegnum H₂O(g)` and `Gegnum atóm` with no equation in sight, and
 * Siggi asked what they mean (2026-12-26): the middle one read as making water by way of water.
 * So a text here says what happens, in the order it happens, and names the substance in between.
 *
 * No ΔH is written down. Each is worked out from the formation enthalpies of the states the
 * arrows run between, so the steps add up to the whole because they are the same differences.
 */

export interface PathStep {
  reactants: string;
  products: string;
  /** kJ for the equation as it is written. */
  deltaH: number;
}

export interface StatePathExample {
  id: string;
  /** What is formed, as the button names it. */
  product: string;
  /** The three states the diagram draws as levels: everything present, before, between, after. */
  start: string;
  middle: string;
  end: string;
  /** Vermi of the middle and the last state, counted from the first, kJ. */
  middleH: number;
  totalDeltaH: number;
  /** What happens on the way straight there. */
  direct: string;
  /** What happens on the way round, step by step. */
  stepwise: string;
  steps: [PathStep, PathStep];
  /** Why what lies in between is not in the sum. */
  cancels: string;
}

/** The vermi of everything on one side of an equation, from the book's formation enthalpies. */
function enthalpyOf(side: string): number {
  let total = 0;
  for (const [species, amount] of parseSide(side)) {
    const value = FORMATION_ENTHALPY[species];
    if (value === undefined) throw new RangeError(`No ΔH°f for ${species} in @shared/data/thermo.`);
    total += amount * value;
  }
  return total;
}

const deltaH = (reactants: string, products: string): number =>
  enthalpyOf(products) - enthalpyOf(reactants);

type Side = [reactants: string, products: string];

function example(
  written: Pick<
    StatePathExample,
    'id' | 'product' | 'start' | 'middle' | 'end' | 'direct' | 'stepwise' | 'cancels'
  >,
  steps: [Side, Side]
): StatePathExample {
  const { start, middle, end } = written;
  return {
    ...written,
    middleH: deltaH(start, middle),
    totalDeltaH: deltaH(start, end),
    steps: steps.map(([reactants, products]) => ({
      reactants,
      products,
      deltaH: deltaH(reactants, products),
    })) as [PathStep, PathStep],
  };
}

export const STATE_PATHS: StatePathExample[] = [
  example(
    {
      id: 'carbon-dioxide',
      product: 'CO₂',
      start: 'C(s) + O₂(g)',
      middle: 'CO(g) + ½O₂(g)',
      end: 'CO₂(g)',
      direct: 'Kolefnið brennur alveg og verður strax að koldíoxíði, CO₂.',
      stepwise:
        'Fyrst brennur kolefnið aðeins að hluta og verður að kolmónoxíði, CO. Síðan brennur kolmónoxíðið og verður að koldíoxíði, CO₂.',
      cancels: 'CO myndast í skrefi 1 og hvarfast í skrefi 2, svo að það styttist út.',
    },
    [
      ['C(s) + ½O₂(g)', 'CO(g)'],
      ['CO(g) + ½O₂(g)', 'CO₂(g)'],
    ]
  ),
  example(
    {
      id: 'water-formation',
      product: 'H₂O(l)',
      start: 'H₂(g) + ½O₂(g)',
      middle: 'H₂O(g)',
      end: 'H₂O(l)',
      direct: 'Vetni og súrefni mynda strax fljótandi vatn, H₂O(l).',
      stepwise:
        'Fyrst myndast vatnsgufa, H₂O(g). Síðan þéttist gufan og verður að fljótandi vatni, H₂O(l).',
      cancels: 'Vatnsgufan myndast í skrefi 1 og þéttist í skrefi 2, svo að hún styttist út.',
    },
    [
      ['H₂(g) + ½O₂(g)', 'H₂O(g)'],
      ['H₂O(g)', 'H₂O(l)'],
    ]
  ),
  example(
    {
      id: 'ammonia',
      product: 'NH₃',
      start: '½N₂(g) + 3/2H₂(g)',
      middle: 'N(g) + 3H(g)',
      end: 'NH₃(g)',
      direct: 'Nitur og vetni hvarfast og verða að ammóníaki, NH₃, eins og í Haber-Bosch-ferlinu.',
      stepwise:
        'Fyrst rofna tengin í N₂ og H₂, svo að eftir verða stök atóm. Síðan mynda atómin tengin í ammóníaki, NH₃. Þessi leið er aðeins hugsuð, en ΔH verður samt það sama.',
      cancels: 'Atómin verða til í skrefi 1 og hvarfast í skrefi 2, svo að þau styttast út.',
    },
    [
      ['½N₂(g) + 3/2H₂(g)', 'N(g) + 3H(g)'],
      ['N(g) + 3H(g)', 'NH₃(g)'],
    ]
  ),
];
