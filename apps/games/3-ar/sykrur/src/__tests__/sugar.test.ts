import { describe, expect, it } from 'vitest';

import * as sugars from '../data/sugars';
import { drawDouble, drawRing, REACH } from '../engine/haworth';
import {
  anomerOf,
  bondName,
  canOpen,
  carbonCount,
  carbonylCarbon,
  closed,
  kindOf,
  otherAnomer,
  ringCentres,
  ringSize,
  seriesOf,
  type Double,
  type Ring,
} from '../engine/sugar';

const { GLUCOSE, GALACTOSE, MANNOSE, FRUCTOSE, RIBOSE } = sugars;
const CLOSED = [GLUCOSE, GALACTOSE, MANNOSE, FRUCTOSE, RIBOSE];

/** Which way each OH points, from the carbon that was C=O: `down down up down`. */
const pointing = ({ carbons }: Ring) =>
  carbons.map(({ up, down }) => (up === 'OH' ? 'up' : down === 'OH' ? 'down' : '-')).join(' ');

describe('a chain', () => {
  it('is read for its class, its carbons and its series', () => {
    const read = (chain: typeof GLUCOSE.chain) =>
      `${seriesOf(chain)} ${kindOf(chain)} ${carbonCount(chain)}`;
    expect(read(GLUCOSE.chain)).toBe('D aldósi 6');
    expect(read(FRUCTOSE.chain)).toBe('D ketósi 6');
    expect(read(sugars.GLYCERALDEHYDE)).toBe('D aldósi 3');
    expect(read(sugars.RIBULOSE)).toBe('D ketósi 5');
    expect(read(sugars.ARABINOSE_L)).toBe('L aldósi 5');
    expect(read(sugars.SORBOSE_L)).toBe('L ketósi 6');
    expect(carbonylCarbon(FRUCTOSE.chain)).toBe(2);
  });

  it('closes a ring of six at carbon 5 in glucose, and of five in fructose', () => {
    expect([2, 3, 4, 5, 6].map((carbon) => ringSize(GLUCOSE.chain, carbon))).toEqual([
      3, 4, 5, 6, 7,
    ]);
    expect(ringSize(FRUCTOSE.chain, 5)).toBe(5);
    expect(ringSize(RIBOSE.chain, 4)).toBe(5);
  });
});

describe('a ring', () => {
  // As the organic book draws them (chapter 25.5): α-D-glucose has its OH down, down, up, down.
  it.each([
    [GLUCOSE, 'α', 'down down up down -'],
    [GLUCOSE, 'β', 'up down up down -'],
    [GALACTOSE, 'β', 'up down up up -'],
    [MANNOSE, 'α', 'down up up down -'],
    [FRUCTOSE, 'β', 'up up down -'],
    [RIBOSE, 'β', 'up down down -'],
  ] as const)('of %o in the %s form', (sugar, anomer, expected) => {
    expect(pointing(closed(sugar, anomer))).toBe(expected);
  });

  it('has the end of the chain up in a D sugar and down in its mirror image', () => {
    const last = (ring: Ring) => ring.carbons[ring.carbons.length - 1];
    expect(last(closed(GLUCOSE, 'α')).up).toBe('CH₂OH');
    const mirror = {
      ...GLUCOSE,
      chain: {
        ...GLUCOSE.chain,
        crossings: GLUCOSE.chain.crossings.map(({ left, right }) => ({ left: right, right: left })),
      },
    };
    expect(last(closed(mirror, 'α')).down).toBe('CH₂OH');
    // β is still the form with both on one side.
    expect(pointing(closed(mirror, 'β'))).toBe('down up down up -');
  });

  it('gives back the form it was closed in, and the other one when the new OH is moved', () => {
    for (const sugar of CLOSED)
      for (const anomer of ['α', 'β'] as const) {
        const ring = closed(sugar, anomer);
        expect(anomerOf(ring), sugar.name).toBe(anomer);
        expect(otherAnomer(ring)).toEqual(closed(sugar, anomer === 'α' ? 'β' : 'α'));
      }
  });

  it('has one centre more than its chain', () => {
    expect(ringCentres(closed(GLUCOSE, 'α'))).toEqual([1, 2, 3, 4, 5]);
    expect(ringCentres(closed(FRUCTOSE, 'β'))).toEqual([2, 3, 4, 5]);
  });
});

const double = (first: Ring, second: Ring, to: number): Double => ({
  name: '',
  rings: [first, second],
  to,
});
const LACTOSE = double(closed(GALACTOSE, 'β'), closed(GLUCOSE, 'β'), 4);
const SUCROSE = double(closed(GLUCOSE, 'α'), closed(FRUCTOSE, 'β'), 2);
const ISOMALTOSE = double(closed(GLUCOSE, 'α'), closed(GLUCOSE, 'β'), 6);

describe('two rings', () => {
  it('are joined by a bond named for both its ends', () => {
    expect(bondName(LACTOSE)).toBe('β-1,4');
    expect(bondName(ISOMALTOSE)).toBe('α-1,6');
    expect(bondName(SUCROSE)).toBe('α,β-1,2');
  });
  it('can open at the second ring, unless its first carbon is in the bond', () => {
    expect([LACTOSE, ISOMALTOSE, SUCROSE].map(canOpen)).toEqual([true, true, false]);
  });

  it('are drawn with the bond leaving up in β and down in α', () => {
    const leaves = (each: Double) => {
      const [from, to] = drawDouble(each).link!.points;
      return to.y - from.y;
    };
    expect(leaves(LACTOSE)).toBe(-REACH);
    expect(leaves(ISOMALTOSE)).toBe(REACH);
    expect(leaves(SUCROSE)).toBe(REACH);
  });
  it('end at the carbon the bond is named for', () => {
    for (const each of [LACTOSE, ISOMALTOSE, SUCROSE]) {
      const { rings, link } = drawDouble(each);
      const end = link!.points[link!.points.length - 1];
      const holder = each.to === 6 ? 5 : each.to;
      const corner = rings[1].corners.find(({ number }) => number === holder)!;
      expect(corner).toMatchObject({ x: end.x, y: end.y });
      expect(link!.methylene === null).toBe(each.to !== 6);
    }
  });
  it('stand side by side where both ends of the bond point down', () => {
    const heights = (each: Double) =>
      drawDouble(each).rings.map(({ corners }) => corners.find(({ number }) => number === 3)!.y);
    const maltose = double(closed(GLUCOSE, 'α'), closed(GLUCOSE, 'β'), 4);
    const [one, two] = heights(maltose);
    expect(two).toBe(one);
    const [first, second] = heights(LACTOSE);
    expect(second).toBe(first - 2 * REACH);
  });
  it('do not touch each other', () => {
    for (const each of [LACTOSE, ISOMALTOSE, SUCROSE]) {
      const [one, two] = drawDouble(each).rings.map(({ corners }) => corners);
      for (const a of one)
        for (const b of two) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(25);
    }
  });
});

describe('one ring drawn', () => {
  it('leaves out every hydrogen', () => {
    const { rings, link } = drawRing(closed(GLUCOSE, 'α'));
    expect(link).toBeNull();
    expect(
      rings[0].groups.map(({ carbon, group, up }) => `${carbon}${group}${up ? '↑' : '↓'}`)
    ).toEqual(['1OH↓', '2OH↓', '3OH↑', '4OH↓', '5CH₂OH↑']);
  });
});
