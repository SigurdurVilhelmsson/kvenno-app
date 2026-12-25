import { AGCL } from './naermynd';

/**
 * The numbers behind `Hvenær myndast botnfall?`: sixteen glasses of Ag⁺ and Cl⁻, and which
 * number tells the cloudy ones from the clear.
 *
 * Everything follows from the game's own Ksp for AgCl, which this file never writes out: a
 * glass is cloudy when the product of its two concentrations is above it.
 *
 * **The spacing of the grid is what makes the search honest.** On four neighbouring powers of
 * ten (10⁻³ to 10⁻⁶ M) the *sum* of the concentrations also happens to part cloudy from clear,
 * so a student could settle on it with every glass in their favour. Two powers of ten apart,
 * only the product does. `botnfall.test.ts` holds that.
 */

/** The powers of ten on both sides of the grid, strongest first. */
export const EXPONENTS = [-2, -4, -6, -8] as const;
export type Exponent = (typeof EXPONENTS)[number];

/** The concentrations are those in the mixture, before anything has come down. */
export interface Glass {
  id: string;
  ag: number;
  cl: number;
  agExponent: Exponent;
  clExponent: Exponent;
  cloudy: boolean;
}

/** Whether AgCl comes down out of a mixture holding these two concentrations, in M. */
export const comesDown = (ag: number, cl: number): boolean => ag * cl > AGCL.ksp;

export const glassId = (ag: Exponent, cl: Exponent): string => `${ag}/${cl}`;

/** Row by row: one [Ag⁺] a row, one [Cl⁻] a column. */
export const GLASSES: readonly Glass[] = EXPONENTS.flatMap((agExponent) =>
  EXPONENTS.map((clExponent) => {
    const ag = 10 ** agExponent;
    const cl = 10 ** clExponent;
    return {
      id: glassId(agExponent, clExponent),
      ag,
      cl,
      agExponent,
      clExponent,
      cloudy: comesDown(ag, cl),
    };
  })
);

export function glassBy(id: string): Glass {
  const glass = GLASSES.find((g) => g.id === id);
  if (!glass) throw new Error(`No glass ${id} in the grid`);
  return glass;
}

/** The two glasses the opening prediction shows: equal amounts of both ions, twice. */
export const OPENING = { cloudy: glassBy(glassId(-2, -2)), clear: glassBy(glassId(-6, -6)) };

/** The four numbers a student can sort the glasses by. */
export type QuantityId = 'ag' | 'summa' | 'hlutfall' | 'margfeldi';

const VALUE: Record<QuantityId, (glass: Glass) => number> = {
  ag: (g) => g.ag,
  summa: (g) => g.ag + g.cl,
  hlutfall: (g) => g.ag / g.cl,
  margfeldi: (g) => g.ag * g.cl,
};

export interface Column {
  /** The power of ten this column's glasses share, to the nearest one. */
  exponent: number;
  /** Cloudy glasses first, so a mixed column shows its two kinds apart. */
  glasses: Glass[];
  mixed: boolean;
}

/** The sixteen glasses sorted into columns by one number, largest first. */
export function columnsBy(quantity: QuantityId): Column[] {
  const found = new Map<number, Glass[]>();
  for (const glass of GLASSES) {
    const exponent = Math.round(Math.log10(VALUE[quantity](glass)));
    found.set(exponent, [...(found.get(exponent) ?? []), glass]);
  }
  return [...found.entries()]
    .sort(([a], [b]) => b - a)
    .map(([exponent, glasses]) => ({
      exponent,
      glasses: [...glasses].sort((a, b) => Number(b.cloudy) - Number(a.cloudy)),
      mixed: glasses.some((g) => g.cloudy) && glasses.some((g) => !g.cloudy),
    }));
}

/** How many columns hold both kinds: none, where the number tells them apart. */
export const mixedColumns = (quantity: QuantityId): number =>
  columnsBy(quantity).filter((column) => column.mixed).length;

/** On the grid, the lowest product that is cloudy and the highest that is clear. */
export const GRID_BORDER = {
  cloudy: Math.min(
    ...columnsBy('margfeldi').flatMap((c) => (c.glasses[0].cloudy ? c.exponent : []))
  ),
  clear: Math.max(
    ...columnsBy('margfeldi').flatMap((c) => (c.glasses[0].cloudy ? [] : c.exponent))
  ),
};

/**
 * The search for the border between them: [Ag⁺] stands still and [Cl⁻] is chosen, in units of
 * 10⁻⁵ M, so the product is the same digits times 10⁻¹⁰.
 */
export const SEARCH_AG = 1e-5;
export const SEARCH_CL_UNIT = 1e-5;
export const SEARCH_STEPS = [1, 1.2, 1.4, 1.6, 2, 2.5, 3, 5, 10, 20, 50, 100] as const;
export type SearchStep = (typeof SEARCH_STEPS)[number];

export const searchProduct = (step: number): number => SEARCH_AG * (step * SEARCH_CL_UNIT);
export const searchCloudy = (step: number): boolean => comesDown(SEARCH_AG, step * SEARCH_CL_UNIT);

export interface Bracket {
  /** The highest step tested that stayed clear, and the lowest that did not. */
  clear: SearchStep | null;
  cloudy: SearchStep | null;
  /** Nothing on the list is left between the two. */
  closed: boolean;
}

/** What the steps tested so far say about where the border is. */
export function bracketOf(tested: readonly SearchStep[]): Bracket {
  const clear = tested.filter((s) => !searchCloudy(s));
  const cloudy = tested.filter((s) => searchCloudy(s));
  const low = clear.length ? (Math.max(...clear) as SearchStep) : null;
  const high = cloudy.length ? (Math.min(...cloudy) as SearchStep) : null;
  const closed =
    low !== null && high !== null && SEARCH_STEPS.indexOf(high) === SEARCH_STEPS.indexOf(low) + 1;
  return { clear: low, cloudy: high, closed };
}

/** The [Cl⁻] at which AgCl starts to come down, for a given [Ag⁺], both in M. */
export const chlorideNeeded = (ag: number): number => AGCL.ksp / ag;

/** The last question: a hundred times more Ag⁺ than in the search. */
export const MORE_AG_FACTOR = 100;
export const MORE_AG = SEARCH_AG * MORE_AG_FACTOR;
