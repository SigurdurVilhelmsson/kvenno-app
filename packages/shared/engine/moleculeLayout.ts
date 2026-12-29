/**
 * Where each carbon of a molecule stands in its drawing.
 *
 * The class's naming booklet draws molecules as lines and corners: every corner and every
 * line's end is a carbon, and the hydrogens are not shown. This lays a molecule out that
 * way from its atoms and bonds alone, so no practice stores a coordinate.
 *
 * **The drawing follows the order the molecule was written in** (`molecule.ts`). The atoms
 * outside brackets run across the picture as a zig-zag; a bracketed branch stands off its
 * atom into the widest free angle, and carries on as a zig-zag of its own. A ring is a
 * regular polygon. A carbon with a triple bond, or with two double bonds, is drawn straight, as
 * it is.
 *
 * So the person who writes a molecule chooses its picture: the same molecule written from
 * another end, or with another arm inside the brackets, bends differently. That is what
 * lets a practice draw a molecule whose longest chain is not the straight one.
 *
 * **Nothing here checks that a drawing is readable.** Two long branches can run into each
 * other. `closestPair` measures how near two carbons that are not bonded come, and the
 * data test holds every practice drawing to a full bond's length, which is also what keeps
 * two carbons' touch targets from overlapping.
 */

import { hydrogensOn, neighbours, type Molecule } from './molecule';

export interface Point {
  x: number;
  y: number;
}

export interface Layout {
  /** One point for each atom, by atom id. */
  points: Point[];
  /** The middle of each ring, by ring index. */
  centres: Point[];
  width: number;
  height: number;
}

/** The length of a bond in the drawing, in px: a carbon's touch target is this wide. */
export const BOND = 44;

/** Room round the outermost carbons, for their touch targets and number badges. */
export const MARGIN = 28;

/** The same two for a small drawing, which nobody presses. */
export const SMALL_BOND = 33;
export const SMALL_MARGIN = 20;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

const step = (from: Point, degrees: number, length: number): Point => ({
  x: from.x + length * Math.cos(radians(degrees)),
  y: from.y + length * Math.sin(radians(degrees)),
});

