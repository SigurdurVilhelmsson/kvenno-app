/**
 * Tengd jafnvægi — coupled equilibria.
 *
 * The book's three operations (`ch13/m68798`): reverse an equation and K
 * becomes 1/K; multiply it through by n and K becomes Kⁿ; add two equations
 * and the K values multiply.
 *
 * **Nothing here stores a combined K.** A problem names the equations a
 * student is handed and the equation they are asked about; the route between
 * them is *found* by `findCoupledRoute` at module load and the K falls out of
 * the operations. So a problem whose target cannot be reached from its givens
 * throws on import rather than shipping — `1-ar/nafnakerfid` shipped 33
 * compounds its own answer tray could not spell, and an author's assertion
 * that a problem is solvable is not evidence that it is.
 *
 * **No new constant was needed for any of this.** The single-operation
 * problems transform a constant the game already sources, and a transformed K
 * is derived rather than quoted. The two combination problems are the book's
 * own worked example and its check-your-learning, whose givens are cited like
 * everything else in `reactions.ts`.
 */

import {
  applyCoupledSteps,
  findCoupledRoute,
  type CoupledStep,
  type Reaction,
  type Species,
} from '@shared/engine/equilibrium';

import { reactionBy } from './reactions';

const g = (formula: string, coefficient = 1): Species => ({ formula, coefficient, phase: 'g' });

export interface CoupledProblem {
  id: string;
  /** The equations the student is handed, each with its own sourced K. */
  givens: Reaction[];
  /** The equation asked about. The question, not the answer. */
  target: Reaction;
  /** Which of the three rules this one is for. */
  rules: ('snua' | 'margfalda' | 'leggja')[];
  context: string;
  /** Derived: the operations that get there, and the constant that results. */
  route: CoupledStep[];
  result: Reaction;
}

/** A target equation, written out so the question can be asked. */
function target(
  id: string,
  name: string,
  reactants: Species[],
  products: Species[],
  from: Reaction
): Reaction {
  return { id, name, reactants, products, source: from.source };
}

const ORDER: Omit<CoupledProblem, 'route' | 'result'>[] = [
  {
    id: 'snua-ammoniak',
    givens: [reactionBy('ammoniak')],
    target: target(
      'ammoniak-klofnun',
      'Klofnun ammóníaks',
      [g('NH₃', 2)],
      [g('N₂'), g('H₂', 3)],
      reactionBy('ammoniak')
    ),
    rules: ['snua'],
    context:
      'Hvarfefnin og myndefnin skipta um hlutverk. Það sem var uppi í stæðunni er nú niðri, svo nýja K er 1 deilt með því gamla.',
  },
  {
    id: 'snua-no2',
    givens: [reactionBy('no2-n2o4')],
    target: target(
      'n2o4-klofnun',
      'Klofnun díniturtetroxíðs',
      [g('N₂O₄')],
      [g('NO₂', 2)],
      reactionBy('no2-n2o4')
    ),
    rules: ['snua'],
    context: 'Stórt K verður lítið þegar jöfnunni er snúið við. Báðar tölurnar lýsa sama jafnvægi.',
  },
  {
    id: 'margfalda-vetnisjodid',
    givens: [reactionBy('vetnisjodid')],
    target: target(
      'vetnisjodid-tvofalt',
      'Myndun vetnisjoðíðs, tvöfölduð jafna',
      [g('H₂', 2), g('I₂', 2)],
      [g('HI', 4)],
      reactionBy('vetnisjodid')
    ),
    rules: ['margfalda'],
    context:
      'Stuðlarnir tvöfaldast, svo hver liður í stæðunni fer í annað veldi og K líka. Báðar jöfnurnar eru réttar en K er ekki það sama, svo jafnan þarf alltaf að fylgja með K.',
  },
  {
    id: 'ammoniak-jod',
    givens: [reactionBy('ammoniak'), reactionBy('vetnisjodid')],
    target: target(
      'ammoniak-jod-heild',
      'Ammóníak og joð við 400 °C',
      [g('NH₃', 2), g('I₂', 3)],
      [g('N₂'), g('HI', 6)],
      reactionBy('ammoniak')
    ),
    rules: ['snua', 'margfalda', 'leggja'],
    context:
      'Fyrri jöfnunni er snúið við og sú seinni margfölduð með 3. Þá stendur 3H₂ sitt hvorum megin og styttist út þegar jöfnurnar eru lagðar saman.',
  },
  {
    id: 'kobolt',
    givens: [reactionBy('kobolt-koloxid'), reactionBy('kobolt-vetni')],
    target: target(
      'vatnsgas-bakhvarf-550',
      'Vatnsgashvarfið afturábak við 550 °C',
      [g('H₂'), g('CO₂')],
      [g('CO'), g('H₂O')],
      reactionBy('kobolt-koloxid')
    ),
    rules: ['snua', 'leggja'],
    context:
      'Fyrri jöfnunni er snúið við. Þá standa CoO og Co sitt hvorum megin og styttast út. Eftir stendur vatnsgashvarfið afturábak. Við 800 °C er K fyrir það 1,6 en við 550 °C aðeins 0,14, því K breytist með hitastigi.',
  },
];

export const COUPLED_PROBLEMS: CoupledProblem[] = ORDER.map((problem) => {
  const route = findCoupledRoute(problem.givens, problem.target);
  if (route === null) {
    throw new RangeError(
      `${problem.id}: engin leið fannst frá gefnu jöfnunum að markjöfnunni. ` +
        `Annaðhvort er markjafnan röng eða gefnu jöfnurnar duga ekki.`
    );
  }
  return {
    ...problem,
    route,
    result: applyCoupledSteps(route, problem.target.id, problem.target.name),
  };
});

/** The single-equation problems come first: one rule at a time, then both. */
export const SINGLE_STEP_PROBLEMS = COUPLED_PROBLEMS.filter((p) => p.givens.length === 1);
export const COMBINATION_PROBLEMS = COUPLED_PROBLEMS.filter((p) => p.givens.length > 1);
