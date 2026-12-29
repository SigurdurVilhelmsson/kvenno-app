import { formatDecimal } from '@shared/utils';

import { atomWord } from '../data/atomWords';
import type { Compound } from '../data/compounds';
import { ELEMENTS } from '../data/elements';

/**
 * What a first wrong answer is told (`docs/game-ux-standard.md`): the mistake
 * its number makes, where the number is one a known mistake makes, and the
 * method otherwise. None of these sentences gives the answer, and a test holds
 * that for every compound and every problem.
 */

const massOf = (symbol: string): number => {
  const element = ELEMENTS.find((e) => e.symbol === symbol);
  if (!element) throw new Error(`Ekkert frumefni með táknið ${symbol} í elements.ts`);
  return element.atomicMass;
};

const numberOf = (symbol: string): number =>
  ELEMENTS.find((e) => e.symbol === symbol)?.atomicNumber ?? 0;

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';

/** How a formula is read: the full reading is the molar mass, the others are mistakes. */
export interface Reading {
  /** The small numbers after a symbol count. */
  subscripts: boolean;
  /** The number after a bracket multiplies what is inside it. */
  groups: boolean;
  /** The water of a hydrate: all of it, one molecule of it, or none. */
  water: 'all' | 'one' | 'none';
  /** What each atom weighs: its atomic mass, or (a mistake) its atomic number. */
  weigh?: (symbol: string) => number;
}

export const FULL_READING: Reading = { subscripts: true, groups: true, water: 'all' };

/**
 * The mass a formula comes to under one reading of it. It reads the formula as
 * written (`Ca₃(PO₄)₂`, `CuSO₄·5H₂O`), since the mistakes are about how it is
 * written: `compound.elements` holds only the totals.
 */
export function readFormula(formula: string, reading: Reading): number {
  const weigh = reading.weigh ?? massOf;
  const [main, water] = formula.split('·');

  const run = (text: string): number => {
    let total = 0;
    let i = 0;
    const subscript = (): number => {
      let digits = '';
      while (i < text.length && SUBSCRIPTS.includes(text[i])) {
        digits += SUBSCRIPTS.indexOf(text[i]);
        i += 1;
      }
      return digits === '' ? 1 : Number(digits);
    };
    while (i < text.length) {
      const character = text[i];
      if (character === '(') {
        const close = text.indexOf(')', i);
        if (close === -1) throw new Error(`Sviga er ekki lokað í ${formula}`);
        const inside = run(text.slice(i + 1, close));
        i = close + 1;
        const times = subscript();
        total += inside * (reading.groups ? times : 1);
      } else if (/[A-Z]/.test(character)) {
        let symbol = character;
        i += 1;
        if (i < text.length && /[a-z]/.test(text[i])) {
          symbol += text[i];
          i += 1;
        }
        const count = subscript();
        total += weigh(symbol) * (reading.subscripts ? count : 1);
      } else {
        throw new Error(`Óþekkt tákn „${character}“ í ${formula}`);
      }
    }
    return total;
  };

  let total = run(main);
  if (water !== undefined && reading.water !== 'none') {
    const match = water.match(/^(\d*)(.+)$/);
    if (!match) throw new Error(`Kristalvatnið í ${formula} verður ekki lesið`);
    const molecules = match[1] === '' ? 1 : Number(match[1]);
    total += run(match[2]) * (reading.water === 'all' ? molecules : 1);
  }
  return total;
}

/**
 * Given the student's guess, infer the most likely element-count mistake by
 * trying off-by-one perturbations on each element and reporting the closest
 * match. Returns null if no perturbation is clearly closer than the guess.
 */
export function diagnoseMistake(userValue: number, compound: Compound): string | null {
  const correct = compound.molarMass;
  const guessError = Math.abs(userValue - correct);
  let best: { atom: string; direction: 'extra' | 'missing'; residual: number } | null = null;

  for (const el of compound.elements) {
    const mass = massOf(el.symbol);
    const atom = atomWord(el.symbol);
    const candidates = [
      // One atom of this element too many, or one too few.
      { value: correct + mass, direction: 'extra' as const },
      { value: correct - mass, direction: 'missing' as const },
    ];
    for (const c of candidates) {
      const residual = Math.abs(userValue - c.value);
      if (residual < guessError * 0.4 && (best === null || residual < best.residual)) {
        best = { atom, direction: c.direction, residual };
      }
    }
  }

  if (!best) return null;
  if (best.direction === 'extra') {
    return `Þú virðist hafa talið einu ${best.atom}i of mikið.`;
  }
  return `Þú virðist hafa gleymt einu ${best.atom}i.`;
}

/** The method part 1 teaches, for a wrong answer no known mistake makes. */
export const MOLAR_MASS_METHOD =
  'Teldu atóm hvers frumefnis, flettu upp atómmassa þeirra, margfaldaðu og leggðu saman.';

