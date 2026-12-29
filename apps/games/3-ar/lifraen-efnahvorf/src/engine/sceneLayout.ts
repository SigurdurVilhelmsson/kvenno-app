/**
 * Where the small things of a scene stand: lone pairs, charges, the hydrogens written beside a
 * letter, and the bow of a curved arrow. The scene gives each atom's place; everything here is
 * worked out from that, so an arrow that moves a pair redraws the picture by itself.
 */

import { atomOf, bondOf, chargeOf, type Arrow, type Scene, type SceneAtom } from './push';

export interface Point {
  x: number;
  y: number;
}

/** Letters are this tall, in px. */
export const LETTER = 17;
/** How far a lone pair stands from the middle of its atom. */
export const PAIR_REACH = 15;
/** How far an atom's charge stands from its middle. */
export const CHARGE_REACH = 21;
/** How far a drawn hydrogen's letter stands from the middle of its atom. */
export const HYDROGEN_REACH = 28;

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const turn = (degrees: number) => ((degrees % 360) + 360) % 360;

export const away = (from: Point, degrees: number, by: number): Point => ({
  x: from.x + by * Math.cos(radians(degrees)),
  y: from.y + by * Math.sin(radians(degrees)),
});

const towards = (from: Point, to: Point) =>
  turn((Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI);

/** The angle between two directions, 0 to 180. */
export const between = (a: number, b: number) => {
  const gap = Math.abs(turn(a) - turn(b));
  return Math.min(gap, 360 - gap);
};

/** The directions an atom's bonds and hydrogens take up. */
export function taken(scene: Scene, atom: SceneAtom): number[] {
  const bonds = scene.bonds
    .filter(({ a, b }) => a === atom.id || b === atom.id)
    .map(({ a, b }) => towards(atom, atomOf(scene, a === atom.id ? b : a)));
  if (atom.hydrogens === 0) return bonds;
  if (atom.drawn) return [...bonds, ...atom.drawn.map(turn)];
  return [...bonds, atom.side === 'left' ? 180 : 0];
}

/** The directions of an atom's lone pairs, as far from its bonds and each other as they go. */
export function pairAngles(scene: Scene, atom: SceneAtom): number[] {
  const { pairs } = atom;
  if (pairs === 0) return [];
  const filled = taken(scene, atom);
  if (filled.length <= 1) {
    const start = filled[0] ?? 90;
    const parts = pairs + filled.length;
    return Array.from({ length: pairs }, (_, k) =>
      turn(start + (360 * (k + filled.length)) / parts)
    );
  }
  const angles: number[] = [];
  for (let k = 0; k < pairs; k++) {
    let best = 0;
    let most = -1;
    for (let angle = 0; angle < 360; angle += 15) {
      const free = Math.min(...[...filled, ...angles].map((other) => between(angle, other)));
      if (free > most + 1e-6) {
        most = free;
        best = angle;
      }
    }
    angles.push(best);
  }
  return angles;
}

/** Where an atom's charge is written: the corner with most room, upper right if it is free. */
export function chargeAngle(scene: Scene, atom: SceneAtom): number {
  const written = atom.hydrogens > 0 && !atom.drawn;
  const beside = atom.side === 'left' ? [155, 205] : [335, 25];
  const filled = [...taken(scene, atom), ...pairAngles(scene, atom), ...(written ? beside : [])];
  const room = (corner: number) => Math.min(180, ...filled.map((other) => between(corner, other)));
  return [315, 225, 45, 135].reduce((best, corner) =>
    room(corner) > room(best) + 1 ? corner : best
  );
}

export interface DrawnArrow {
  start: Point;
  bend: Point;
  end: Point;
}

/** Points along an arrow, from its start to its head. */
export const alongArrow = ({ start, bend, end }: DrawnArrow): Point[] =>
  Array.from({ length: 9 }, (_, k) => {
    const t = k / 8;
    const part = (one: number, two: number, three: number) =>
      (1 - t) ** 2 * one + 2 * t * (1 - t) * two + t ** 2 * three;
    return { x: part(start.x, bend.x, end.x), y: part(start.y, bend.y, end.y) };
  });

/** How far an arrow's head stands from the middle of the atom it goes to. */
const HEAD_REACH = 14;

function drawArrow(scene: Scene, { from, to }: Arrow, before: readonly DrawnArrow[]): DrawnArrow {
  const target = atomOf(scene, to);
  const own = new Set([to]);
  let start: Point;
  if ('atom' in from) {
    const source = atomOf(scene, from.atom);
    own.add(source.id);
    const aim = towards(source, target);
    const off = (angle: number) => between(angle, aim) + (angle > 0 && angle < 180 ? 1 : 0);
    const angles = pairAngles(scene, source);
    const nearest = angles.length ? angles.reduce((a, b) => (off(b) < off(a) ? b : a)) : aim;
    start = away(source, nearest, PAIR_REACH + 5);
  } else {
    const { a, b } = bondOf(scene, from.bond);
    own.add(a).add(b);
    const [one, other] = [atomOf(scene, a), atomOf(scene, b)];
    start = { x: (one.x + other.x) / 2, y: (one.y + other.y) / 2 };
  }
  const length = Math.hypot(target.x - start.x, target.y - start.y) || 1;
  const across = { x: -(target.y - start.y) / length, y: (target.x - start.x) / length };
  // A short arrow, from a bond to its own atom, needs a deeper bow to be seen at all.
  const depth = length < 50 ? 34 : length * 0.38;
  const middle = { x: (start.x + target.x) / 2, y: (start.y + target.y) / 2 };
  const bends = [-1, 1]
    .map((sign) => ({
      x: middle.x + across.x * depth * sign,
      y: middle.y + across.y * depth * sign,
    }))
    .sort((one, other) => one.y - other.y);
  const crowd: Point[] = [
    ...scene.atoms.filter(({ id }) => !own.has(id)),
    ...scene.atoms.flatMap((atom) =>
      (atom.drawn ?? []).map((angle) => away(atom, angle, HYDROGEN_REACH))
    ),
    // An arrow from a bond is short enough for its bow to cover the charge it goes to.
    ...('bond' in from && chargeOf(scene, to) !== 0
      ? [away(target, chargeAngle(scene, target), CHARGE_REACH)]
      : []),
    ...before.flatMap(alongArrow),
  ];
  const room = (bend: Point) => {
    // The top of the bow is half way to the point it bends towards.
    const top = { x: (bend.x + middle.x) / 2, y: (bend.y + middle.y) / 2 };
    return Math.min(200, ...crowd.map(({ x, y }) => Math.hypot(x - top.x, y - top.y)));
  };
  const [up, down] = bends;
  const bend = room(down) > room(up) + 14 ? down : up;
  if ('atom' in from) {
    // Two pairs as near as each other: the one on the side the arrow bows to.
    const source = atomOf(scene, from.atom);
    const angles = pairAngles(scene, source);
    const aim = towards(source, bend);
    if (angles.length)
      start = away(
        source,
        angles.reduce((a, b) => (between(b, aim) < between(a, aim) ? b : a)),
        PAIR_REACH + 5
      );
  }
  // The head comes in between the target's lone pairs, not on top of one.
  const back = towards(target, bend);
  const pairs = pairAngles(scene, target);
  const turns = Array.from({ length: 19 }, (_, k) => (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 5);
  const clear = turns.find((by) => pairs.every((pair) => between(back + by, pair) >= 40)) ?? 0;
  return { start, bend, end: away(target, back + clear, HEAD_REACH) };
}

/**
 * The bows of the arrows: each from the lone pair nearest its target, or the middle of the
 * bond, to just outside the target's letter. Each bends upwards unless the other side keeps
 * well clear of more: other atoms, drawn hydrogens and the arrows before it.
 */
export const drawArrows = (scene: Scene, arrows: readonly Arrow[]): DrawnArrow[] =>
  arrows.reduce<DrawnArrow[]>((done, arrow) => [...done, drawArrow(scene, arrow, done)], []);

/** Where an atom's δ+ or δ− is written: its charge's corner, or the next one an arrow leaves clear. */
export function partialAngle(scene: Scene, atom: SceneAtom, drawn: readonly DrawnArrow[]): number {
  const first = chargeAngle(scene, atom);
  const path = drawn.flatMap(alongArrow);
  const clear = (corner: number) => {
    const { x, y } = away(atom, corner, CHARGE_REACH);
    return path.every((point) => Math.hypot(point.x - x, point.y - y) > 14);
  };
  const free = (corner: number) => taken(scene, atom).every((other) => between(corner, other) > 30);
  return [first, 315, 225, 45, 135].find((corner) => clear(corner) && free(corner)) ?? first;
}

/** The room a scene takes, with the letters, pairs and charges round its outermost atoms. */
export function boundsOf(scene: Scene): {
  left: number;
  top: number;
  width: number;
  height: number;
} {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const atom of scene.atoms) {
    const written = atom.hydrogens > 0 && !atom.drawn ? (atom.hydrogens > 1 ? 24 : 17) : 0;
    xs.push(atom.x - 23 - (atom.side === 'left' ? written : 0));
    xs.push(atom.x + 23 + (atom.side === 'left' ? 0 : written));
    ys.push(atom.y - 23, atom.y + 23);
    for (const angle of atom.drawn ?? []) {
      const { x, y } = away(atom, angle, HYDROGEN_REACH + 8);
      xs.push(x);
      ys.push(y);
    }
  }
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}
