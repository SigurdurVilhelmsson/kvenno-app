import { describe, expect, it } from 'vitest';

import {
  EXPONENTS,
  GLASSES,
  GRID_BORDER,
  MORE_AG,
  OPENING,
  SEARCH_AG,
  SEARCH_STEPS,
  bracketOf,
  chlorideNeeded,
  columnsBy,
  glassBy,
  mixedColumns,
  searchCloudy,
  searchProduct,
  type QuantityId,
  type SearchStep,
} from '../engine/botnfall';
import { mixAndCompare } from '../engine/ksp';
import { AGCL } from '../engine/naermynd';

const QUANTITIES: QuantityId[] = ['ag', 'summa', 'hlutfall', 'margfeldi'];

describe('the sixteen glasses', () => {
  it('holds every pairing of the four concentrations once', () => {
    expect(GLASSES).toHaveLength(EXPONENTS.length ** 2);
    expect(new Set(GLASSES.map((g) => g.id)).size).toBe(GLASSES.length);
  });

  it('calls a glass cloudy exactly where the game says a precipitate forms', () => {
    for (const glass of GLASSES) {
      // Equal volumes of solutions twice as strong give the glass's own concentrations.
      const verdict = mixAndCompare(
        AGCL,
        { concentration: 2 * glass.ag, volume: 50 },
        { concentration: 2 * glass.cl, volume: 50 }
      );
      expect(glass.cloudy, glass.id).toBe(verdict.precipitates);
    }
  });

  it('has both kinds, and no glass on the border itself', () => {
    expect(GLASSES.filter((g) => g.cloudy)).toHaveLength(6);
    expect(GLASSES.filter((g) => !g.cloudy)).toHaveLength(10);
    for (const g of GLASSES)
      expect(Math.abs(Math.log10((g.ag * g.cl) / AGCL.ksp))).toBeGreaterThan(0.2);
  });

  it('opens on two glasses with as much Ag⁺ as Cl⁻, one of each kind', () => {
    for (const glass of [OPENING.cloudy, OPENING.clear]) expect(glass.ag).toBe(glass.cl);
    expect(OPENING.cloudy.cloudy).toBe(true);
    expect(OPENING.clear.cloudy).toBe(false);
  });

  it('throws on a glass that is not in the grid', () => {
    expect(() => glassBy('-3/-3')).toThrow();
  });
});

describe('sorting the glasses by one number', () => {
  it.each(QUANTITIES)('keeps every glass once, by %s', (quantity) => {
    const sorted = columnsBy(quantity).flatMap((c) => c.glasses.map((g) => g.id));
    expect([...sorted].sort()).toEqual(GLASSES.map((g) => g.id).sort());
  });

  it('parts cloudy from clear by the product alone', () => {
    expect(mixedColumns('margfeldi')).toBe(0);
    for (const quantity of QUANTITIES.filter((q) => q !== 'margfeldi'))
      expect(mixedColumns(quantity), quantity).toBeGreaterThan(0);
  });

  it('leaves no other number that parts them at some other cut', () => {
    // Sorted by value, not by column: the sum, one ion or the ratio must not have every cloudy
    // glass on one side, or a student who chose it would have been right on these glasses.
    const value: Record<QuantityId, (g: (typeof GLASSES)[number]) => number> = {
      ag: (g) => g.ag,
      summa: (g) => g.ag + g.cl,
      hlutfall: (g) => g.ag / g.cl,
      margfeldi: (g) => g.ag * g.cl,
    };
    const parts = (quantity: QuantityId) => {
      const cloudy = GLASSES.filter((g) => g.cloudy).map(value[quantity]);
      const clear = GLASSES.filter((g) => !g.cloudy).map(value[quantity]);
      return Math.min(...cloudy) > Math.max(...clear) || Math.max(...cloudy) < Math.min(...clear);
    };
    expect(QUANTITIES.filter(parts)).toEqual(['margfeldi']);
  });

  it('never stacks more than seven glasses, in at most seven columns', () => {
    for (const quantity of QUANTITIES) {
      const columns = columnsBy(quantity);
      expect(columns.length).toBeLessThanOrEqual(7);
      for (const column of columns) expect(column.glasses.length).toBeLessThanOrEqual(7);
    }
  });

  it('puts Ksp between the lowest cloudy product and the highest clear one', () => {
    expect(GRID_BORDER).toEqual({ cloudy: -8, clear: -10 });
    expect(AGCL.ksp).toBeGreaterThan(10 ** GRID_BORDER.clear);
    expect(AGCL.ksp).toBeLessThan(10 ** GRID_BORDER.cloudy);
  });
});

describe('the search for the border', () => {
  it('covers the gap the grid left open, end to end', () => {
    expect(searchProduct(SEARCH_STEPS[0])).toBeCloseTo(10 ** GRID_BORDER.clear, 14);
    expect(searchProduct(SEARCH_STEPS[SEARCH_STEPS.length - 1])).toBeCloseTo(
      10 ** GRID_BORDER.cloudy,
      12
    );
  });

  it('is clear below Ksp and cloudy above it, with no step on Ksp', () => {
    const kinds = SEARCH_STEPS.map(searchCloudy);
    expect(kinds.indexOf(true)).toBe(4);
    expect(kinds.slice(4).every(Boolean)).toBe(true);
    for (const step of SEARCH_STEPS)
      expect(Math.abs(searchProduct(step) / AGCL.ksp - 1)).toBeGreaterThan(0.05);
  });

  it('closes only when the two steps beside the border are both tested', () => {
    expect(bracketOf([])).toEqual({ clear: null, cloudy: null, closed: false });
    expect(bracketOf([1, 100])).toEqual({ clear: 1, cloudy: 100, closed: false });
    expect(bracketOf([1.6, 100])).toEqual({ clear: 1.6, cloudy: 100, closed: false });
    expect(bracketOf([1.6, 2])).toEqual({ clear: 1.6, cloudy: 2, closed: true });
    expect(bracketOf([...SEARCH_STEPS])).toEqual({ clear: 1.6, cloudy: 2, closed: true });
  });

  it('is found by halving in at most five tests', () => {
    const tested: SearchStep[] = [];
    let low = 0;
    let high = SEARCH_STEPS.length - 1;
    while (!bracketOf(tested).closed) {
      const middle = Math.floor((low + high) / 2);
      tested.push(SEARCH_STEPS[middle]);
      if (searchCloudy(SEARCH_STEPS[middle])) high = middle - 1;
      else low = middle + 1;
      if (tested.length > 12) throw new Error('never closed');
    }
    expect(tested.length).toBeLessThanOrEqual(5);
  });
});

describe('the last question', () => {
  it('needs a hundred times less Cl⁻ where there is a hundred times more Ag⁺', () => {
    expect(chlorideNeeded(SEARCH_AG) / chlorideNeeded(MORE_AG)).toBeCloseTo(100, 8);
    expect(MORE_AG * chlorideNeeded(MORE_AG)).toBeCloseTo(AGCL.ksp, 20);
  });
});