/** The direction from one point to another, in degrees, y growing downwards. */
const direction = (from: Point, to: Point) =>
  (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;

/** Which side of the line from `a` to `b` the point `c` lies on: positive, negative or 0. */
const side = (a: Point, b: Point, c: Point) =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

/** `count` directions spread evenly through the widest angle the `taken` ones leave free. */
function spread(taken: number[], count: number): number[] {
  const sorted = taken.map((angle) => ((angle % 360) + 360) % 360).sort((a, b) => a - b);
  let start = sorted[0];
  let widest = 0;
  sorted.forEach((angle, index) => {
    const next = index + 1 < sorted.length ? sorted[index + 1] : sorted[0] + 360;
    if (next - angle > widest + 1e-6) {
      widest = next - angle;
      start = angle;
    }
  });
  return Array.from({ length: count }, (_, k) => start + (widest * (k + 1)) / (count + 1));
}

export function layoutMolecule(mol: Molecule, bond = BOND, margin = MARGIN): Layout {
  const placed: (Point | null)[] = mol.atoms.map(() => null);
  const centres: Point[] = mol.rings.map(() => ({ x: 0, y: 0 }));
  const at = (id: number) => placed[id] as Point;

  const written: number[][] = mol.atoms.map(() => []);
  mol.writtenAfter.forEach((before, id) => {
    if (before !== null) written[before].push(id);
  });

  /** Set a whole ring down as a regular polygon, `first` standing at `angle` from its middle. */
  const placeRing = (ringIndex: number, centre: Point, first: number, angle: number) => {
    const ring = mol.rings[ringIndex];
    const radius = bond / (2 * Math.sin(Math.PI / ring.length));
    const offset = ring.indexOf(first);
    ring.forEach((_, k) => {
      const id = ring[(offset + k) % ring.length];
      placed[id] = step(centre, angle + (360 * k) / ring.length, radius);
    });
    centres[ringIndex] = centre;
  };

  /** Set `id` down one bond from `from` in a direction, and its whole ring with it. */
  const place = (id: number, from: number, degrees: number) => {
    const point = step(at(from), degrees, bond);
    const ringIndex = mol.ringOf[id];
    if (ringIndex === null) {
      placed[id] = point;
      return;
    }
    const radius = bond / (2 * Math.sin(Math.PI / mol.rings[ringIndex].length));
    placeRing(ringIndex, step(point, degrees, radius), id, degrees + 180);
  };

  /** How near a point comes to any carbon already set down, `skip` aside. */
  const room = (point: Point, skip: number) => {
    let nearest = Infinity;
    placed.forEach((other, id) => {
      if (other === null || id === skip) return;
      nearest = Math.min(nearest, Math.hypot(other.x - point.x, other.y - point.y));
    });
    return nearest;
  };

  /**
   * Carry a zig-zag on from `id`, whose one placed neighbour lies at `back`. Of the two
   * turns, take the one with more room round it. Where both have the same, turn away from
   * the atom before, so three bonds in a row never curl; with no atom before it, turn
   * towards the right of the picture.
   */
  const zigzag = (id: number, back: number): number => {
    const options = [back + 120, back - 120];
    const [first, second] = options.map((option) => room(step(at(id), option, bond), id));
    if (Math.abs(first - second) > 1) return first > second ? options[0] : options[1];
    const behind = neighbours(mol, id).find((next) => placed[next.atom] !== null);
    if (behind) {
      const earlier = neighbours(mol, behind.atom)
        .map((next) => next.atom)
        .filter((other) => other !== id && placed[other] !== null);
      // Lean away from where most of what stands behind lies.
      const lean = earlier.reduce(
        (sum, other) => sum + Math.sign(side(at(behind.atom), at(id), at(other))),
        0
      );
      if (lean !== 0) {
        const away = options.find(
          (option) => side(at(behind.atom), at(id), step(at(id), option, bond)) * lean < 0
        );
        if (away !== undefined) return away;
      }
    }
    const rightward = (option: number) => Math.cos(radians(option));
    return rightward(options[0]) >= rightward(options[1]) - 1e-6 ? options[0] : options[1];
  };

  const layoutFrom = (id: number) => {
    const children = written[id];
    const todo = children.filter((child) => placed[child] === null);
    if (todo.length > 0) {
      const taken = neighbours(mol, id)
        .filter((next) => placed[next.atom] !== null)
        .map((next) => direction(at(id), at(next.atom)));
      const orders = neighbours(mol, id).map((next) => next.bond.order);
      const straight = orders.includes(3) || orders.filter((order) => order === 2).length === 2;
      const onward = (back: number) => (straight ? back + 180 : zigzag(id, back));
      const chosen = new Map<number, number>();
      const main = todo.find((child) => !mol.branch[child]);
      const branches = todo.filter((child) => child !== main);
      if (taken.length >= 2) {
        // A ring's carbon: whatever leaves the ring shares the angle outside it.
        spread(taken, todo.length).forEach((degrees, k) => chosen.set(todo[k], degrees));
      } else {
        if (main !== undefined) {
          const degrees = taken.length === 0 ? -30 : onward(taken[0]);
          chosen.set(main, degrees);
          taken.push(degrees);
        }
        if (branches.length > 0) {
          const degrees =
            taken.length === 0
              ? branches.map((_, k) => -30 + (360 * k) / branches.length)
              : taken.length === 1 && branches.length === 1
                ? [onward(taken[0])]
                : spread(taken, branches.length);
          branches.forEach((child, k) => chosen.set(child, degrees[k]));
        }
      }
      // A ring set down for one child may hold another child already.
      for (const child of todo)
        if (placed[child] === null) place(child, id, chosen.get(child) as number);
    }
    const mainFirst = [...children].sort((a, b) => Number(mol.branch[a]) - Number(mol.branch[b]));
    for (const child of mainFirst) layoutFrom(child);
  };

  const firstRing = mol.ringOf[0];
  if (firstRing === null) placed[0] = { x: 0, y: 0 };
  else placeRing(firstRing, { x: 0, y: 0 }, 0, mol.rings[firstRing].length === 4 ? -135 : -90);
  layoutFrom(0);

  const points = placed.map((point, id) => {
    if (point === null) throw new Error(`"${mol.smiles}": atom ${id} was not placed`);
    return point;
  });
  const left = Math.min(...points.map((point) => point.x)) - margin;
  const top = Math.min(...points.map((point) => point.y)) - margin;
  const shift = (point: Point): Point => ({ x: point.x - left, y: point.y - top });
  const shifted = points.map(shift);
  return {
    points: shifted,
    centres: centres.map(shift),
    width: Math.max(...shifted.map((point) => point.x)) + margin,
    height: Math.max(...shifted.map((point) => point.y)) + margin,
  };
}

/** A hydrogen drawn in: the atom it is on, and where its letter stands. */
export interface HydrogenPoint {
  atom: number;
  point: Point;
}

/** How far a hydrogen's letter stands from the middle of its atom, in px. */
export const HYDROGEN_REACH = 30;

/** Room round a drawing whose hydrogens are drawn in, or may be. */
export const HYDROGEN_MARGIN = HYDROGEN_REACH + 9;

/**
 * Where the hydrogens a line drawing leaves out would stand: spread through the widest angle
 * each atom's bonds leave free. The hydrogen of an OH group turns to the side with more room,
 * since the two bonds of an oxygen do not lie on one line. A carbon bonded to four carbons
 * brings its neighbours' hydrogens too close together to read, so no such molecule is shown
 * this way.
 */
export function hydrogenPoints(
  mol: Molecule,
  layout: Layout,
  reach = HYDROGEN_REACH
): HydrogenPoint[] {
  const drawn: HydrogenPoint[] = [];
  const room = (point: Point, skip: number) =>
    Math.min(
      ...layout.points
        .filter((_, id) => id !== skip)
        .concat(drawn.map((each) => each.point))
        .map((other) => Math.hypot(other.x - point.x, other.y - point.y))
    );
  for (const { id, element } of mol.atoms) {
    const count = hydrogensOn(mol, id);
    if (count === 0) continue;
    const from = layout.points[id];
    const taken = neighbours(mol, id).map((next) => direction(from, layout.points[next.atom]));
    let angles: number[];
    if (taken.length === 0) angles = Array.from({ length: count }, (_, k) => (360 * k) / count);
    else if (element === 'O') {
      angles = [taken[0] + 120, taken[0] - 120]
        .sort((a, b) => room(step(from, b, reach), id) - room(step(from, a, reach), id))
        .slice(0, 1);
    } else angles = spread(taken, count);
    for (const angle of angles) drawn.push({ atom: id, point: step(from, angle, reach) });
  }
  return drawn;
}

/** The shortest distance between two carbons that are not bonded to each other. */
export function closestPair(mol: Molecule, layout: Layout): number {
  let closest = Infinity;
  for (let a = 0; a < mol.atoms.length; a++) {
    for (let b = a + 1; b < mol.atoms.length; b++) {
      if (neighbours(mol, a).some((next) => next.atom === b)) continue;
      const dx = layout.points[a].x - layout.points[b].x;
      const dy = layout.points[a].y - layout.points[b].y;
      closest = Math.min(closest, Math.hypot(dx, dy));
    }
  }
  return closest;
}
