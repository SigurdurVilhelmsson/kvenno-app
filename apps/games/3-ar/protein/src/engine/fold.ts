/**
 * A chain of beads on a square lattice, folded one bead at a time. It is the smallest model that
 * folds for the reason a protein does: only the beads water does not pull on are counted, by how
 * many of their sides face water.
 */

export interface Place {
  x: number;
  y: number;
}
export type Chain = readonly Place[];

/** `true` for a bead that water does not pull on. */
export type Beads = readonly boolean[];

export const straight = (length: number): Chain => Array.from({ length }, (_, x) => ({ x, y: 0 }));

const key = ({ x, y }: Place) => `${x},${y}`;
const SIDES: Chain = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

/** No two beads stand in one place. */
const isFree = (chain: Chain) => new Set(chain.map(key)).size === chain.length;

/** A quarter turn to the left about a point, on a page where y runs down. */
const turned = ({ x, y }: Place, about: Place): Place => ({
  x: about.x + (y - about.y),
  y: about.y - (x - about.x),
});

/** The shorter side of the chain turned a quarter about a bead, so most of the drawing stands still. */
function quarter(chain: Chain, bead: number): Chain {
  const head = bead < chain.length / 2;
  return chain.map((place, index) =>
    (head ? index < bead : index > bead) ? turned(place, chain[bead]) : place
  );
}

const doublesBack = (chain: Chain, bead: number) =>
  chain[bead - 1].x === chain[bead + 1].x && chain[bead - 1].y === chain[bead + 1].y;

/**
 * The next way the chain can lie at a bead: a quarter turn at a time, past the ways that would put
 * two beads in one place. It comes back as it is where there is no other way. An end bead has
 * nothing to turn.
 */
export function bend(chain: Chain, bead: number): Chain {
  if (bead <= 0 || bead >= chain.length - 1) return chain;
  let next = chain;
  for (let turn = 0; turn < 3; turn += 1) {
    next = quarter(next, bead);
    if (doublesBack(next, bead)) next = quarter(next, bead);
    if (isFree(next)) return next;
  }
  return chain;
}

/** The empty places beside a bead: its sides that face what is around the chain. */
export function openSides(chain: Chain, bead: number): Place[] {
  const taken = new Set(chain.map(key));
  return SIDES.map((side) => ({ x: chain[bead].x + side.x, y: chain[bead].y + side.y })).filter(
    (place) => !taken.has(key(place))
  );
}

/** How many sides of the beads water does not pull on face water. */
export const facingWater = (chain: Chain, beads: Beads): number =>
  beads.reduce((sum, avoids, index) => sum + (avoids ? openSides(chain, index).length : 0), 0);
