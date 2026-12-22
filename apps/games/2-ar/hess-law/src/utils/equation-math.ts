/**
 * Multiplies all coefficients in a chemical equation string
 * E.g., "CH₄(g) + 2O₂(g)" with multiplier 2 → "2CH₄(g) + 4O₂(g)"
 */
export function multiplyEquationCoefficients(equation: string, multiplier: number): string {
  if (multiplier === 1) return equation;

  // Split by " + " to get individual terms
  const terms = equation.split(' + ');

  const multipliedTerms = terms.map((term) => {
    term = term.trim();

    // Match coefficient at start: number, fraction (½), or nothing (implicit 1)
    // Regex: optional number or fraction at the start, followed by the formula
    const fractionMatch = term.match(/^(½|⅓|¼|⅔|¾)/);
    const numberMatch = term.match(/^(\d+)/);

    if (fractionMatch) {
      // Handle fraction coefficients
      const fractionMap: Record<string, number> = {
        '½': 0.5,
        '⅓': 1 / 3,
        '¼': 0.25,
        '⅔': 2 / 3,
        '¾': 0.75,
      };
      const fractionValue = fractionMap[fractionMatch[1]] || 0.5;
      const newCoeff = fractionValue * multiplier;
      const formula = term.slice(fractionMatch[1].length);

      // Format the new coefficient nicely
      if (Number.isInteger(newCoeff)) {
        return newCoeff === 1 ? formula : `${newCoeff}${formula}`;
      } else {
        // Convert back to fraction if possible
        const fractionStr =
          newCoeff === 0.5
            ? '½'
            : newCoeff === 1.5
              ? '³⁄₂'
              : newCoeff === 2.5
                ? '⁵⁄₂'
                : `${newCoeff}`;
        return `${fractionStr}${formula}`;
      }
    } else if (numberMatch) {
      // Handle numeric coefficients
      const oldCoeff = parseInt(numberMatch[1], 10);
      const newCoeff = oldCoeff * multiplier;
      const formula = term.slice(numberMatch[1].length);
      return `${newCoeff}${formula}`;
    } else {
      // Implicit coefficient of 1
      return `${multiplier}${term}`;
    }
  });

  return multipliedTerms.join(' + ');
}

const FRACTIONS: Record<string, number> = {
  '½': 0.5,
  '⅓': 1 / 3,
  '¼': 0.25,
  '⅔': 2 / 3,
  '¾': 0.75,
};

/**
 * Read one side of an equation into species and coefficients:
 * `"2C(s) + 3H₂(g) + ½O₂(g)"` → `{ C(s): 2, H₂(g): 3, O₂(g): 0.5 }`.
 * Coefficients may be integers, `3/2`, or a vulgar fraction such as `½`.
 * Subscripts are Unicode, so a leading ASCII digit is always a coefficient.
 */
export function parseSide(side: string): Map<string, number> {
  const species = new Map<string, number>();
  for (const raw of side.split(' + ')) {
    const term = raw.trim();
    const match = term.match(/^(\d+\/\d+|\d+|[½⅓¼⅔¾])?(.+)$/);
    if (!match) throw new Error(`Cannot read the term "${term}"`);
    const [, coeffText, formula] = match;
    let coefficient = 1;
    if (coeffText && coeffText in FRACTIONS) coefficient = FRACTIONS[coeffText];
    else if (coeffText?.includes('/')) {
      const [num, den] = coeffText.split('/').map(Number);
      coefficient = num / den;
    } else if (coeffText) coefficient = Number(coeffText);
    species.set(formula, (species.get(formula) ?? 0) + coefficient);
  }
  return species;
}

interface EquationForNet {
  reactants: string;
  products: string;
  isReversed?: boolean;
  multiplier?: number;
}

/**
 * The net change a set of equations makes, as species → amount, products positive
 * and reactants negative. Each equation is taken as the student has set it: reversed
 * swaps its sides, the multiplier scales it. Species that cancel are dropped.
 */
