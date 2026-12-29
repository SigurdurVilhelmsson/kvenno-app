import { describe, expect, it } from 'vitest';

import { chain, RINGS_IN_A_TURN, tree } from '../engine/polymer';

describe('a long chain', () => {
  const [coil, straight] = [chain('α', 12), chain('β', 12)];

  it('comes round to where it was after one turn with α, and stands a step further on', () => {
    coil.slice(0, -RINGS_IN_A_TURN).forEach(({ x, near }, index) => {
      const next = coil[index + RINGS_IN_A_TURN];
      expect(next.x).toBeCloseTo(x);
      expect(next.near).toBeCloseTo(near);
      expect(next.y).toBeGreaterThan(coil[index].y);
    });
  });

  it('goes on in one line with β, every other ring the other way up', () => {
    const [first] = straight;
    straight.forEach(({ x, y, end }, index) => {
      expect(y).toBe(first.y);
      if (index > 0) {
        expect(x).toBeGreaterThan(straight[index - 1].x);
        expect(end.y).toBeCloseTo(-straight[index - 1].end.y);
      }
    });
  });
});

describe('a branched chain', () => {
  const [loose, dense] = [tree(11), tree(5)];

  it('has one bond fewer than it has rings', () => {
    for (const { tiles, joints } of [loose, dense]) expect(joints).toHaveLength(tiles.length - 1);
  });

  it('has more branches the closer they stand', () => {
    const branches = ({ joints }: typeof loose) => joints.filter(({ branch }) => branch).length;
    expect(branches(dense)).toBeGreaterThan(2 * branches(loose));
  });

  it('puts no ring on another', () => {
    for (const { tiles } of [loose, dense])
      tiles.forEach((one, index) =>
        tiles
          .slice(index + 1)
          .forEach((other) =>
            expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(6)
          )
      );
  });
});
