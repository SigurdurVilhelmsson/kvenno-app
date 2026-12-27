/**
 * The maths of chemical equilibrium. No React, no Icelandic.
 *
 * **Shared, because two Y3 games need the same arithmetic and must not
 * disagree about it.** `3-ar/jafnvaegisfasti` wrote it to teach Kc, Kp and ICE;
 * `3-ar/equilibrium-shifter` needs it to put real numbers behind Le Chatelier.
 * The two sit next to each other in the chain and describe the same systems, so
 * a second copy is how one node comes to compute a different answer from its
 * neighbour about the same flask.
 *
 * **Nothing is stored that can be computed.** A reaction is a list of species
 * with coefficients and phases, plus a constant read from a cited place in the
 * school's own textbook. The K expression, the Kp expression, delta-n, the
 * reaction quotient, the extent of reaction and every ICE row are derived from
 * that. The precedent is `1-ar/reynsluformulur` and `3-ar/leysnijafnvaegi`:
 * where the data is an arithmetic result rather than a fact, deriving it makes
 * a whole class of defect unwritable instead of merely absent.
 *
 * The one judgement call worth naming is the solver. The obvious approach is to
 * special-case the algebra — linear here, quadratic there — and that is what
 * every textbook does. It is also what limits a textbook to reactions whose
 * algebra is tractable by hand. Instead this solves for the **extent of
 * reaction** by bisection, which works for any stoichiometry at all, because
 * Q rises monotonically with extent. See `solveExtent`.
 */

/** Phase as written in the equation. Only g and aq appear in K. */
export type PhaseTag = 'g' | 'aq' | 'l' | 's';

export interface Species {
  formula: string;
  coefficient: number;
  phase: PhaseTag;
}

/** Where a number came from. Every constant in this game carries one. */
export interface Source {
  /** Module id in the school's textbook, e.g. 'ch13/m68798'. */
  module: string;
  /** What in that module — a worked example, a check-your-learning item. */
  where: string;
}

export interface EquilibriumConstant {
  value: number;
  /**
   * The temperature the constant belongs to — **optional, and deliberately so.**
   *
   * Unlike Ka and Ksp, which are quoted at one standard temperature, a general
   * equilibrium constant is only meaningful beside the temperature it was
   * measured at. The school's book states one for most of the values it gives
   * and not for all of them: the PCl₅ decomposition is introduced as holding
   * "under certain conditions", and the HCN example simply gives Kc.
   *
   * Where the book states none, none is recorded. Filling in a plausible 25 °C
   * would put an unsourced number on the screen, and it would do so invisibly.
   * The consequence is enforced rather than documented: `canConvertToKp`
   * returns false for such a constant, so those reactions never reach the
   * Kc-to-Kp exercise at all.
   */
  temperatureC?: number;
  /** Whether the quoted number is Kc or Kp. */
  basis: 'Kc' | 'Kp';
  source: Source;
}

export interface Reaction {
  id: string;
  /** Icelandic name of the system. */
  name: string;
  reactants: Species[];
  products: Species[];
  /** Absent where the reaction is used only to practise writing an expression. */
  constant?: EquilibriumConstant;
  /**
   * Keep this reaction out of the Kc-to-Kp exercise even though it qualifies.
   *
   * **Not a chemistry claim — a set-composition one.** `KP_PROBLEMS` is a
   * blanket filter over every reaction that *can* be converted, so a reaction
   * added for some other purpose silently joins that exercise and changes its
   * balance. The cobalt pair, added for the coupled-equilibria problems, did
   * exactly that: both have Δn = 0, and they took the exercise from three
   * Δn = 0 cases in eight to five in ten. The same shape as `nafnakerfid`'s
   * `excludeFromNameBuilder`, and for the same reason.
   */
  excludeFromKpExercise?: boolean;
  source: Source;
}

