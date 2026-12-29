/**
 * Long chains of glucose, each ring a small tile. Only the shape is worked out: the bond decides
 * how one ring stands to the next, and the chain follows from that.
 */

import type { Anomer } from './sugar';

/** Rings in one turn of the coil an α chain makes. */
export const RINGS_IN_A_TURN = 6;

export interface Tile {
  x: number;
  y: number;
  /** How near the reader it lies, -1 to 1. */
  near: number;
  /** Which way its CH₂OH points on the page. */
  end: { x: number; y: number };
}

const COIL = { rise: 6.6, wide: 70, deep: 27 };
const STRAIGHT = 25;

/**
 * An α bond turns each ring by the same angle the same way, so the chain comes round on itself. A
 * β bond turns every other ring over, so the bends undo each other.
 */
export const chain = (bond: Anomer, length: number): Tile[] =>
  Array.from({ length }, (_, index) => placeAt(bond, index));

/** Where a point of the chain is: ring 0, ring 1, and every place between them. */
export function placeAt(bond: Anomer, index: number): Tile {
  if (bond === 'β')
    return { x: index * STRAIGHT, y: 0, near: 0, end: { x: 0, y: index % 2 === 0 ? -1 : 1 } };
  // Seen from a little above, the coil standing upright: what is lower on the page is nearer.
  const turn = Math.PI - (index * 2 * Math.PI) / RINGS_IN_A_TURN;
  return {
    x: COIL.wide * Math.cos(turn),
    y: index * COIL.rise + COIL.deep * Math.sin(turn),
    near: Math.sin(turn),
    end: { x: Math.cos(turn), y: Math.sin(turn) * 0.75 },
  };
}

export interface Joint {
  from: number;
  to: number;
  branch: boolean;
}
export interface Tree {
  tiles: { x: number; y: number }[];
  joints: Joint[];
}

const SPACE = 13;
const angleOf = (degrees: number) => (degrees * Math.PI) / 180;

/**
 * A branched chain: a stem with a new chain on every `every`th ring, up and down by turns, and on
 * each of those one more where they are long enough.
 */
export function tree(every: number, stem = 24, branch = 7): Tree {
  const tiles: Tree['tiles'] = [];
  const joints: Joint[] = [];
  const grow = (
    from: number | null,
    at: { x: number; y: number },
    angle: number,
    count: number
  ) => {
    const step = { x: Math.cos(angleOf(angle)) * SPACE, y: -Math.sin(angleOf(angle)) * SPACE };
    const start = tiles.length;
    for (let index = 0; index < count; index += 1) {
      tiles.push({ x: at.x + step.x * index, y: at.y + step.y * index });
      if (index > 0) joints.push({ from: start + index - 1, to: start + index, branch: false });
      else if (from !== null) joints.push({ from, to: start, branch: true });
    }
    return start;
  };
  const stemAt = grow(null, { x: 0, y: 0 }, 0, stem);
  let side = 1;
  for (let on = Math.min(every, 4) - 1; on < stem - 2; on += every) {
    const angle = side * 62;
    const foot = tiles[stemAt + on];
    const offset = (degrees: number, base: { x: number; y: number }) => ({
      x: base.x + Math.cos(angleOf(degrees)) * SPACE,
      y: base.y - Math.sin(angleOf(degrees)) * SPACE,
    });
    const branchAt = grow(stemAt + on, offset(angle, foot), angle, branch);
    if (every < 10) {
      const holder = branchAt + 3;
      grow(holder, offset(0, tiles[holder]), 0, 3);
    }
    side = -side;
  }
  return { tiles, joints };
}
