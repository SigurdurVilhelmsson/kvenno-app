/**
 * The pH of any mixture this game poses, and what a mixture does when a strong
 * acid or base is added to it.
 *
 * Nærmynd had this calculation for one glass, the ediksýra buffer of problem 1.
 * The two practices beside the levels (`Er þetta stuðpúði?` and `Stuðpúði eftir
 * pöntun`) need it for any glass: a weak acid alone, a salt alone, a strong acid
 * with its salt, an ammonia buffer, a phosphate buffer, and a recipe a student
 * typed. So the calculation lives here once, and `engine/naermynd.ts` calls it:
 * two screens of one game must not work out one solution two ways.
 *
 * **The pH is exact**, from the charge balance of the whole solution. It is not
 * Henderson-Hasselbalch, which holds only while both forms of the pair are
 * there in amounts far above [H⁺] and [OH⁻], and these screens are about the
 * glasses where that fails: one form missing, or used up by what was added.
 *
 * **One weak pair at most.** A glass holds one pair, an acid form and the base
 * form it becomes by giving up one H⁺. For H₂PO₄⁻ and HPO₄²⁻ that leaves out
 * the acid's first and third steps, whose share near pH 7 is about one part in
 * a hundred thousand.
 */

export const KW = 1e-14;

/** Room for the last bit of a sum of amounts typed to two or three figures. */
const EPS = 1e-9;

/** M of the strong acid and the strong base that are added, as in Nærmynd. */
export const C_REAGENT = 1.0;

export type Reagent = 'HCl' | 'NaOH';

/** A weak pair, by the two numbers the charge balance needs. */
export interface PairSpec {
  /** pKa of the acid form. */
  pKa: number;
  /** Charge of the acid form: 0 for CH₃COOH, +1 for NH₄⁺, −1 for H₂PO₄⁻. */
  acidCharge: number;
}

/** What the charge balance is solved from, all in M. */
export interface Balance {
  /** Both forms of the weak pair together. Zero where the glass holds none. */
  pairConc: number;
  ka: number;
  acidCharge: number;
  /** Charge on ions that take no part: Na⁺ counts in `cations`, Cl⁻ in `anions`. */
  cations: number;
  anions: number;
}

/**
 * [H⁺] from the charge balance. With the acid form's charge z, the pair carries
 * z·[acid form] + (z − 1)·[base form] = C·(z − Kₐ/(Kₐ + [H⁺])), so
 *
 *   [H⁺] − K_w/[H⁺] + cations − anions + C·(z − Kₐ/(Kₐ + [H⁺])) = 0.
 *
 * Every term on the left rises with [H⁺], so there is one root, found by
 * bisection on log [H⁺].
 */
export function hydrogenFromBalance(b: Balance): number {
  const excess = (logH: number) => {
    const h = Math.pow(10, logH);
    return h + b.cations - b.anions + b.pairConc * (b.acidCharge - b.ka / (b.ka + h)) - KW / h;
  };
  let lo = -15;
  let hi = 1;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (excess(mid) > 0) hi = mid;
    else lo = mid;
  }
  return Math.pow(10, (lo + hi) / 2);
}

/** What was put into a glass, in mól, and the glass's volume in litres. */
export interface Mixture {
  volume: number;
  pair?: PairSpec;
  /** Put in as the acid form: CH₃COOH, NH₄Cl, NaH₂PO₄. */
  acidForm?: number;
  /** Put in as the base form: CH₃COONa, NH₃, Na₂HPO₄. */
  baseForm?: number;
  /** A strong acid, a strong base, and a salt of the two. */
  hcl?: number;
  naoh?: number;
  nacl?: number;
}

const kaOf = (pair: PairSpec) => Math.pow(10, -pair.pKa);

/**
 * The exact pH of a mixture. A form that carries a charge came in as a salt, so
 * it brought its counter-ion with it: Cl⁻ with NH₄⁺, Na⁺ with CH₃COO⁻ and
 * H₂PO₄⁻, two Na⁺ with HPO₄²⁻.
 */
export function pHOf(m: Mixture): number {
  const acid = m.acidForm ?? 0;
  const base = m.baseForm ?? 0;
  if ((acid > 0 || base > 0) && !m.pair) {
    throw new Error('A mixture with a weak acid or base in it has to say which pair it is.');
  }
  const z = m.pair?.acidCharge ?? 0;
  // Counter-ions: a positive form brings anions, a negative one cations.
  const counter = z * acid + (z - 1) * base;
  const cations = (m.naoh ?? 0) + (m.nacl ?? 0) + Math.max(0, -counter);
  const anions = (m.hcl ?? 0) + (m.nacl ?? 0) + Math.max(0, counter);
  const h = hydrogenFromBalance({
    pairConc: (acid + base) / m.volume,
    ka: m.pair ? kaOf(m.pair) : 1,
    acidCharge: z,
    cations: cations / m.volume,
    anions: anions / m.volume,
  });
  return -Math.log10(h);
}

/** The mixture after `moles` of 1,0 M saltsýra or natríumhýdroxíð, with the volume it adds. */
export function withAdded(m: Mixture, reagent: Reagent, moles: number): Mixture {
  const key = reagent === 'HCl' ? 'hcl' : 'naoh';
  return { ...m, [key]: (m[key] ?? 0) + moles, volume: m.volume + moles / C_REAGENT };
}

