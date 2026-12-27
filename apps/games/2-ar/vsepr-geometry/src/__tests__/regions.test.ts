import { describe, expect, it } from 'vitest';

import { SHAPE_TABLE } from '../data/molecules';
import { SHAPES } from '../data/shapes';
import {
  angleBetween,
  REGION_SHAPES,
  regionsAt,
  runLength,
  type RegionShapeId,
} from '../utils/regions';

/**
 * The picture every shape is taught with is drawn from directions, and the sizes printed in it
 * are written beside them. These hold the two together, and the run that `Spila` shows to what
 * the sentences under it say.
 */

const IDS = Object.keys(REGION_SHAPES) as RegionShapeId[];
const number = (size: string) => Number(size.replace(/[<°]/g, '').replace(',', '.'));

/** The smallest angle between any two regions, the bonds and the lone pairs together. */
function closest(id: RegionShapeId, elapsed: number): number {
  const { bonds, pairs } = regionsAt(REGION_SHAPES[id], elapsed);
  const sites = [...bonds, ...pairs];
  let least = 180;
  for (let i = 0; i < sites.length; i++) {
    for (let j = i + 1; j < sites.length; j++) {
      least = Math.min(least, angleBetween(sites[i], sites[j]));
    }
  }
  return least;
}

describe('the settled shape', () => {
  it.each(IDS)('%s: the angle drawn is the angle printed', (id) => {
    const shape = REGION_SHAPES[id];
    for (const { between, size } of shape.angles) {
      const drawn = angleBetween(shape.bonds[between[0]], shape.bonds[between[1]]);
      if (size.startsWith('<')) {
        expect(drawn).toBeLessThan(number(size));
        expect(drawn).toBeGreaterThan(number(size) - 5);
      } else {
        expect(Math.abs(drawn - number(size))).toBeLessThan(0.1);
      }
    }
  });

  it.each(SHAPES)('$name ($example): the page and the picture agree', (shape) => {
    const picture = REGION_SHAPES[shape.id];
    expect(picture.bonds).toHaveLength(shape.bondingRegions);
    expect(picture.pairs).toHaveLength(shape.lonePairs);
    const printed = picture.angles.map((a) => a.size).join(' og ');
    expect(shape.bondAngle.replace('aðeins minna en ', '<')).toBe(printed);
  });

  it('the reference table counts the regions as the pictures do', () => {
    const counts = IDS.map((id) => REGION_SHAPES[id]).map((s) => [s.bonds.length, s.pairs.length]);
    for (const row of SHAPE_TABLE) {
      expect(counts, row.shape).toContainEqual([row.bonding, row.lonePairs]);
    }
  });
});

describe('the run', () => {
  it.each(IDS)('%s: the regions only move apart while they spread', (id) => {
    let least = 0;
    for (let elapsed = 0; elapsed <= 2200; elapsed += 100) {
      const now = closest(id, elapsed);
      expect(now, `at ${elapsed} ms`).toBeGreaterThanOrEqual(least - 1e-6);
      least = now;
    }
  });

  it.each(IDS)('%s: no region has two ways to its place', (id) => {
    const { from, bonds, unpressed = bonds, pairs } = REGION_SHAPES[id];
    for (const site of [...unpressed, ...pairs]) {
      expect(angleBetween(from, site)).toBeLessThan(179);
    }
  });

  it('lone pairs press the bonds together, and only where there are some', () => {
    for (const id of IDS) {
      const shape = REGION_SHAPES[id];
      if (!shape.unpressed) continue;
      expect(shape.pairs.length, id).toBeGreaterThan(0);
      const [a, b] = shape.angles[0].between;
      expect(angleBetween(shape.unpressed[a], shape.unpressed[b]), id).toBeGreaterThan(
        angleBetween(shape.bonds[a], shape.bonds[b])
      );
      // It shows the spreading, then the pressing, and ends where the picture stands at rest.
      expect(regionsAt(shape, 0).stage).toBe('spread');
      expect(regionsAt(shape, runLength(shape) - 1).stage).toBe('press');
      expect(regionsAt(shape, runLength(shape))).toEqual({
        stage: 'done',
        bonds: shape.bonds,
        pairs: shape.pairs,
      });
    }
  });
});
