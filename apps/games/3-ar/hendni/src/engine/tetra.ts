/**
 * Four groups on a carbon, each at a corner of a tetrahedron, seen from a little above.
 *
 * The corners stand still and are called places: `EFST`, left, right and `FREMST`. A molecule is
 * the list of its groups by place, so turning it moves the groups from place to place, and a
 * mirror that stands beside it exchanges left and right. Every turn a student makes is a third
 * of a circle about one bond, which brings each corner onto another. Twelve such positions exist.
 */

export type Point3 = readonly [number, number, number];

/** One group for each place, in the order of `PLACES`. */
export type Groups = readonly string[];

const LOW = -1 / 3;
const OUT = Math.sqrt(8) / 3;

/** Up, left, right, and towards the reader. The mirror's plane goes through the first and last. */
export const PLACES: readonly Point3[] = [
  [0, 1, 0],
  [-OUT * Math.sin(Math.PI / 3), LOW, -OUT / 2],
  [OUT * Math.sin(Math.PI / 3), LOW, -OUT / 2],
  [0, LOW, OUT],
];
export const PLACE_NAMES = ['Efst', 'Til vinstri', 'Til hægri', 'Fremst'] as const;

/** A point turned about an axis of length 1, by `angle` in radians. */
export function rotate([x, y, z]: Point3, [u, v, w]: Point3, angle: number): Point3 {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const along = (u * x + v * y + w * z) * (1 - cos);
  return [
    u * along + x * cos + (v * z - w * y) * sin,
    v * along + y * cos + (w * x - u * z) * sin,
    w * along + z * cos + (u * y - v * x) * sin,
  ];
}

export const THIRD = (2 * Math.PI) / 3;

/** A third of a turn about the bond to one place. */
export interface Turn {
  about: number;
}
/** Round the upright bond, as on a turntable. */
export const SNUA: Turn = { about: 0 };
/** Over on its side, about the bond to the left. */
export const VELTA: Turn = { about: 1 };

const nearest = (point: Point3): number => {
  const from = (place: Point3) => Math.hypot(...place.map((value, axis) => value - point[axis]));
  return PLACES.reduce((best, place, at) => (from(place) < from(PLACES[best]) ? at : best), 0);
};

export function turned(groups: Groups, { about }: Turn): string[] {
  const now = [...groups];
  PLACES.forEach((place, at) => {
    now[nearest(rotate(place, PLACES[about], THIRD))] = groups[at];
  });
  return now;
}

/** The molecule in a mirror that stands beside it. */
export const mirrored = ([up, left, right, front]: Groups): string[] => [up, right, left, front];

/** The twelve positions of a molecule, the one it stands in first. */
export function positions(groups: Groups): string[][] {
  // Positions are told apart by where the corners went, so alike groups do not hide any.
  const start = PLACES.map((_, at) => String(at));
  const found = [start];
  for (const at of found)
    for (const turn of [SNUA, VELTA]) {
      const next = turned(at, turn);
      if (!found.some((other) => other.join() === next.join())) found.push(next);
    }
  return found.map((corners) => corners.map((corner) => groups[Number(corner)]));
}

/** The places where two molecules hold the same group. */
export const matching = (one: Groups, other: Groups): boolean[] =>
  one.map((group, place) => group === other[place]);

export const matches = (one: Groups, other: Groups): number =>
  matching(one, other).filter(Boolean).length;

/** The position of `other` that has most groups in the places of `one`. */
export const bestPosition = (one: Groups, other: Groups): string[] =>
  positions(other).reduce((best, next) => (matches(one, next) > matches(one, best) ? next : best));

const SMALL = ['', '', '₂', '₃', '₄'];

/** The formula of a carbon with these four atoms on it: `CH₂BrCl`. */
export function formula(groups: Groups): string {
  const order = [...new Set(groups)].sort((a, b) =>
    a === 'H' ? -1 : b === 'H' ? 1 : a.localeCompare(b)
  );
  return `C${order
    .map((group) => `${group}${SMALL[groups.filter((other) => other === group).length]}`)
    .join('')}`;
}

/** How many different groups there are. */
export const kinds = (groups: Groups): number => new Set(groups).size;

const TILT = (25 * Math.PI) / 180;

/** Where a point is drawn, and how near it is: from a little above. */
export function seen([x, y, z]: Point3): { x: number; y: number; near: number } {
  return {
    x,
    y: -(y * Math.cos(TILT) - z * Math.sin(TILT)),
    near: z * Math.cos(TILT) + y * Math.sin(TILT),
  };
}

/** The molecule in words, for a screen reader. */
export const inWords = (groups: Groups): string =>
  `${formula(groups)}. ${groups.map((group, place) => `${PLACE_NAMES[place]} ${group}`).join(', ')}.`;