/**
 * The gas constant as the school's book writes it, in L·atm/(mol·K).
 *
 * The book's own worked answer for Kp depends on this digit count: it computes
 * (0,28)[(0,0821)(1173)]^-2 and prints 3,0 x 10^-5. Using the fuller 0,082057
 * gives 3,02 x 10^-5, which still rounds the same way here but need not in the
 * next problem. Matching the book is what keeps a student's hand calculation
 * and the screen in agreement.
 */
export const R_GAS = 0.0821;

export const CELSIUS_OFFSET = 273.15;

/**
 * The threshold for "the change is small enough to ignore".
 *
 * Five per cent, which is the book's rule and is already what `3-ar/syrufastinn`
 * and `3-ar/leysnijafnvaegi` apply. Three nodes in one chain using three
 * thresholds would teach that the number is arbitrary; it is a convention, and
 * a convention only works if it is the same everywhere.
 */
export const APPROXIMATION_THRESHOLD = 0.05;

/**
 * Only gases and dissolved species appear in an equilibrium constant.
 *
 * A pure solid or a pure liquid has an activity of 1 — its "concentration" is
 * a property of the substance, not of the mixture, and does not change as the
 * reaction runs. This one predicate is the whole of heterogeneous equilibrium.
 */
export function appearsInK(species: Species): boolean {
  return species.phase === 'g' || species.phase === 'aq';
}

export function activeReactants(reaction: Reaction): Species[] {
  return reaction.reactants.filter(appearsInK);
}

export function activeProducts(reaction: Reaction): Species[] {
  return reaction.products.filter(appearsInK);
}

export function allSpecies(reaction: Reaction): Species[] {
  return [...reaction.reactants, ...reaction.products];
}

/** True when every species is in the same phase. */
export function isHomogeneous(reaction: Reaction): boolean {
  const phases = new Set(allSpecies(reaction).map((s) => s.phase));
  return phases.size === 1;
}

/** Species that are left out of K, i.e. every pure solid and pure liquid. */
export function omittedFromK(reaction: Reaction): Species[] {
  return allSpecies(reaction).filter((s) => !appearsInK(s));
}

/**
 * Change in moles of **gas**, products minus reactants.
 *
 * Gas only, because this is the exponent in Kp = Kc(RT)^dn and the derivation
 * runs through the ideal gas law. A dissolved species counts in K but not here.
 */
export function deltaNGas(reaction: Reaction): number {
  const sum = (list: Species[]) =>
    list.filter((s) => s.phase === 'g').reduce((t, s) => t + s.coefficient, 0);
  return sum(reaction.products) - sum(reaction.reactants);
}

function superscript(n: number): string {
  if (n === 1) return '';
  const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  return String(n)
    .split('')
    .map((d) => digits[Number(d)])
    .join('');
}

function bracketTerm(s: Species): string {
  return `[${s.formula}]${superscript(s.coefficient)}`;
}

function pressureTerm(s: Species): string {
  const base = `P(${s.formula})`;
  return s.coefficient === 1 ? base : `${base}${superscript(s.coefficient)}`;
}

function joinTerms(terms: string[]): string {
  if (terms.length === 0) return '1';
  return terms.join('·');
}

/**
 * What stands below the line, with the line. A product needs its brackets: `a / b·c` reads as
 * `(a / b)·c`. Where every reactant is left out nothing is written: `Kc = [NH₃]·[HCl]`, as the
 * book has it, and not `[NH₃]·[HCl] / 1`.
 */
function below(terms: string[]): string {
  if (terms.length === 0) return '';
  return terms.length > 1 ? ` / (${joinTerms(terms)})` : ` / ${terms[0]}`;
}

/** `Kc = [NH₃]² / ([N₂]·[H₂]³)`, with solids and pure liquids left out. */
export function kcExpression(reaction: Reaction): string {
  const top = joinTerms(activeProducts(reaction).map(bracketTerm));
  return `Kc = ${top}${below(activeReactants(reaction).map(bracketTerm))}`;
}

/**
 * The Kp expression, or `null` where one cannot be written.
 *
 * A dissolved species has a concentration and no partial pressure, so a
 * reaction with an aqueous term in K has a Kc and no Kp. The book makes the
 * same point by writing Kp for only two of its four heterogeneous examples.
 */
