import { WATER_SITES } from '../data/kanna';
import { inSentence, type Molecule } from '../data/molecules';
import { SHAPE_SITES, type PolarMolecule, type ShapeId, type Vec3 } from '../utils/dipoles';
import { MULTIPLE_BONDS, parseFormula } from '../utils/vseprConverter';
import { MoleculeDrawing, type AngleMark } from './DipoleViews';

interface Layout {
  /** The arrangement of the electron regions, which sets how the drawing is turned. */
  shape: ShapeId;
  bonds: readonly Vec3[];
  /** Where the lone pairs stand, where that is not simply the side the bonds leave free. */
  pairs?: readonly Vec3[];
  /** The bonds each angle is marked between, and its size when the shape has more than one. */
  angles: readonly { between: [number, number]; size?: string; aside?: number }[];
}

const five = SHAPE_SITES['trigonal-bipyramidal'];
const six = SHAPE_SITES.octahedral;

/**
 * Each Stig 2 shape: the corners of the arrangement its bonds take, and the ones its lone pairs
 * take. In the arrangement of five a lone pair stands in the middle plane; in that of six two
 * stand opposite each other.
 */
const LAYOUTS: Record<string, Layout> = {
  linear: { shape: 'linear', bonds: SHAPE_SITES.linear, angles: [{ between: [0, 1] }] },
  bent: { shape: 'bent', bonds: WATER_SITES, angles: [{ between: [0, 1] }] },
  'trigonal-planar': {
    shape: 'trigonal-planar',
    bonds: SHAPE_SITES['trigonal-planar'],
    angles: [{ between: [1, 2] }],
  },
  'trigonal-pyramidal': {
    shape: 'trigonal-pyramidal',
    bonds: SHAPE_SITES['trigonal-pyramidal'],
    angles: [{ between: [0, 2] }],
  },
  tetrahedral: {
    shape: 'tetrahedral',
    bonds: SHAPE_SITES.tetrahedral,
    angles: [{ between: [0, 1] }],
  },
  'trigonal-bipyramidal': {
    shape: 'trigonal-bipyramidal',
    bonds: five,
    angles: [
      { between: [0, 2], size: '90°' },
      { between: [2, 4], size: '120°', aside: 9 },
    ],
  },
  seesaw: {
    shape: 'trigonal-bipyramidal',
    bonds: [five[0], five[1], five[2], five[4]],
    pairs: [five[3]],
    angles: [
      { between: [0, 2], size: '90°' },
      { between: [2, 3], size: '120°', aside: 9 },
    ],
  },
  't-shaped': {
    shape: 'trigonal-bipyramidal',
    bonds: [five[0], five[1], five[2]],
    pairs: [five[3], five[4]],
    angles: [{ between: [0, 2] }],
  },
  octahedral: { shape: 'octahedral', bonds: six, angles: [{ between: [0, 2] }] },
  'square-planar': {
    shape: 'octahedral',
    bonds: [six[2], six[3], six[4], six[5]],
    pairs: [six[0], six[1]],
    angles: [{ between: [1, 3] }],
  },
};

/** The molecule as its angle is drawn: the atoms on their corners and the angles marked. */
function drawingOf(molecule: Molecule, layout: Layout) {
  const { surrounding } = parseFormula(molecule.formula, molecule.centralAtom);
  const outer = surrounding.flatMap(({ symbol, count }) => Array<string>(count).fill(symbol));
  const drawn: PolarMolecule = {
    id: molecule.formula,
    formula: molecule.formula,
    shape: layout.shape,
    central: molecule.centralAtom,
    outer,
    lonePairs: molecule.lonePairs,
    bonds: MULTIPLE_BONDS[molecule.formula]?.map((type) => (type === 'double' ? 2 : 1)),
    ends: [molecule.centralAtom, outer[0]],
  };
  const angles: AngleMark[] = layout.angles.map(({ between, size, aside }) => ({
    between,
    aside,
    label: size ?? molecule.bondAngle,
  }));
  return { drawn, angles };
}

/**
 * The bond angle of a Stig 2 molecule, drawn: the atoms, the lone pairs and the angle between
 * the bonds. It prints the angle, so the level shows it only with the last verdict of the
 * angle step.
 */
export function AngleDiagram({ molecule }: { molecule: Molecule }) {
  const layout = LAYOUTS[molecule.correctGeometryId];
  if (!layout) throw new Error(`${molecule.formula}: no drawing for its shape`);
  const { drawn, angles } = drawingOf(molecule, layout);
  return (
    <div
      className="bg-indigo-50 p-4 rounded-xl border border-indigo-200 phone:p-3"
      data-angle-diagram={molecule.correctGeometryId}
    >
      <div className="font-bold text-indigo-800 mb-3 flex items-center gap-2 phone:mb-1">
        <span className="text-lg">📐</span> Tengihorn í {molecule.formula} (
        {inSentence(molecule.molecularGeometry)})
      </div>
      <div className="flex items-center justify-center rounded-lg bg-white py-2 phone:py-1">
        <MoleculeDrawing
          molecule={drawn}
          sites={layout.bonds}
          pairSites={layout.pairs}
          angle={angles}
          label={`${molecule.formula}: tengihornið er ${molecule.bondAngle}.`}
        />
      </div>
      {/* Square planar keeps its 90°: its two lone pairs sit opposite each other, and the
          drawing shows them. */}
      {molecule.lonePairs > 0 && molecule.correctGeometryId !== 'square-planar' && (
        <p className="mt-2 text-xs text-indigo-600 text-center phone:mt-1">
          Stök pör minnka hornið frá fullkominni röðun
        </p>
      )}
    </div>
  );
}
