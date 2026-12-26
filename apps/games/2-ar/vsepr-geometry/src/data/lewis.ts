/**
 * The Lewis formulas the questions of Stig 1 and Stig 2 start from, as they are laid out on
 * paper: what stands around the central atom and in which direction. A direction is a place on
 * the page, in degrees round from the right, and says nothing of the molecule's shape.
 */

export interface LewisBond {
  symbol: string;
  /** Where the atom stands on the page. */
  at: number;
  /** 2 for a double bond. */
  order?: 1 | 2;
  /** The lone pairs of the atom itself. */
  lonePairs: number;
}

export interface Lewis {
  central: string;
  bonds: readonly LewisBond[];
  /** Where the central atom's own lone pairs are written. */
  lonePairs: readonly number[];
}

const each = (symbol: string, lonePairs: number, places: readonly number[]): LewisBond[] =>
  places.map((at) => ({ symbol, at, lonePairs }));

/** Five places around an atom, evenly round, the first at the top. */
const FIVE = [90, 18, 306, 234, 162];

export const LEWIS: Record<string, Lewis> = {
  'H₂O': { central: 'O', bonds: each('H', 0, [180, 0]), lonePairs: [90, 270] },
  'NH₃': { central: 'N', bonds: each('H', 0, [180, 0, 270]), lonePairs: [90] },
  'CH₄': { central: 'C', bonds: each('H', 0, [90, 180, 0, 270]), lonePairs: [] },
  'CO₂': {
    central: 'C',
    bonds: [
      { symbol: 'O', at: 180, order: 2, lonePairs: 2 },
      { symbol: 'O', at: 0, order: 2, lonePairs: 2 },
    ],
    lonePairs: [],
  },
  'BF₃': { central: 'B', bonds: each('F', 3, [90, 180, 0]), lonePairs: [] },
  'PCl₅': { central: 'P', bonds: each('Cl', 3, FIVE), lonePairs: [] },
  'SF₄': { central: 'S', bonds: each('F', 3, FIVE.slice(1)), lonePairs: [90] },
  'SF₆': { central: 'S', bonds: each('F', 3, [90, 30, 330, 270, 210, 150]), lonePairs: [] },
  'XeF₄': { central: 'Xe', bonds: each('F', 3, [45, 315, 225, 135]), lonePairs: [90, 270] },
  'ClF₃': { central: 'Cl', bonds: each('F', 3, [90, 306, 234]), lonePairs: [18, 162] },
};

export function lewisOf(formula: string): Lewis {
  const found = LEWIS[formula];
  if (!found) throw new Error(`No Lewis formula for ${formula}`);
  return found;
}

/** What a screen reader is told: what the student would count from, and no shape. */
export function lewisLabel(formula: string): string {
  const { central, bonds, lonePairs } = lewisOf(formula);
  const kinds = new Map<string, number>();
  for (const { symbol, order = 1 } of bonds) {
    const kind = `${order === 2 ? 'tvítengi' : 'eintengi'} við ${symbol}`;
    kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
  }
  const bonded = [...kinds].map(([kind, count]) => `${count} ${kind}`).join(' og ');
  const free =
    lonePairs.length === 0
      ? 'engin stök pör'
      : lonePairs.length === 1
        ? '1 stakt par'
        : `${lonePairs.length} stök pör`;
  return `Lewis-formúla ${formula}: ${central} í miðju með ${bonded} og ${free}.`;
}