export function kpExpression(reaction: Reaction): string | null {
  const active = [...activeReactants(reaction), ...activeProducts(reaction)];
  if (active.length === 0 || active.some((s) => s.phase !== 'g')) return null;
  const top = joinTerms(activeProducts(reaction).map(pressureTerm));
  return `Kp = ${top}${below(activeReactants(reaction).map(pressureTerm))}`;
}

/** `N₂(g) + 3H₂(g) ⇌ 2NH₃(g)` */
export function equationOf(reaction: Reaction): string {
  const side = (list: Species[]) =>
    list
      .map((s) => `${s.coefficient === 1 ? '' : s.coefficient}${s.formula}(${s.phase})`)
      .join(' + ');
  return `${side(reaction.reactants)} ⇌ ${side(reaction.products)}`;
}

/**
 * Whether Kc can be turned into Kp for this reaction.
 *
 * Two conditions, and both are chemistry rather than bookkeeping. The constant
 * must carry a temperature, because `(RT)^Δn` needs one. And a Kp expression
 * must exist at all, which rules out anything with a dissolved species in K.
 */
export function canConvertToKp(reaction: Reaction): boolean {
  return (
    reaction.excludeFromKpExercise !== true &&
    reaction.constant?.temperatureC !== undefined &&
    reaction.constant.basis === 'Kc' &&
    kpExpression(reaction) !== null
  );
}

export function kcToKp(kc: number, deltaN: number, temperatureC: number): number {
  const t = temperatureC + CELSIUS_OFFSET;
  if (t <= 0)
    throw new RangeError(`Temperature must be above absolute zero, got ${temperatureC} °C`);
  return kc * Math.pow(R_GAS * t, deltaN);
}

export function kpToKc(kp: number, deltaN: number, temperatureC: number): number {
  return kcToKp(kp, -deltaN, temperatureC);
}

export type Amounts = Record<string, number>;

/**
 * The reaction quotient for a given mixture.
 *
 * Zero is handled explicitly rather than left to floating point. With no
 * product present Q is 0; with a reactant used up Q is infinite. Both are the
 * physically right answer and both are the states a student meets first, since
 * "nothing has reacted yet" is where every problem starts.
 */
export function reactionQuotient(reaction: Reaction, amounts: Amounts): number {
  const value = (s: Species): number => {
    const a = amounts[s.formula];
    if (a === undefined) throw new RangeError(`No amount given for ${s.formula}`);
    if (a < 0) throw new RangeError(`Negative amount for ${s.formula}: ${a}`);
    return a;
  };
  const top = activeProducts(reaction).reduce((t, s) => t * Math.pow(value(s), s.coefficient), 1);
  const bottom = activeReactants(reaction).reduce(
    (t, s) => t * Math.pow(value(s), s.coefficient),
    1
  );
  if (bottom === 0) return top === 0 ? Number.NaN : Number.POSITIVE_INFINITY;
  return top / bottom;
}

export type Direction = 'afram' | 'afturabak' | 'jafnvaegi';

/**
 * Which way the reaction runs, from Q against K.
 *
 * `tolerance` is relative, because Q and K in this topic range over twenty
 * orders of magnitude and an absolute one would call everything below 10⁻⁶
 * an equilibrium.
 */
export function directionFromQ(q: number, k: number, tolerance = 1e-9): Direction {
  if (!Number.isFinite(q)) return 'afturabak';
  if (Math.abs(q - k) <= tolerance * Math.max(Math.abs(k), Number.MIN_VALUE)) return 'jafnvaegi';
  return q < k ? 'afram' : 'afturabak';
}

/** Concentrations after the reaction has run forward by `extent`. */
export function amountsAtExtent(reaction: Reaction, initial: Amounts, extent: number): Amounts {
  const out: Amounts = {};
  for (const s of reaction.reactants) out[s.formula] = initial[s.formula] - s.coefficient * extent;
  for (const s of reaction.products) out[s.formula] = initial[s.formula] + s.coefficient * extent;
  return out;
}