/**
 * The two forms after the strong acid and base in the glass have reacted, by
 * stoichiometry: each H⁺ turns one base form into the acid form until none is
 * left, each OH⁻ the other way. `strong` is what is left over of the stronger
 * side, positive for acid and negative for base.
 */
export function formsOf(m: Mixture): { acid: number; base: number; strong: number } {
  const acid = m.acidForm ?? 0;
  const base = m.baseForm ?? 0;
  const net = (m.hcl ?? 0) - (m.naoh ?? 0);
  if (net >= 0) {
    const used = Math.min(net, base);
    return { acid: acid + used, base: base - used, strong: net - used };
  }
  const used = Math.min(-net, acid);
  return { acid: acid - used, base: base + used, strong: net + used };
}

/**
 * Whether a glass is a buffer: once the strong acid and base in it have reacted,
 * both forms of a weak pair stand in it, neither more than ten times the other,
 * and nothing strong is left over. That is the book's definition, a weak acid
 * with its samoka base in similar amounts, read off what was put in.
 */
export function isBuffer(m: Mixture): boolean {
  const { acid, base, strong } = formsOf(m);
  if (!m.pair || Math.abs(strong) > EPS) return false;
  if (acid <= EPS || base <= EPS) return false;
  const ratio = base / acid;
  return ratio >= 0.1 - EPS && ratio <= 10 + EPS;
}

/** Henderson-Hasselbalch on amounts: the method a student works a buffer's pH by. */
export function hendersonPH(pKa: number, acid: number, base: number): number {
  return pKa + Math.log10(base / acid);
}

/** A pH as a meter with two decimals shows it. Every verdict is given on these. */
export function shown(pH: number): number {
  return Math.round(pH * 100) / 100;
}

/** An order for a buffer: what it must read, and the test it must stand. */
export interface OrderSpec {
  pair: PairSpec;
  /** L */
  volume: number;
  targetPH: number;
  /** The reading may be this far from the target at the start. */
  window: number;
  /** What the test adds, and how much of it, in mól. */
  reagent: Reagent;
  added: number;
  /** The most the reading may move in the test. */
  limit: number;
  /** The most of the two substances together, in mól. */
  cap: number;
}

export interface RecipeTest {
  /** The readings before and after the addition, as shown. */
  before: number;
  after: number;
  /** How far the reading moved, as shown: never negative. */
  shift: number;
  total: number;
  startsRight: boolean;
  holds: boolean;
  withinCap: boolean;
  passes: boolean;
}

/**
 * Test a recipe of `acid` and `base` mól against an order. The verdict is on the
 * readings as shown, two decimals, so what the screen prints is what was judged.
 */
export function testRecipe(order: OrderSpec, acid: number, base: number): RecipeTest {
  const glass: Mixture = {
    volume: order.volume,
    pair: order.pair,
    acidForm: acid,
    baseForm: base,
  };
  const before = shown(pHOf(glass));
  const after = shown(pHOf(withAdded(glass, order.reagent, order.added)));
  const shift = shown(Math.abs(after - before));
  const total = acid + base;
  const startsRight = Math.abs(before - order.targetPH) <= order.window + EPS;
  const holds = shift <= order.limit + EPS;
  const withinCap = total <= order.cap + EPS;
  return {
    before,
    after,
    shift,
    total,
    startsRight,
    holds,
    withinCap,
    passes: startsRight && holds && withinCap,
  };
}

/** [base form]/[acid form] that gives the order's pH: 10 to the power pH − pKa. */
export function orderRatio(order: OrderSpec): number {
  return Math.pow(10, order.targetPH - order.pair.pKa);
}

/** To two significant figures, as a recipe is written. */
export function twoFigures(value: number): number {
  return Number(value.toPrecision(2));
}

/**
 * How far inside the order's limit a printed recipe stays. A student who checks
 * it by hand, with Henderson-Hasselbalch and rounded numbers, must reach the
 * same verdict as the exact calculation, so it may not stand on the limit.
 */
export const MODEL_MARGIN = 0.02;

/**
 * A recipe that fills the order, printed where a second wrong try has to print
 * one. The acid form goes up in steps of a hundredth of a mól and the base form
 * is the order's ratio times it, written to two figures. The first recipe whose
 * reading is the order's pH itself, and whose test stays `MODEL_MARGIN` inside
 * the limit, is the one. It throws where the cap leaves none, so an order
 * nobody can fill cannot ship.
 */
export function modelRecipe(order: OrderSpec): { acid: number; base: number } {
  const ratio = orderRatio(order);
  for (let hundredths = 1; hundredths <= 10000; hundredths++) {
    const acid = hundredths / 100;
    const base = twoFigures(acid * ratio);
    if (acid + base > order.cap + EPS) break;
    const test = testRecipe(order, acid, base);
    const onTarget = Math.abs(test.before - order.targetPH) < 0.005;
    if (onTarget && test.shift <= order.limit - MODEL_MARGIN + EPS) return { acid, base };
  }
  throw new Error('No recipe under the cap fills this order.');
}
