/**
 * Where everything in a drawing of rings stands. A ring lies flat and is seen from the front and a
 * little above, so its near edge is lower on the page and drawn thick, and the groups on its
 * carbons stand straight up or down. The unit is a pixel of the drawing at its plain size.
 */

import type { FischerGroup } from '@shared/engine/fischer';

import type { Double, Ring } from './sugar';

export interface Point {
  x: number;
  y: number;
}
/** `turned` is the ring turned half round so that its left is on the right and its top below. */
export type Turn = 'plain' | 'turned';

const CORNERS: Record<number, readonly (readonly [number, number])[]> = {
  // From the carbon that was C=O, on the right, round the front. The oxygen comes last.
  6: [
    [52, 0],
    [26, 22],
    [-26, 22],
    [-52, 0],
    [-26, -22],
    [26, -22],
  ],
  5: [
    [46, -4],
    [24, 22],
    [-24, 22],
    [-46, -4],
    [0, -24],
  ],
};
/** How far a group stands from its carbon, up or down. */
export const REACH = 20;
/** From one ring to the next, across the oxygen between them. */
const GAP = 46;

export interface Corner extends Point {
  /** The carbon's number, or null for the ring's oxygen. */
  number: number | null;
  /** At the edge nearest the reader, where the ring is drawn thick. */
  near: boolean;
}
export interface Hanging {
  carbon: number;
  group: FischerGroup;
  /** Whether it stands up from the ring, as drawn. */
  up: boolean;
  from: Point;
  to: Point;
}
export interface PlacedRing {
  corners: Corner[];
  /** The groups that are drawn. A hydrogen is left out, as in the book. */
  groups: Hanging[];
}
export interface Link {
  /** The carbon of the second ring that the bond goes to. */
  to: number;
  /** From carbon to carbon by way of the oxygen, and the CH₂ where there is one. */
  points: Point[];
  oxygen: Point;
  /** Where the CH₂ of carbon 6 stands, when the bond goes to it. */
  methylene: Point | null;
}
export interface Drawing {
  rings: PlacedRing[];
  link: Link | null;
}

export function placeRing(ring: Ring, at: Point = { x: 0, y: 0 }, turn: Turn = 'plain') {
  const size = ring.carbons.length + 1;
  const flip = turn === 'turned' ? -1 : 1;
  const corners: Corner[] = CORNERS[size].map(([x, y], index) => ({
    x: at.x + x * flip,
    y: at.y + y,
    number: ring.carbons[index]?.number ?? null,
    near: y > 10,
  }));
  const groups: Hanging[] = ring.carbons.flatMap(({ number, up, down }, index) =>
    ([up, down] as const).flatMap((group, side) => {
      if (group === 'H') return [];
      const goesUp = (side === 0) === (turn === 'plain');
      const from = { x: corners[index].x, y: corners[index].y };
      return [
        {
          carbon: number,
          group,
          up: goesUp,
          from,
          to: { x: from.x, y: from.y + (goesUp ? -REACH : REACH) },
        },
      ];
    })
  );
  return { corners, groups } satisfies PlacedRing;
}

export const drawRing = (ring: Ring): Drawing => ({ rings: [placeRing(ring)], link: null });

/**
 * Two rings and the oxygen between them. The bond leaves the first ring the way its new OH
 * pointed and reaches the second the way that ring's own OH did, so the drawing shows α and β
 * with the rings themselves: side by side when both point the same way, a step apart when not.
 */
export function drawDouble({ rings: [first, second], to }: Double): Drawing {
  const one = placeRing(first);
  const start = first.carbons[0].number;
  const out = one.groups.find(({ carbon, group }) => carbon === start && group === 'OH')!;
  const oxygen = { x: out.from.x + GAP / 2, y: out.to.y };

  const turn: Turn = to === second.carbons[0].number ? 'turned' : 'plain';
  const loose = placeRing(second, undefined, turn);
  const ringCarbon = second.carbons.some(({ number }) => number === to);
  // Carbon 6 is not in the ring. It hangs on the last carbon that is.
  const holder = ringCarbon ? to : second.carbons[second.carbons.length - 1].number;
  const taken = loose.groups.find(
    ({ carbon, group }) => carbon === holder && group === (ringCarbon ? 'OH' : 'CH₂OH')
  );
  if (!taken) throw new Error(`Carbon ${to} has no OH to join at`);
  const reach = taken.to.y - taken.from.y;
  // The place of the carbon that holds the group, given where the oxygen is.
  const joint = ringCarbon
    ? { x: oxygen.x + GAP / 2, y: oxygen.y - reach }
    : { x: oxygen.x + GAP * 0.75, y: oxygen.y - reach };
  const two = placeRing(second, { x: joint.x - taken.from.x, y: joint.y - taken.from.y }, turn);
  const methylene = ringCarbon ? null : { x: joint.x, y: oxygen.y };

  const free = (ring: PlacedRing, carbon: number, group: FischerGroup): PlacedRing => ({
    ...ring,
    groups: ring.groups.filter((each) => !(each.carbon === carbon && each.group === group)),
  });
  return {
    rings: [free(one, start, 'OH'), free(two, holder, ringCarbon ? 'OH' : 'CH₂OH')],
    link: {
      to,
      points: [out.from, oxygen, ...(methylene ? [methylene] : []), joint],
      oxygen,
      methylene,
    },
  };
}