/**
 * How far the reaction can run before something runs out, in both directions.
 *
 * Only species that appear in K bound the range. A solid is consumed too, but
 * how much of it there is is a separate question from where the equilibrium
 * sits, and the book's problems never give an amount for one.
 */
export function extentRange(reaction: Reaction, initial: Amounts): { min: number; max: number } {
  const limit = (list: Species[]) =>
    list
      .filter(appearsInK)
      .reduce((m, s) => Math.min(m, initial[s.formula] / s.coefficient), Number.POSITIVE_INFINITY);
  const max = limit(reaction.reactants);
  const min = -limit(reaction.products);
  return { min, max };
}

/**
 * Solve for the extent of reaction that makes Q equal K.
 *
 * **Why bisection rather than algebra.** Q as a function of extent is strictly
 * increasing wherever it is defined: running forward consumes the denominator
 * and builds the numerator, and both push Q up. It goes to 0 at the extent
 * where the last product disappears and to infinity at the extent where the
 * first reactant does. So for any positive K there is exactly one root, and
 * bisection finds it for any stoichiometry — including the ones a hand
 * calculation cannot reach, such as N₂ + 3H₂ ⇌ 2NH₃, whose ICE algebra is a
 * quartic.
 *
 * The midpoint is always strictly inside the bracket, so no concentration is
 * ever evaluated at zero and the endpoints are never touched.
 *
 * **What is refused, and the rule has been wrong twice in the narrowing
 * direction, so read this before tightening it again.**
 *
 * It started as "homogeneous only", which suited `3-ar/jafnvaegisfasti` and was
 * too strict once `3-ar/equilibrium-shifter` needed a weak base in water:
 * `NH₃(aq) + H₂O(l) ⇌ NH₄⁺(aq) + OH⁻(aq)` is not homogeneous, but the water is
 * a solvent whose amount K's own derivation already divides out.
 *
 * It then became "K must have a species on each side", which was still too
 * strict. `NH₄Cl(s) ⇌ NH₃(g) + HCl(g)` has nothing in K on the left, and the
 * textbook poses it anyway — correctly, because the equilibrium composition is
 * perfectly well determined: each gas comes out at √Kp. What is undetermined is
 * how much *solid* was consumed, and that was never in the table. The real
 * obstacle was mechanical rather than chemical: with no reactant in K, nothing
 * bounds the extent from above, and bisection needs a finite bracket. That is
 * handled by walking the bracket outwards instead of refusing.
 *
 * So the bar now is only that K has a species on **some** side. With none on
 * either, Q is 1 at every extent and no amount of reacting reaches K.
 *
 * **The thing a solid really does teach is still here**, just not as a refusal:
 * `amountsAtExtent` tracks it and K ignores it, so the answer does not move
 * however much of it there is. A test asserts exactly that.
 */
