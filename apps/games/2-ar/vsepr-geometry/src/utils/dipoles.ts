/**
 * Whether a molecule is polar, worked out the way the book does it (Efnafræði 2e, kafli 7,
 * „Sameindabygging og skautun“, m68742, the section „Skautun sameinda og tvískautsvægi“):
 *
 * - a bond's moment is a vector along the bond, from the atom of lower electronegativity
 *   toward the atom of higher, and its length is in proportion to the difference;
 * - the molecule's tvískautsvægi is the sum of its bond moments in three dimensions; where the sum
 *   is zero the molecule is óskautuð.
 *
 * Nothing about a molecule's polarity is stored. A molecule is its formula's atoms set on the
 * corners of its shape; the arrows, their sum and which end is the negative one all follow from
 * that and from the book's table of electronegativities.
 *
 * **What this model leaves out, on purpose.** The book's rule draws an arrow's length from the
 * electronegativity difference alone, so the sizes here are that difference and not a measured
 * moment in debye, and a lone pair adds nothing of its own. That is enough for the question
 * asked, whether the arrows cancel and to which end they point if they do not, in every molecule
 * the book rules on. It is not enough to rank two polar molecules (NH₃ beside NF₃), which
 * nothing here does.
 */
import { electronegativity, electronegativityDifference } from '@shared/data/electronegativity';

export type Vec3 = readonly [number, number, number];

export type ShapeId =
  | 'diatomic'
  | 'linear'
  | 'bent'
  | 'trigonal-planar'
  | 'trigonal-pyramidal'
  | 'tetrahedral'
  | 'trigonal-bipyramidal'
  | 'octahedral';

const S3 = Math.sqrt(3) / 2;
/** How far the three lower corners of a tetrahedron stand from its axis. */
const R = Math.sqrt(8) / 3;
/** Half the angle between two corners of a tetrahedron, 109,5° ÷ 2. */
const HALF = Math.acos(-1 / 3) / 2;

/**
 * Where the bonded atoms of each shape sit, as unit vectors from the central atom: x to the
 * right, y up, z toward the reader. A shape with lone pairs lists only its bonds, at the corners
 * the electron regions leave them: a bent molecule's two bonds stand at the tetrahedron's angle,
 * a pyramid's three on the tetrahedron's lower corners. Real angles are a little smaller (104,5°
 * in water), which moves no arrow's direction and no sum's.
 */
export const SHAPE_SITES: Record<ShapeId, readonly Vec3[]> = {
  diatomic: [[1, 0, 0]],
  linear: [
    [-1, 0, 0],
    [1, 0, 0],
  ],
  bent: [
    [-Math.sin(HALF), -Math.cos(HALF), 0],
    [Math.sin(HALF), -Math.cos(HALF), 0],
  ],
  'trigonal-planar': [
    [0, 1, 0],
    [-S3, -0.5, 0],
    [S3, -0.5, 0],
  ],
  'trigonal-pyramidal': [
    [-R, -1 / 3, 0],
    [R / 2, -1 / 3, -R * S3],
    [R / 2, -1 / 3, R * S3],
  ],
  tetrahedral: [
    [0, 1, 0],
    [-R, -1 / 3, 0],
    [R / 2, -1 / 3, -R * S3],
    [R / 2, -1 / 3, R * S3],
  ],
  'trigonal-bipyramidal': [
    [0, 1, 0],
    [0, -1, 0],
    [1, 0, 0],
    [-0.5, 0, -S3],
    [-0.5, 0, S3],
  ],
  octahedral: [
    [0, 1, 0],
    [0, -1, 0],
    [-1, 0, 0],
    [1, 0, 0],
    [0, 0, -1],
    [0, 0, 1],
  ],
};

export interface PolarMolecule {
  id: string;
  /** As it is printed: `CH₃Cl`. */
  formula: string;
  shape: ShapeId;
  /** The atom the bonds meet at. In a molecule of two atoms, the one written first. */
  central: string;
  /** The atom on each corner of the shape, in the order of `SHAPE_SITES`. */
  outer: readonly string[];
  /** Lone pairs on the central atom. They are drawn, and are no part of the sum. */
  lonePairs: number;
  /**
   * How each bond is drawn, in the order of `outer`: 2 for a double bond. Single where left
   * out. The order of a bond is drawn only; a bond moment is its atoms' difference whatever it is.
   */
  bonds?: readonly number[];
  /**
   * The two ends a student may name as the negative one, each an element of the molecule:
   * `['O', 'H']` for water. The central atom of CH₃Cl is no end, so it is not listed there.
   */
  ends: readonly [string, string];
}

export interface BondMoment {
  /** The atom at the far end of the bond. */
  atom: string;
  /** Where that atom sits. */
  site: Vec3;
  /** The electronegativity difference, to the table's one decimal: the arrow's length. */
  size: number;
  /** The atom the arrow points at, the more electronegative of the two; null for an equal pair. */
  toward: string | null;
  /** The moment itself: `size` along the bond, toward `toward`. */
  vector: Vec3;
}

const scale = ([x, y, z]: Vec3, k: number): Vec3 => [x * k, y * k, z * k];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const magnitude = (v: Vec3): number => Math.sqrt(dot(v, v));
const ORIGIN: Vec3 = [0, 0, 0];

