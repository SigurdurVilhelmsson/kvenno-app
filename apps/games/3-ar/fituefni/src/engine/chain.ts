/**
 * Where the carbons of a chain stand in a line drawing. Two ways to draw the same acid:
 *
 *  - `bentChain`: every angle 120°, so a cis double bond bends the whole chain, as in the acid
 *    itself. The drawing is turned until it is as low as it can be.
 *  - `flatChain`: the chain lies along a line, for the three acids of a fat, which would run into
 *    each other bent. A cis bond lies level, and the chain meets it from below on both sides.
 *
 * Lengths are in bonds. The page's y runs down.
 */

import type { FattyAcid } from './fat';

export interface Point {
  x: number;
  y: number;
}

type Bends = Pick<FattyAcid, 'carbons' | 'double' | 'trans' | 'syn'>;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The direction of each bond, in degrees, the first one 30° up. */
function headings({ carbons, double, trans, syn = [] }: Bends): number[] {
  const all: number[] = [30];
  let turn = 60;
  for (let bond = 1; bond < carbons - 1; bond += 1) {
    // Past a bond with both neighbours on one side the chain turns the same way again.
    const sameSide = (double.includes(bond) && !trans) || syn.includes(bond);
    if (!sameSide) turn = -turn;
    all.push(all[all.length - 1] + turn);
  }
  return all;
}

const along = (directions: readonly number[], turned: number): Point[] => {
  const points: Point[] = [{ x: 0, y: 0 }];
  for (const direction of directions) {
    const { x, y } = points[points.length - 1];
    const angle = radians(direction + turned);
    points.push({ x: x + Math.cos(angle), y: y - Math.sin(angle) });
  }
  return points;
};

export const sizeOf = (points: readonly Point[]) => {
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
};

export interface AcidPoints {
  carbons: Point[];
  /** The =O and the OH on carbon 1. */
  oxo: Point;
  hydroxyl: Point;
}

/** The acid with its true angles, turned in steps of 30° until it is lowest on the page. */
export function bentChain(acid: Bends): AcidPoints {
  const directions = headings(acid);
  const at = (turned: number): AcidPoints => {
    const carbons = along(directions, turned);
    const ends = [120, -120].map((off) => {
      const angle = radians(directions[0] + turned + off);
      return { x: Math.cos(angle), y: -Math.sin(angle) };
    });
    // The =O is the end that points higher.
    const [oxo, hydroxyl] = ends.sort((a, b) => a.y - b.y);
    return { carbons, oxo, hydroxyl };
  };
  return [0, -30, -60, -90, 30, 60]
    .map(at)
    .reduce((best, each) =>
      sizeOf(all(each)).height < sizeOf(all(best)).height - 1e-9 ? each : best
    );
}
export const all = ({ carbons, oxo, hydroxyl }: AcidPoints): Point[] => [...carbons, oxo, hydroxyl];

/** The carbons of a bent chain turned so that the bend points straight down: a V. */
export const chainAsV = (acid: Bends): Point[] =>
  along(headings(acid), acid.trans ? 0 : -30 * acid.double.length);

const STEP = Math.cos(radians(30));
const RISE = 0.5;

/** The chain laid along a line, its first carbon low at 0,0. */
export function flatChain({ carbons, double, trans }: Bends): Point[] {
  const points: Point[] = [{ x: 0, y: 0 }];
  for (let bond = 1; bond < carbons; bond += 1) {
    const { x, y } = points[points.length - 1];
    points.push(
      double.includes(bond) && !trans ? { x: x + 1, y } : { x: x + STEP, y: y === 0 ? -RISE : 0 }
    );
  }
  return points;
}