/** The readings of a formula that are mistakes, most telling first, with what each is told. */
const MISREADINGS: { reading: Reading; applies: (formula: string) => boolean; reason: string }[] = [
  {
    reading: { subscripts: true, groups: true, water: 'none' },
    applies: (formula) => formula.includes('·'),
    reason:
      'Þú virðist hafa sleppt kristalvatninu. Punkturinn í formúlunni þýðir að vatnið telst með.',
  },
  {
    reading: { subscripts: true, groups: true, water: 'one' },
    applies: (formula) => formula.includes('·'),
    reason:
      'Þú virðist aðeins hafa talið kristalvatnið einu sinni. Talan fyrir framan H₂O segir hve margar vatnssameindir fylgja.',
  },
  {
    reading: { subscripts: true, groups: false, water: 'all' },
    applies: (formula) => formula.includes('('),
    reason:
      'Þú virðist hafa sleppt tölunni á eftir sviganum. Hún margfaldar allt sem er inni í sviganum.',
  },
  {
    reading: { subscripts: false, groups: false, water: 'one' },
    applies: () => true,
    reason:
      'Þú virðist hafa lagt atómmassana saman án þess að margfalda með fjölda atóma. Litla talan á eftir tákninu segir hve mörg atómin eru.',
  },
  {
    reading: { subscripts: true, groups: true, water: 'all', weigh: numberOf },
    applies: () => true,
    reason:
      'Þú virðist hafa notað sætistölur frumefnanna. Mólmassinn er lagður saman úr atómmössunum.',
  },
];

/**
 * What a wrong molar mass is told on the first try. `tolerance` is the one the
 * answer was graded with: a mistake is named when the answer is that close to
 * the number the mistake makes.
 */
export function molarMassSlip(compound: Compound, value: number, tolerance: number): string {
  const correct = compound.molarMass;
  for (const { reading, applies, reason } of MISREADINGS) {
    if (!applies(compound.formula)) continue;
    const mistaken = readFormula(compound.formula, reading);
    // A reading that comes to the molar mass itself is no mistake on this formula.
    if (Math.abs(mistaken - correct) <= 2 * tolerance) continue;
    if (Math.abs(value - mistaken) <= tolerance) return reason;
  }
  const oneAtom = diagnoseMistake(value, compound);
  if (oneAtom) return oneAtom;
  if (Math.abs(value - correct) <= Math.max(3 * tolerance, 0.02 * correct)) {
    return `Svarið er nálægt en utan vikmarkanna, sem eru ±${formatDecimal(tolerance)} g/mól. Farðu yfir atómmassana sem þú notaðir og samlagninguna.`;
  }
  return MOLAR_MASS_METHOD;
}

/** A number a known mistake makes on one problem, and what an answer that close to it is told. */
export interface Slip {
  value: number;
  reason: string;
}

/** Both conversion levels grade at five per cent, and a mistake is matched as closely. */
export const RELATIVE_TOLERANCE = 0.05;
/** The same, as it stands beside the answer field. */
export const TOLERANCE_TEXT = `±${formatDecimal(RELATIVE_TOLERANCE * 100)} %`;

const near = (value: number, target: number): boolean =>
  target !== 0 && Math.abs(value - target) / Math.abs(target) <= RELATIVE_TOLERANCE;

/**
 * The slips worth keeping for one problem: none that is near the answer (it
 * would be told to an answer only just wrong) and none near an earlier one
 * (the first listed is the likelier mistake).
 */
export function distinctSlips(answer: number, slips: Slip[]): Slip[] {
  const kept: Slip[] = [];
  for (const slip of slips) {
    if (!Number.isFinite(slip.value) || slip.value <= 0) continue;
    if (Math.abs(slip.value / answer - 1) <= 3 * RELATIVE_TOLERANCE) continue;
    if (kept.some((other) => near(slip.value, other.value))) continue;
    kept.push(slip);
  }
  return kept;
}

export const POWER_OF_TEN_SLIP =
  'Tölustafirnir eru réttir en veldið á tíu ekki. Farðu yfir veldisvísinn og hvar komman stendur.';

/**
 * What a wrong conversion is told on the first try: the slip its number makes,
 * a power of ten gone astray, or the method.
 */
export function conversionSlip(
  slips: Slip[],
  answer: number,
  value: number,
  method: string
): string {
  const slip = slips.find((candidate) => near(value, candidate.value));
  if (slip) return slip.reason;
  if (value > 0 && answer > 0) {
    const powers = Math.log10(value / answer);
    const whole = Math.round(powers);
    if (whole !== 0 && Math.abs(powers - whole) <= Math.log10(1 + RELATIVE_TOLERANCE)) {
      return POWER_OF_TEN_SLIP;
    }
  }
  return method;
}
