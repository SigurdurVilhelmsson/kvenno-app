import { REACTIONS } from './reactions';
import type { Reaction } from '../types';
import { printedMolarMass, workYield, type WorkedYield, type YieldGivens } from '../utils/worked';
import { MAX_SENSIBLE_PERCENT, solveMassYield, type MassYield } from '../utils/yield';

/**
 * Stig 3's problems: two masses in, a collected mass, a percentage out.
 *
 * **Only the given quantities are written down here** — the two reactant
 * masses and what came out of the flask. Everything a student is asked for is
 * derived by `solveMassYield`, so no answer can disagree with the data it came
 * from. A problem whose actual yield exceeds its own theoretical yield throws
 * on import rather than shipping.
 *
 * The masses are chosen to land the percentage somewhere a student would
 * recognise as a real recovery — the book's own worked example is 77,3 % — and
 * to make the limiting reactant something they have to compute rather than
 * guess from which number is smaller.
 */

export interface YieldProblem {
  id: string;
  reaction: Reaction;
  gramsR1: number;
  gramsR2: number;
  actualGrams: number;
  /** The product weighed. Every reaction here has one, but say so explicitly. */
  productFormula: string;
  /** Why this one is in the set — shown after the answer. */
  context: string;
  /** Derived, all of it, from unrounded numbers: what an answer is compared with. */
  result: MassYield;
  /** The same calculation as it is printed, each line worked from the ones above it. */
  work: WorkedYield;
}

const by = (id: string): Reaction => {
  const found = REACTIONS.find((r) => r.id === id);
  if (!found) throw new RangeError(`No reaction ${id}`);
  return found;
};

interface Given {
  id: string;
  reactionId: string;
  gramsR1: number;
  gramsR2: number;
  actualGrams: number;
  productFormula?: string;
  context: string;
}

const ORDER: Given[] = [
  {
    id: 'vatn',
    reactionId: '1',
    gramsR1: 4.0, // H₂
    gramsR2: 48.0, // O₂
    actualGrams: 30.0,
    context:
      'Vetnið klárast fyrst þótt mólin af því séu fleiri en af súrefninu. Í hvert skipti sem hvarfið gerist eyðast tvær sameindir af H₂ en aðeins ein af O₂. Þess vegna þarf að deila mólfjöldanum með stuðlinum.',
  },
  {
    id: 'magnesiumoxid',
    reactionId: '2',
    gramsR1: 12.0, // Mg
    gramsR2: 16.0, // O₂
    actualGrams: 18.5,
    context:
      'Heimturnar verða sjaldan 100 % þegar magnesíum er brennt, því hluti oxíðsins rýkur burt sem hvítur reykur áður en það er vigtað.',
  },
  {
    id: 'natriumklorid',
    reactionId: '7',
    // The heavier mass is the limiting one (decision 56 (a)). With 23 g of Na
    // against 71 g of Cl₂ the lighter mass ran out, as in `vatn` and
    // `magnesiumoxid`, so "pick the smaller number" passed step 1 three times
    // in five.
    gramsR1: 46.0, // Na
    gramsR2: 60.0, // Cl₂
    actualGrams: 85.0,
    context:
      'Klórinn klárast fyrst þótt meira sé af honum í grömmum, því 60 g af klórgasi eru færri mól en 46 g af natríum. Grömmin ein segja ekki hvað klárast fyrst.',
  },
  {
    id: 'ammoniak',
    reactionId: '4',
    gramsR1: 28.0, // N₂
    gramsR2: 9.0, // H₂
    actualGrams: 24.0,
    context:
      'Þetta er Haber-Bosch-ferlið, sem er notað til að framleiða ammóníak í áburð. Svo mikið er framleitt að hvert prósent í heimtunum skiptir máli.',
  },
  {
    id: 'thermit',
    reactionId: '19',
    gramsR1: 54.0, // Al
    gramsR2: 200.0, // CuO
    actualGrams: 132.0,
    productFormula: 'Cu',
    context:
      'Hér myndast tvö efni, kopar og áloxíð. Þess vegna þarf að segja hvort þeirra er vigtað: fræðilegar heimtur af kopar eru ekki þær sömu og af áloxíði.',
  },
];

export const YIELD_PROBLEMS: YieldProblem[] = ORDER.map((p) => {
  const reaction = by(p.reactionId);
  const productFormula = p.productFormula ?? reaction.products[0].formula;
  const result = solveMassYield(reaction, p.gramsR1, p.gramsR2, p.actualGrams, productFormula);
  if (result.percent > MAX_SENSIBLE_PERCENT) {
    throw new RangeError(
      `${p.id}: raunheimtur (${p.actualGrams} g) eru meiri en fræðilegar heimtur ` +
        `(${result.theoreticalGrams.toFixed(2)} g), sem er ${result.percent.toFixed(1)} %. ` +
        `Lækkaðu actualGrams.`
    );
  }
  return {
    ...p,
    reaction,
    productFormula,
    result,
    work: workYield({ ...p, reaction, productFormula }),
  };
});

/**
 * The example worked on the page before the problems. It is none of them, and its limiting
 * reactant is the heavier one, which the first guess from the grams gets wrong.
 */
export const EXAMPLE: YieldGivens = {
  reaction: {
    id: 'daemi',
    equation: '2Cu + O₂ → 2CuO',
    reactant1: { formula: 'Cu', coeff: 2, color: '#b45309' },
    reactant2: { formula: 'O₂', coeff: 1, color: '#ef4444' },
    products: [{ formula: 'CuO', coeff: 2, color: '#1f2937' }],
    difficulty: 'hard',
  },
  gramsR1: 12.71,
  gramsR2: 6.4,
  actualGrams: 14.3,
  productFormula: 'CuO',
};

/** The molar masses a student needs, to the figures the calculation uses. */
export function molarMassTable(problem: YieldProblem): { formula: string; mass: number }[] {
  return [
    problem.reaction.reactant1.formula,
    problem.reaction.reactant2.formula,
    problem.productFormula,
  ].map((formula) => ({ formula, mass: printedMolarMass(formula) }));
}