/** The corners of a molecule's shape, checked against its atoms. */
export function sitesOf(molecule: PolarMolecule): readonly Vec3[] {
  const sites = SHAPE_SITES[molecule.shape];
  if (sites.length !== molecule.outer.length) {
    throw new Error(
      `${molecule.formula}: ${molecule.outer.length} atoms on a shape of ${sites.length} corners`
    );
  }
  return sites;
}

/** One bond moment for each bond, in the order of the molecule's atoms. */
export function bondMoments(molecule: PolarMolecule): BondMoment[] {
  const sites = sitesOf(molecule);
  const centre = electronegativity(molecule.central);
  return molecule.outer.map((atom, i) => {
    const size = electronegativityDifference(molecule.central, atom);
    const pull = electronegativity(atom);
    const sign = Math.sign(pull - centre);
    return {
      atom,
      site: sites[i],
      size,
      toward: sign === 0 ? null : sign > 0 ? atom : molecule.central,
      vector: scale(sites[i], sign * size),
    };
  });
}

/** The molecule's tvískautsvægi in this model: the sum of its bond moments. */
export function netMoment(molecule: PolarMolecule): Vec3 {
  return bondMoments(molecule)
    .map((m) => m.vector)
    .reduce(add, ORIGIN);
}

/**
 * A sum this small is zero. The arrows are one-decimal numbers on corners whose coordinates are
 * square roots, so a sum that cancels comes out near 1e-16 and one that does not is 0,1 at least.
 */
const ZERO = 1e-9;

export type Polarity = { polar: false } | { polar: true; negativeEnd: string };

/** Where the atoms of one element sit, the central atom at the middle. */
function positionsOf(molecule: PolarMolecule, element: string): Vec3[] {
  const sites = sitesOf(molecule);
  const found = molecule.outer.flatMap((atom, i) => (atom === element ? [sites[i]] : []));
  return molecule.central === element ? [ORIGIN, ...found] : found;
}

const centroid = (points: Vec3[]): Vec3 => scale(points.reduce(add, ORIGIN), 1 / points.length);

/**
 * The direction of one end of the molecule: from the middle of its other atoms to the middle of
 * that end's atoms.
 */
export function endDirection(molecule: PolarMolecule, end: string): Vec3 {
  const own = positionsOf(molecule, end);
  if (own.length === 0) throw new Error(`${molecule.formula} has no ${end}`);
  const elements = new Set([molecule.central, ...molecule.outer]);
  elements.delete(end);
  const others = [...elements].flatMap((element) => positionsOf(molecule, element));
  if (others.length === 0) throw new Error(`${molecule.formula} is ${end} alone`);
  return add(centroid(own), scale(centroid(others), -1));
}

/**
 * Whether the molecule is polar, and which of its two ends is the negative one: the end the sum
 * of the bond moments points at.
 */
export function polarity(molecule: PolarMolecule): Polarity {
  const net = netMoment(molecule);
  if (magnitude(net) < ZERO) return { polar: false };
  const [first, second] = molecule.ends.map((end) => dot(net, endDirection(molecule, end)));
  if (Math.abs(first - second) < ZERO) {
    throw new Error(`${molecule.formula}: the sum points at neither of its ends`);
  }
  return { polar: true, negativeEnd: molecule.ends[first > second ? 0 : 1] };
}

/** How the picture is tilted: the screen's x and y each take a share of the depth. */
interface View {
  dx: number;
  dy: number;
}

/**
 * Flat shapes are drawn in the page. The others are drawn as textbooks draw them, with the bond
 * toward the reader swung down and to the left and the one away swung up and to the right, so a
 * tetrahedron's wedge and dashes fan out below its right side. That is a slanted view and no
 * camera's, and it is chosen for one property: it is linear, so arrows that sum to zero in the
 * molecule close on themselves in the picture too.
 */
const FLAT: View = { dx: 0, dy: 0 };
const SLANTED: View = { dx: -0.3, dy: -0.35 };
const SHAPE_VIEW: Record<ShapeId, View> = {
  diatomic: FLAT,
  linear: FLAT,
  bent: FLAT,
  'trigonal-planar': FLAT,
  'trigonal-pyramidal': SLANTED,
  tetrahedral: SLANTED,
  // The two bonds out of the page open like a fan to one side of the axis, as PF₅ is drawn.
  'trigonal-bipyramidal': { dx: -0.15, dy: -0.6 },
  // Steeper, so the bonds toward and away from the reader stay long enough to carry an arrow.
  octahedral: { dx: -0.45, dy: -0.5 },
};

export interface Point {
  /** To the right. */
  x: number;
  /** Down, as on a screen. */
  y: number;
}

/** A point or an arrow of the molecule as the picture shows it, in bond lengths. */
export function project(shape: ShapeId, [x, y, z]: Vec3): Point {
  const { dx, dy } = SHAPE_VIEW[shape];
  return { x: x + dx * z, y: -(y + dy * z) };
}

/** How a bond is drawn: in the page, toward the reader (a wedge) or away (dashes). */
export function bondDepth(site: Vec3): 'plane' | 'front' | 'back' {
  if (site[2] > 0.3) return 'front';
  return site[2] < -0.3 ? 'back' : 'plane';
}
