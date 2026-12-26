/**
 * How the regions of electron density around a central atom arrange themselves, for the one
 * picture every shape is taught with: where the bonds and the lone pairs end up, and the way
 * there. The regions push each other apart until they are as far from each other as they get,
 * and lone pairs, which take more room, then press the bonds together (Efnafræði 2e, kafli 7,
 * m68742).
 *
 * The arrangement of each shape is `SHAPE_SITES` or a part of it. The way there is a picture
 * and no calculation of forces: every region turns from one side of the atom to its own place.
 */
import { WATER_ANGLE } from '../data/kanna';
import { SHAPE_SITES, type ShapeId, type Vec3 } from './dipoles';

export type RegionShapeId =
  | 'linear'
  | 'trigonal-planar'
  | 'bent-2'
  | 'tetrahedral'
  | 'trigonal-pyramidal'
  | 'bent-4'
  | 'trigonal-bipyramidal'
  | 'seesaw'
  | 't-shaped'
  | 'octahedral'
  | 'square-planar';

export interface AngleBetween {
  /** The two bonds, as places in `bonds`. */
  between: readonly [number, number];
  /** The angle as it is printed once the regions have come to rest. */
  size: string;
  /** How far to the right of its place the size stands, where a bond would run through it. */
  aside?: number;
}

export interface RegionShape {
  /** The arrangement of the regions, which sets how the drawing is turned. */
  view: ShapeId;
  /** The bonds' directions with every lone pair's push counted in. */
  bonds: readonly Vec3[];
  /** The same before the lone pairs press them together, where that is not the same. */
  unpressed?: readonly Vec3[];
  /** Where the lone pairs stand. Water's two are drawn in the page, as a formula shows them. */
  pairs: readonly Vec3[];
  /** The side of the atom the regions start on. */
  from: Vec3;
  angles: readonly AngleBetween[];
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v: Vec3): Vec3 => {
  const size = Math.sqrt(dot(v, v));
  return [v[0] / size, v[1] / size, v[2] / size];
};

/** The angle between two directions, in degrees. */
export function angleBetween(a: Vec3, b: Vec3): number {
  const cosine = Math.min(1, Math.max(-1, dot(unit(a), unit(b))));
  return (Math.acos(cosine) * 180) / Math.PI;
}

/** Two bonds in the page with this angle between them, opening downward. */
function bentAt(degrees: number): readonly Vec3[] {
  const half = radians(degrees / 2);
  return [
    [-Math.sin(half), -Math.cos(half), 0],
    [Math.sin(half), -Math.cos(half), 0],
  ];
}

/** A pyramid's three lower bonds with this angle between each two of them. */
function pyramidAt(degrees: number): readonly Vec3[] {
  const across = Math.sqrt((1 - Math.cos(radians(degrees))) / 1.5);
  const down = -Math.sqrt(1 - across * across);
  const side = Math.sqrt(3) / 2;
  return [
    [-across, down, 0],
    [across / 2, down, -across * side],
    [across / 2, down, across * side],
  ];
}

/** Two lone pairs over a bent molecule, drawn in the page. */
const EARS: readonly Vec3[] = [
  [-Math.sin(radians(42)), Math.cos(radians(42)), 0],
  [Math.sin(radians(42)), Math.cos(radians(42)), 0],
];

const UP: Vec3 = [0, 1, 0];
/** A side no region ends up opposite, so each has one way to its place. */
const CORNER: Vec3 = unit([0.55, 0.6, 0.58]);
const TETRAHEDRAL = 109.5;
/** SO₂'s angle is a little under 120°, and is drawn so. */
const UNDER_120 = 118;

const five = SHAPE_SITES['trigonal-bipyramidal'];
const six = SHAPE_SITES.octahedral;

/**
 * In the arrangement of five a lone pair stands in the middle plane; in that of six two stand
 * opposite each other. The angles of those two are the ideal ones, which is what the game
 * teaches: the measured ones are a little smaller.
 */