export function netChange(equations: EquationForNet[]): Map<string, number> {
  const net = new Map<string, number>();
  const add = (side: string, sign: number) => {
    for (const [formula, coefficient] of parseSide(side)) {
      net.set(formula, (net.get(formula) ?? 0) + sign * coefficient);
    }
  };
  for (const eq of equations) {
    const scale = (eq.multiplier ?? 1) * (eq.isReversed ? -1 : 1);
    add(eq.products, scale);
    add(eq.reactants, -scale);
  }
  for (const [formula, amount] of net) {
    if (Math.abs(amount) < 1e-9) net.delete(formula);
  }
  return net;
}

/**
 * Whether the chosen equations, as the student has reversed and scaled them, add up to
 * the target equation — species for species, not merely to its ΔH.
 *
 * Level 2 used to compare only the summed ΔH, and on puzzle 5 that accepts a wrong
 * combination: 3 × (S + O₂ → SO₂) plus 2 × (S + 3/2O₂ → SO₃) reversed also sums to
 * −99,0 kJ, because 4 × 297 = 3 × 396, yet it is S + 2SO₃ → 3SO₂, not the target.
 */
export function reachesTarget(
  equations: EquationForNet[],
  target: { reactants: string; products: string }
): boolean {
  if (equations.length === 0) return false;
  const got = netChange(equations);
  const want = netChange([target]);
  if (got.size !== want.size) return false;
  for (const [formula, amount] of want) {
    if (Math.abs((got.get(formula) ?? 0) - amount) > 1e-9) return false;
  }
  return true;
}

/** One species on one side of an equation, with how many of it stand there. */
export interface Term {
  formula: string;
  amount: number;
}

/**
 * The chosen equations written under one another and added, as a student adds them on
 * paper: what stands on both sides is struck out, and what is left is the equation the
 * cards make together.
 */
export interface SummedEquation {
  /** What is left on the left of the arrow. */
  reactants: Term[];
  /** What is left on the right of the arrow. */
  products: Term[];
  /** What stood on both sides, with the amount struck from each. */
  cancelled: Term[];
}

const EPSILON = 1e-9;

/**
 * Adds the equations as the student has set them: a reversed one has its sides swapped
 * and the multiplier scales it. Species keep the order they first appear in, so the sum
 * reads in the order of the cards.
 *
 * Given the target as `like`, each side lists the species the target has there first, in
 * the target's order, so a sum that is the target reads exactly as the target does and a
 * sum that is not lines up with it as far as it can.
 */
export function sumEquations(
  equations: EquationForNet[],
  like?: { reactants: string; products: string }
): SummedEquation {
  const left = new Map<string, number>();
  const right = new Map<string, number>();
  const order: string[] = [];
  const add = (into: Map<string, number>, side: string, scale: number) => {
    for (const [formula, coefficient] of parseSide(side)) {
      if (!left.has(formula) && !right.has(formula)) order.push(formula);
      into.set(formula, (into.get(formula) ?? 0) + scale * coefficient);
    }
  };
  for (const eq of equations) {
    const scale = eq.multiplier ?? 1;
    add(left, eq.isReversed ? eq.products : eq.reactants, scale);
    add(right, eq.isReversed ? eq.reactants : eq.products, scale);
  }
  const sum: SummedEquation = { reactants: [], products: [], cancelled: [] };
  for (const formula of order) {
    const onLeft = left.get(formula) ?? 0;
    const onRight = right.get(formula) ?? 0;
    const struck = Math.min(onLeft, onRight);
    if (struck > EPSILON) sum.cancelled.push({ formula, amount: struck });
    if (onLeft - struck > EPSILON) sum.reactants.push({ formula, amount: onLeft - struck });
    if (onRight - struck > EPSILON) sum.products.push({ formula, amount: onRight - struck });
  }
  if (like) {
    sum.reactants = inOrderOf(sum.reactants, like.reactants);
    sum.products = inOrderOf(sum.products, like.products);
  }
  return sum;
}