export function solveExtent(reaction: Reaction, initial: Amounts, k: number): number {
  if (k <= 0 || !Number.isFinite(k))
    throw new RangeError(`K must be finite and positive, got ${k}`);
  if (activeReactants(reaction).length === 0 && activeProducts(reaction).length === 0) {
    throw new RangeError(
      `${reaction.id} has nothing in K on either side, so Q is 1 at every extent and no ` +
        `amount of reacting can bring it to K.`
    );
  }
  const { min, max } = extentRange(reaction, initial);
  if (!(max > min)) {
    throw new RangeError(
      `${reaction.id} has no room to react from the given mixture: extent range is empty.`
    );
  }
  let lo = min;
  let hi = max;

  // One side of the bracket is infinite when that side of K is empty — a solid
  // decomposing into gases, say, where nothing limits how far the reaction can
  // run except the solid, whose amount is not in K and is not tracked. Walk
  // outwards until Q passes K, which it must: Q rises without bound as the
  // products build up.
  if (!Number.isFinite(hi)) {
    hi = Math.max(1, Math.abs(lo));
    for (
      let i = 0;
      i < 400 && reactionQuotient(reaction, amountsAtExtent(reaction, initial, hi)) < k;
      i += 1
    ) {
      hi *= 2;
    }
  }
  if (!Number.isFinite(lo)) {
    lo = -Math.max(1, Math.abs(hi));
    for (
      let i = 0;
      i < 400 && reactionQuotient(reaction, amountsAtExtent(reaction, initial, lo)) > k;
      i += 1
    ) {
      lo *= 2;
    }
  }

  // 100 halvings take a double-precision bracket below its own resolution.
  for (let i = 0; i < 100; i += 1) {
    const mid = (lo + hi) / 2;
    if (mid <= lo || mid >= hi) break;
    if (reactionQuotient(reaction, amountsAtExtent(reaction, initial, mid)) < k) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * The textbook shortcut: assume the reactant concentrations do not move.
 *
 * Only defined where every product starts at zero, which is the case the
 * shortcut is taught for. Elsewhere it returns `null` and the caller uses the
 * exact root — better than returning a number whose assumption nobody stated.
 */
export function approximateExtent(reaction: Reaction, initial: Amounts, k: number): number | null {
  const products = activeProducts(reaction);
  const reactants = activeReactants(reaction);
  if (products.length === 0 || reactants.length === 0) return null;
  if (products.some((s) => initial[s.formula] !== 0)) return null;

  const denominator = reactants.reduce(
    (t, s) => t * Math.pow(initial[s.formula], s.coefficient),
    1
  );
  const coefficientProduct = products.reduce(
    (t, s) => t * Math.pow(s.coefficient, s.coefficient),
    1
  );
  const totalProductOrder = products.reduce((t, s) => t + s.coefficient, 0);
  return Math.pow((k * denominator) / coefficientProduct, 1 / totalProductOrder);
}

/**
 * The largest fractional change the extent imposes on any species it consumes.
 *
 * This is the quantity the five per cent rule tests. It is taken over every
 * consumed species rather than the smallest one alone, because it is the one
 * that runs down fastest in proportion — not the one present in the smallest
 * amount — that breaks the assumption.
 *
 * **Which side is consumed depends on the direction.** A negative extent runs
 * the reaction backwards and uses up the products, so those are measured. Until
 * 2026-11-14 this always measured the reactants, which a backward run *forms*:
 * the water-gas problem that starts with Q > K reported a change of 1846 % of a
 * starting amount that was the thing growing.
 */
export function largestRelativeChange(
  reaction: Reaction,
  initial: Amounts,
  extent: number
): number {
  const consumed = extent < 0 ? activeProducts(reaction) : activeReactants(reaction);
  return consumed.reduce((worst, s) => {
    const start = initial[s.formula];
    if (start === 0) return Number.POSITIVE_INFINITY;
    return Math.max(worst, Math.abs(s.coefficient * extent) / start);
  }, 0);
}

export function approximationIsSafe(reaction: Reaction, initial: Amounts, extent: number): boolean {
  return largestRelativeChange(reaction, initial, extent) < APPROXIMATION_THRESHOLD;
}

export interface IceRow {
  formula: string;
  side: 'hvarfefni' | 'myndefni';
  coefficient: number;
  initial: number;
  change: number;
  equilibrium: number;
}

export interface IceResult {
  rows: IceRow[];
  /** Exact root of Q(x) = K. */
  extent: number;
  /** The shortcut's answer, where the shortcut applies at all. */
  approximateExtent: number | null;
  /** Whether the five per cent rule licenses the shortcut here. */
  approximationSafe: boolean;
  /** Worst fractional change imposed on a reactant, as a fraction not a percent. */
  relativeChange: number;
  /** Q of the starting mixture, so the table can say which way it will run. */
  initialQuotient: number;
  direction: Direction;
}

/** The whole ICE table, derived. Nothing here is written down anywhere. */
export function iceTable(reaction: Reaction, initial: Amounts, k: number): IceResult {
  const extent = solveExtent(reaction, initial, k);
  const final = amountsAtExtent(reaction, initial, extent);
  // Species outside K get no row. That is the textbook convention for a
  // heterogeneous equilibrium and it is not cosmetic: the extent is fixed by
  // K, which ignores the solid, so the "amount of solid" a row would print is
  // arbitrary — and can come out negative, as the ammonium chloride problem
  // does when the flask is charged with less solid than the extent consumes.
  // A row that can go negative without anything being wrong is a row that
  // should not be shown.
  const rows: IceRow[] = [
    ...reaction.reactants.filter(appearsInK).map((s) => ({
      formula: s.formula,
      side: 'hvarfefni' as const,
      coefficient: s.coefficient,
      initial: initial[s.formula],
      change: -s.coefficient * extent,
      equilibrium: final[s.formula],
    })),
    ...reaction.products.filter(appearsInK).map((s) => ({
      formula: s.formula,
      side: 'myndefni' as const,
      coefficient: s.coefficient,
      initial: initial[s.formula],
      change: s.coefficient * extent,
      equilibrium: final[s.formula],
    })),
  ];
  const approx = approximateExtent(reaction, initial, k);
  return {
    rows,
    extent,
    approximateExtent: approx,
    approximationSafe: approximationIsSafe(reaction, initial, approx ?? extent),
    relativeChange: largestRelativeChange(reaction, initial, extent),
    initialQuotient: reactionQuotient(reaction, initial),
    direction: directionFromQ(reactionQuotient(reaction, initial), k),
  };
}

/**
 * Total pressure of a gas mixture — Dalton's law, summed over gases only.
 *
 * Dissolved species are deliberately excluded: they have a concentration and
 * no partial pressure, so including them would add a number with no physical
 * meaning to a reading a manometer would give.
 */
export function totalPressure(reaction: Reaction, pressures: Amounts): number {
  return reaction.reactants
    .concat(reaction.products)
    .filter((s) => s.phase === 'g')
    .reduce((total, s) => {
      const p = pressures[s.formula];
      if (p === undefined) throw new RangeError(`No pressure given for ${s.formula}`);
      if (p < 0) throw new RangeError(`Negative pressure for ${s.formula}: ${p}`);
      return total + p;
    }, 0);
}

/**
 * How far the reaction has run, read off the total pressure.
 *
 * **This is why a chemist works in pressures rather than concentrations.**
 * Running the reaction changes the number of gas molecules by Δn per unit of
 * extent, so the total pressure moves linearly with it:
 *
 *     P_total(x) = P_total(0) + Δn · x
 *
 * A manometer therefore measures the extent directly — no sampling, no
 * titrating, no separating the mixture. It is the standard way these
 * equilibria are actually followed in a lab, and it is the one quantity in the
 * topic a student could read off an instrument themselves.
 *
 * **Refused when Δn is zero, and that refusal is the lesson.** For
 * `H₂ + I₂ ⇌ 2HI` the total pressure never moves however far the reaction
 * runs, so the measurement carries no information about the extent at all. A
 * student who expects a pressure change there has mistaken "the reaction is
 * happening" for "the number of molecules is changing".
 */
export function extentFromTotalPressure(
  reaction: Reaction,
  initial: Amounts,
  observedTotal: number
): number {
  const deltaN = deltaNGas(reaction);
  if (deltaN === 0) {
    throw new RangeError(
      `${reaction.id} has Δn = 0, so the total pressure is the same at every extent and ` +
        `cannot be used to measure one.`
    );
  }
  if (observedTotal <= 0) {
    throw new RangeError(`Total pressure must be positive, got ${observedTotal}`);
  }
  return (observedTotal - totalPressure(reaction, initial)) / deltaN;
}

/* ------------------------------------------------------------------ *
 * Coupled equilibria — tengd jafnvægi
 *
 * Two or more equilibria sharing a species can be combined into one, and
 * the book gives three operations for doing it (`ch13/m68798`):
 *
 *   1. Reverse an equation      → K becomes 1/K
 *   2. Multiply it through by n → K becomes Kⁿ
 *   3. Add two equations        → K becomes the product of the two
 *
 * **All three fall out of the same fact and none of them is a new rule to
 * memorise:** K is a ratio of product terms over reactant terms, so swapping
 * the sides inverts the ratio, multiplying the coefficients raises every term
 * to that power, and adding two equations multiplies their ratios and cancels
 * whatever appears on both sides. That is why the functions below derive the
 * constant rather than take one — a combined K that could be written down
 * separately from the equation it belongs to is exactly the kind of datum
 * `1-ar/reynsluformulur` and `3-ar/leysnijafnvaegi` stopped storing.
 * ------------------------------------------------------------------ */

/**
 * Coefficients are compared and cancelled as floats, because rule 2 admits a
 * fractional factor. Anything at or below this counts as nothing left.
 */
const COEFFICIENT_EPSILON = 1e-9;

/** Same formula in the same phase — the identity used when cancelling. */
function sameSpecies(a: Species, b: Species): boolean {
  return a.formula === b.formula && a.phase === b.phase;
}

/** Coefficients added for repeats of one species on one side. */
function mergeSide(side: Species[]): Species[] {
  const merged: Species[] = [];
  for (const s of side) {
    const seen = merged.find((m) => sameSpecies(m, s));
    if (seen) seen.coefficient += s.coefficient;
    else merged.push({ ...s });
  }
  return merged;
}

/**
 * The constant of a derived reaction, or `undefined` where one given had none.
 *
 * **Undefined propagates deliberately.** A combined K is only as sourced as
 * the least sourced of its parts, so a reaction built from a given that the
 * book puts no number on carries no number either. Inventing one here would
 * launder an unsourced value into a reaction that looks derived.
 */
function derivedConstant(
  parts: EquilibriumConstant[],
  value: number,
  source: Source
): EquilibriumConstant | undefined {
  const basis = parts[0]?.basis;
  if (basis === undefined || parts.some((p) => p.basis !== basis)) return undefined;
  const temperatures = parts.map((p) => p.temperatureC);
  // Two constants measured at different temperatures do not combine: K is a
  // function of temperature, so their product describes no single system.
  if (temperatures.some((t) => t !== temperatures[0])) return undefined;
  return { value, basis, temperatureC: temperatures[0], source };
}

/** Rule 1 — swap the sides. K becomes its reciprocal. */
export function reverseReaction(reaction: Reaction, id = `${reaction.id}-bakhvarf`): Reaction {
  const constant = reaction.constant;
  return {
    ...reaction,
    id,
    reactants: reaction.products.map((s) => ({ ...s })),
    products: reaction.reactants.map((s) => ({ ...s })),
    constant: constant && derivedConstant([constant], 1 / constant.value, constant.source),
  };
}

/**
 * Rule 2 — multiply every coefficient by `factor`. K is raised to that power.
 *
 * The factor may be fractional (halving an equation is as legitimate as
 * doubling it), but it may not be zero or negative: zero deletes the equation
 * and a negative one is rule 1 wearing a disguise, which would give two
 * spellings for one operation and let a route "scale by −1" past a test
 * checking that it never reversed anything.
 */
export function scaleReaction(reaction: Reaction, factor: number, id?: string): Reaction {
  if (!(factor > 0) || !Number.isFinite(factor)) {
    throw new RangeError(`Scale factor must be finite and positive, got ${factor}`);
  }
  const scale = (s: Species) => ({ ...s, coefficient: s.coefficient * factor });
  const constant = reaction.constant;
  return {
    ...reaction,
    id: id ?? `${reaction.id}-x${factor}`,
    reactants: reaction.reactants.map(scale),
    products: reaction.products.map(scale),
    constant: constant && derivedConstant([constant], constant.value ** factor, constant.source),
  };
}

/**
 * Rule 3 — add two equations, cancelling whatever appears on both sides.
 *
 * Cancellation is by the smaller coefficient, so `3H₂` on the left against
 * `3H₂` on the right leaves nothing while `3H₂` against `H₂` leaves `2H₂` on
 * the left. A species is only cancelled against itself **in the same phase**:
 * the book's cobalt example works precisely because CoO(s) and Co(s) appear on
 * opposite sides of the two given equations and drop out, and a phase-blind
 * match would also cancel a gas against its own liquid.
 */
export function addReactions(a: Reaction, b: Reaction, id?: string, name?: string): Reaction {
  const left = mergeSide([...a.reactants, ...b.reactants]);
  const right = mergeSide([...a.products, ...b.products]);

  for (const l of left) {
    const r = right.find((s) => sameSpecies(s, l));
    if (!r) continue;
    const shared = Math.min(l.coefficient, r.coefficient);
    l.coefficient -= shared;
    r.coefficient -= shared;
  }
  const kept = (side: Species[]) => side.filter((s) => s.coefficient > COEFFICIENT_EPSILON);

  const constants = [a.constant, b.constant].filter((c): c is EquilibriumConstant => Boolean(c));
  return {
    id: id ?? `${a.id}+${b.id}`,
    name: name ?? `${a.name} + ${b.name}`,
    reactants: kept(left),
    products: kept(right),
    constant:
      constants.length === 2
        ? // The first part's citation. Both halves of a coupled problem come
          // from one worked example in practice, and the problem carries the
          // citation in its own right — but a caller adding two reactions from
          // different places should read the derived source as "the first of
          // them", not as a source for the product.
          derivedConstant(constants, a.constant!.value * b.constant!.value, a.constant!.source)
        : undefined,
    source: a.source,
  };
}

/** One given equation, and what to do with it on the way to the target. */
export interface CoupledStep {
  reaction: Reaction;
  reversed: boolean;
  factor: number;
}

/** Apply the steps in order and add the results together. */
export function applyCoupledSteps(steps: CoupledStep[], id: string, name: string): Reaction {
  if (steps.length === 0) throw new RangeError('A coupled route needs at least one step');
  const prepared = steps.map((step) => {
    const directed = step.reversed ? reverseReaction(step.reaction) : step.reaction;
    return step.factor === 1 ? directed : scaleReaction(directed, step.factor);
  });
  return prepared.reduce((acc, next, i) => (i === 0 ? next : addReactions(acc, next, id, name)));
}

/** Both sides match, species for species, allowing for order. */
export function sameEquation(a: Reaction, b: Reaction): boolean {
  const sideMatches = (x: Species[], y: Species[]) =>
    x.length === y.length &&
    x.every((s) => {
      const found = y.find((t) => sameSpecies(s, t));
      return (
        found !== undefined && Math.abs(found.coefficient - s.coefficient) < COEFFICIENT_EPSILON
      );
    });
  return sideMatches(a.reactants, b.reactants) && sideMatches(a.products, b.products);
}

/**
 * Search the given equations for a set of operations reaching `target`.
 *
 * **This exists so that a problem cannot ship unsolvable.** `1-ar/nafnakerfid`
 * shipped 33 compounds its own answer tray could not spell, and they could
 * never be marked correct; the cure there, and here, is to have the code prove
 * the route exists rather than have an author assert it. A test runs this over
 * every shipped problem.
 *
 * It is a plain exhaustive search: each given is reversed or not and scaled by
 * one of a few small whole numbers, which is at most a few thousand
 * combinations for the two- and three-equation problems the book poses. It
 * returns the first route it finds, and a separate test asserts what matters
 * about a second one — that any route reaching the same target carries the
 * same K, since K is a property of the equation and not of how it was reached.
 */
export function findCoupledRoute(
  givens: Reaction[],
  target: Reaction,
  factors: number[] = [1, 2, 3, 4, 5, 6]
): CoupledStep[] | null {
  const search = (index: number, chosen: CoupledStep[]): CoupledStep[] | null => {
    if (index === givens.length) {
      const composed = applyCoupledSteps(chosen, 'leit', 'leit');
      return sameEquation(composed, target) ? chosen : null;
    }
    for (const reversed of [false, true]) {
      for (const factor of factors) {
        const found = search(index + 1, [...chosen, { reaction: givens[index], reversed, factor }]);
        if (found) return found;
      }
    }
    return null;
  };
  return search(0, []);
}