export const REGION_SHAPES: Record<RegionShapeId, RegionShape> = {
  linear: {
    view: 'linear',
    bonds: SHAPE_SITES.linear,
    pairs: [],
    from: UP,
    angles: [{ between: [0, 1], size: '180°' }],
  },
  'trigonal-planar': {
    view: 'trigonal-planar',
    bonds: SHAPE_SITES['trigonal-planar'],
    pairs: [],
    from: UP,
    angles: [{ between: [1, 2], size: '120°' }],
  },
  'bent-2': {
    view: 'bent',
    bonds: bentAt(UNDER_120),
    unpressed: bentAt(120),
    pairs: [UP],
    from: UP,
    angles: [{ between: [0, 1], size: '<120°' }],
  },
  tetrahedral: {
    view: 'tetrahedral',
    bonds: SHAPE_SITES.tetrahedral,
    pairs: [],
    from: UP,
    angles: [{ between: [0, 1], size: '109,5°' }],
  },
  'trigonal-pyramidal': {
    view: 'trigonal-pyramidal',
    bonds: pyramidAt(107),
    unpressed: pyramidAt(TETRAHEDRAL),
    pairs: [UP],
    from: UP,
    angles: [{ between: [0, 2], size: '107°' }],
  },
  'bent-4': {
    view: 'bent',
    bonds: bentAt(WATER_ANGLE),
    unpressed: bentAt(TETRAHEDRAL),
    pairs: EARS,
    from: UP,
    angles: [{ between: [0, 1], size: '104,5°' }],
  },
  'trigonal-bipyramidal': {
    view: 'trigonal-bipyramidal',
    bonds: five,
    pairs: [],
    from: CORNER,
    angles: [
      { between: [0, 2], size: '90°' },
      { between: [2, 4], size: '120°', aside: 9 },
    ],
  },
  seesaw: {
    view: 'trigonal-bipyramidal',
    bonds: [five[0], five[1], five[2], five[4]],
    pairs: [five[3]],
    from: CORNER,
    angles: [
      { between: [0, 2], size: '90°' },
      { between: [2, 3], size: '120°', aside: 9 },
    ],
  },
  't-shaped': {
    view: 'trigonal-bipyramidal',
    bonds: [five[0], five[1], five[2]],
    pairs: [five[3], five[4]],
    from: CORNER,
    angles: [{ between: [0, 2], size: '90°' }],
  },
  octahedral: {
    view: 'octahedral',
    bonds: six,
    pairs: [],
    from: CORNER,
    angles: [{ between: [0, 2], size: '90°' }],
  },
  'square-planar': {
    view: 'octahedral',
    bonds: [six[2], six[3], six[4], six[5]],
    pairs: [six[0], six[1]],
    from: CORNER,
    angles: [{ between: [1, 3], size: '90°' }],
  },
};

/** How many regions a shape has: its bonds and its lone pairs. */
export const regionCount = (shape: RegionShape) => shape.bonds.length + shape.pairs.length;

/** How long the regions take to spread, how long they rest and how long lone pairs press, in ms. */
const SPREAD_MS = 2200;
const REST_MS = 900;
const PRESS_MS = 1500;
/** The share of its way each region has already turned when the picture starts. */
const START = 0.35;
/** Five or six regions start further along, or their atoms would lie in one heap. */
const START_OF_MANY = 0.55;

export type Stage = 'spread' | 'press' | 'done';

export const runLength = (shape: RegionShape) =>
  shape.unpressed ? SPREAD_MS + REST_MS + PRESS_MS : SPREAD_MS;

/** The direction a share of the way from one to the other, along the shortest turn. */
function turned(from: Vec3, to: Vec3, share: number): Vec3 {
  const whole = radians(angleBetween(from, to));
  if (whole < 1e-6) return to;
  const [a, b] = [Math.sin((1 - share) * whole), Math.sin(share * whole)].map(
    (part) => part / Math.sin(whole)
  );
  return [a * from[0] + b * to[0], a * from[1] + b * to[1], a * from[2] + b * to[2]];
}

const eased = (t: number) => t * t * (3 - 2 * t);

export interface Moment {
  stage: Stage;
  bonds: readonly Vec3[];
  pairs: readonly Vec3[];
}

/** Where the regions are this long after the picture was set going. */
export function regionsAt(shape: RegionShape, elapsed: number): Moment {
  const { bonds, unpressed = bonds, pairs, from } = shape;
  if (elapsed >= runLength(shape)) return { stage: 'done', bonds, pairs };
  if (elapsed < SPREAD_MS) {
    const start = regionCount(shape) > 4 ? START_OF_MANY : START;
    const share = start + (1 - start) * eased(Math.max(elapsed, 0) / SPREAD_MS);
    const spread = (sites: readonly Vec3[]) => sites.map((site) => turned(from, site, share));
    return { stage: 'spread', bonds: spread(unpressed), pairs: spread(pairs) };
  }
  if (elapsed < SPREAD_MS + REST_MS) return { stage: 'spread', bonds: unpressed, pairs };
  const share = eased((elapsed - SPREAD_MS - REST_MS) / PRESS_MS);
  return {
    stage: 'press',
    bonds: unpressed.map((site, i) => turned(site, bonds[i], share)),
    pairs,
  };
}