/** `terms` with the species `side` names first, in its order; the rest keep their own. */
function inOrderOf(terms: Term[], side: string): Term[] {
  const wanted = [...parseSide(side).keys()];
  const place = (term: Term) => {
    const at = wanted.indexOf(term.formula);
    return at === -1 ? wanted.length : at;
  };
  // Array.prototype.sort is stable, so species the target lacks stay in card order.
  return [...terms].sort((a, b) => place(a) - place(b));
}

/**
 * A coefficient as the puzzles write theirs: nothing for 1, `½`, `3/2`, a whole number.
 * `standalone` is for a coefficient named in a sentence, where 1 is written out.
 */
export function formatCoefficient(amount: number, standalone = false): string {
  if (Math.abs(amount - 1) < EPSILON) return standalone ? '1' : '';
  if (Math.abs(amount - Math.round(amount)) < EPSILON) return String(Math.round(amount));
  if (Math.abs(amount - 0.5) < EPSILON) return '½';
  const halves = amount * 2;
  if (Math.abs(halves - Math.round(halves)) < EPSILON) return `${Math.round(halves)}/2`;
  // No puzzle reaches this: the cards hold halves and whole numbers, scaled by 1, 2 or 3.
  throw new RangeError(`No way to write the coefficient ${amount}`);
}

/** `[{C(s), 1}, {O₂(g), 0.5}]` → `"C(s) + ½O₂(g)"`, the way `parseSide` reads it back. */
export function formatTerms(terms: Term[]): string {
  return terms.map((term) => `${formatCoefficient(term.amount)}${term.formula}`).join(' + ');
}

/** The first way a summed equation differs from the target, or `null` where it is the target. */
export type SumMismatch =
  | { kind: 'wrong-side'; formula: string; standsOn: 'left' | 'right' }
  | { kind: 'extra'; formula: string }
  | { kind: 'missing'; formula: string }
  | { kind: 'coefficient'; formula: string; got: number; want: number };

/**
 * What to look at first in a sum that is not the target, in the order a student would
 * mend it: a species on the wrong side (reverse a card), one the target does not have
 * (it has to cancel), one the target has and the sum lacks, then a coefficient.
 *
 * It is `null` exactly where `reachesTarget` is true, which `equation-math.test.ts` holds
 * for every way the cards of every puzzle can be set.
 */
export function firstMismatch(
  sum: SummedEquation,
  target: { reactants: string; products: string }
): SumMismatch | null {
  const wantLeft = parseSide(target.reactants);
  const wantRight = parseSide(target.products);
  const gotLeft = new Map(sum.reactants.map((t) => [t.formula, t.amount]));
  const gotRight = new Map(sum.products.map((t) => [t.formula, t.amount]));

  for (const { formula } of sum.reactants) {
    if (wantRight.has(formula) && !wantLeft.has(formula)) {
      return { kind: 'wrong-side', formula, standsOn: 'left' };
    }
  }
  for (const { formula } of sum.products) {
    if (wantLeft.has(formula) && !wantRight.has(formula)) {
      return { kind: 'wrong-side', formula, standsOn: 'right' };
    }
  }
  for (const { formula } of [...sum.reactants, ...sum.products]) {
    if (!wantLeft.has(formula) && !wantRight.has(formula)) return { kind: 'extra', formula };
  }
  for (const [want, got] of [
    [wantLeft, gotLeft],
    [wantRight, gotRight],
  ] as const) {
    for (const formula of want.keys()) {
      if (!got.has(formula)) return { kind: 'missing', formula };
    }
  }
  for (const [want, got] of [
    [wantLeft, gotLeft],
    [wantRight, gotRight],
  ] as const) {
    for (const [formula, amount] of want) {
      const has = got.get(formula) ?? 0;
      if (Math.abs(has - amount) > EPSILON) {
        return { kind: 'coefficient', formula, got: has, want: amount };
      }
    }
  }
  // A species the target has on one side and the sum has on both cannot happen: a sum
  // never keeps one species on both sides.
  return null;
}
