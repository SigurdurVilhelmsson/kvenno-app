import { ELEMENT_VISUALS } from '../AnimatedMolecule/molecule.constants';
import { ball } from './shade';

/**
 * Small molecules as touching balls, for a flask that holds many of them. The angles are the
 * real ones flattened onto the page; the sizes are eased, so a hydrogen can still be seen.
 * The colours are those every game gives the elements (`ELEMENT_VISUALS`).
 */

interface Atom {
  el: string;
  x: number;
  y: number;
}

/** Radius in the molecule's own units, where an oxygen is 5. */
const SIZE: Record<string, number> = {
  H: 3.3,
  C: 5.4,
  N: 5.1,
  O: 5,
  F: 4.7,
  S: 6.4,
  Cl: 6.4,
  Br: 6.9,
  I: 7.6,
  P: 6.4,
  Si: 6.6,
  Ge: 7.1,
  Sn: 8,
  Ca: 7.8,
  Fe: 7.2,
  Cu: 7.2,
  Ag: 7.8,
};

/** An atom with four hydrogens round it, the fourth in front. */
const tetrahedron = (el: string, reach: number): Atom[] => [
  { el: 'H', x: 0, y: -reach },
  { el: 'H', x: -reach * 0.9, y: reach * 0.46 },
  { el: 'H', x: reach * 0.9, y: reach * 0.46 },
  { el, x: 0, y: 0 },
  { el: 'H', x: 0.6, y: reach * 0.6 },
];

/** Ammonia on a metal ion, its hydrogens on the side (`dx`, `dy`) that faces away from it. */
const ammine = (x: number, y: number, dx: number, dy: number): Atom[] => [
  { el: 'H', x: x + dx * 3 - dy * 4, y: y + dy * 3 + dx * 4 },
  { el: 'H', x: x + dx * 3 + dy * 4, y: y + dy * 3 - dx * 4 },
  { el: 'N', x, y },
  { el: 'H', x: x + dx * 4.4, y: y + dy * 4.4 },
];

/** Carbonate's three oxygens, flat round the carbon. */
const carbonate = (x: number): Atom[] => [
  { el: 'O', x, y: -6.8 },
  { el: 'O', x: x - 5.9, y: 3.6 },
  { el: 'O', x: x + 5.9, y: 3.6 },
  { el: 'C', x, y: 0 },
];

/** The acetate ion, methyl to the left. */
const ACETATE: Atom[] = [
  { el: 'H', x: -11.2, y: -2.8 },
  { el: 'H', x: -9.8, y: 5.4 },
  { el: 'O', x: 4.4, y: -6.8 },
  { el: 'O', x: 5.2, y: 4.8 },
  { el: 'C', x: 1, y: -0.8 },
  { el: 'C', x: -6.2, y: 0.8 },
  { el: 'H', x: -4.6, y: 5.8 },
];

/** Four oxygens round a phosphorus, the last in front. */
const PHOSPHATE: Atom[] = [
  { el: 'O', x: 0, y: -8 },
  { el: 'O', x: -7.6, y: 1.8 },
  { el: 'O', x: 7.6, y: 1.8 },
  { el: 'P', x: 0, y: 0 },
  { el: 'O', x: 0.4, y: 6.4 },
];

/** Drawn in order, so the last atom lies in front. An ion is listed without its charge. */
const SHAPES = {
  H2: [
    { el: 'H', x: -2.4, y: 0 },
    { el: 'H', x: 2.4, y: 0 },
  ],
  O2: [
    { el: 'O', x: -3.5, y: 0 },
    { el: 'O', x: 3.5, y: 0 },
  ],
  N2: [
    { el: 'N', x: -3.4, y: 0 },
    { el: 'N', x: 3.4, y: 0 },
  ],
  I2: [
    { el: 'I', x: -5.4, y: 0 },
    { el: 'I', x: 5.4, y: 0 },
  ],
  HI: [
    { el: 'H', x: -6.2, y: 0 },
    { el: 'I', x: 1.6, y: 0 },
  ],
  HF: [
    { el: 'H', x: -4.6, y: 0 },
    { el: 'F', x: 1.2, y: 0 },
  ],
  HCl: [
    { el: 'H', x: -5.6, y: 0 },
    { el: 'Cl', x: 1.4, y: 0 },
  ],
  H2O: [
    { el: 'H', x: -4.4, y: 3.2 },
    { el: 'H', x: 4.4, y: 3.2 },
    { el: 'O', x: 0, y: -0.6 },
  ],
  H2O2: [
    { el: 'H', x: -7, y: -4.6 },
    { el: 'O', x: -3.4, y: 0 },
    { el: 'O', x: 3.4, y: 0 },
    { el: 'H', x: 6.6, y: 4.8 },
  ],
  CO2: [
    { el: 'O', x: -6.6, y: 0 },
    { el: 'O', x: 6.6, y: 0 },
    { el: 'C', x: 0, y: 0 },
  ],
  CO: [
    { el: 'C', x: -3.4, y: 0 },
    { el: 'O', x: 3.4, y: 0 },
  ],
  NH3: [
    { el: 'H', x: -4.6, y: 2.4 },
    { el: 'H', x: 4.6, y: 2.4 },
    { el: 'N', x: 0, y: -0.8 },
    { el: 'H', x: 0, y: 4 },
  ],
  CH4: tetrahedron('C', 5.6),
  SiH4: tetrahedron('Si', 7),
  GeH4: tetrahedron('Ge', 7.5),
  SnH4: tetrahedron('Sn', 8.5),
  C2H5OH: [
    { el: 'H', x: -12.6, y: -0.4 },
    { el: 'H', x: -9.8, y: 7 },
    { el: 'H', x: -3, y: -7.6 },
    { el: 'H', x: 2.8, y: -7.4 },
    { el: 'H', x: 11.8, y: -0.6 },
    { el: 'O', x: 6.8, y: 1.8 },
    { el: 'C', x: -0.2, y: -2 },
    { el: 'C', x: -7.2, y: 1.8 },
    { el: 'H', x: -4.8, y: 6.4 },
  ],
  CH3OCH3: [
    { el: 'H', x: -12.6, y: -0.4 },
    { el: 'H', x: -9.8, y: 7 },
    { el: 'H', x: 12.6, y: -0.4 },
    { el: 'H', x: 9.8, y: 7 },
    { el: 'O', x: 0, y: -2 },
    { el: 'C', x: -7.2, y: 1.8 },
    { el: 'C', x: 7.2, y: 1.8 },
    { el: 'H', x: -4.8, y: 6.4 },
    { el: 'H', x: 4.8, y: 6.4 },
  ],
  Cl2: [
    { el: 'Cl', x: -4.6, y: 0 },
    { el: 'Cl', x: 4.6, y: 0 },
  ],
  NO: [
    { el: 'N', x: -3.4, y: 0 },
    { el: 'O', x: 3.4, y: 0 },
  ],
  NO2: [
    { el: 'O', x: -5.8, y: 2.6 },
    { el: 'O', x: 5.8, y: 2.6 },
    { el: 'N', x: 0, y: -1.2 },
  ],
  N2O4: [
    { el: 'O', x: -7.6, y: -5.4 },
    { el: 'O', x: -7.6, y: 5.4 },
    { el: 'O', x: 7.6, y: -5.4 },
    { el: 'O', x: 7.6, y: 5.4 },
    { el: 'N', x: -3.6, y: 0 },
    { el: 'N', x: 3.6, y: 0 },
  ],
  PCl3: [
    { el: 'Cl', x: -7.4, y: 2.4 },
    { el: 'Cl', x: 7.4, y: 2.4 },
    { el: 'P', x: 0, y: -2.2 },
    { el: 'Cl', x: 0, y: 6.4 },
  ],
  PCl5: [
    { el: 'Cl', x: -6.6, y: -4.6 },
    { el: 'Cl', x: 0, y: -9.4 },
    { el: 'Cl', x: 0, y: 9.4 },
    { el: 'Cl', x: 9, y: 0 },
    { el: 'P', x: 0, y: 0 },
    { el: 'Cl', x: -6, y: 4.4 },
  ],
  SO2: [
    { el: 'O', x: -6.6, y: 3.2 },
    { el: 'O', x: 6.6, y: 3.2 },
    { el: 'S', x: 0, y: -1.2 },
  ],
  SO3: [
    { el: 'O', x: 0, y: -7.4 },
    { el: 'O', x: -6.6, y: 3.9 },
    { el: 'O', x: 6.6, y: 3.9 },
    { el: 'S', x: 0, y: 0 },
  ],
  H2S: [
    { el: 'H', x: -5, y: 4 },
    { el: 'H', x: 5, y: 4 },
    { el: 'S', x: 0, y: -0.8 },
  ],
  CH3OH: [
    { el: 'H', x: -9, y: 1.4 },
    { el: 'H', x: -4, y: -6 },
    { el: 'H', x: 8.2, y: 1 },
    { el: 'O', x: 3.6, y: -1.4 },
    { el: 'C', x: -3.8, y: -0.2 },
    { el: 'H', x: -2.8, y: 5 },
  ],
  H2CO3: [{ el: 'H', x: -10.4, y: 1.6 }, { el: 'H', x: 10.4, y: 1.6 }, ...carbonate(0)],
  HCO3: [{ el: 'H', x: 10.4, y: 1.6 }, ...carbonate(0)],
  CH3COO: ACETATE,
  CH3COOH: [{ el: 'H', x: 9.8, y: 3.2 }, ...ACETATE],
  H3PO4: [
    { el: 'H', x: -12.2, y: 0.2 },
    { el: 'H', x: 12.2, y: 0.2 },
    ...PHOSPHATE,
    { el: 'H', x: 4.6, y: 9.4 },
  ],
  H2PO4: [{ el: 'H', x: -12.2, y: 0.2 }, { el: 'H', x: 12.2, y: 0.2 }, ...PHOSPHATE],
  OH: [
    { el: 'H', x: 4.4, y: 0 },
    { el: 'O', x: -0.8, y: 0 },
  ],
  H3O: [
    { el: 'H', x: -4.6, y: 2.4 },
    { el: 'H', x: 4.6, y: 2.4 },
    { el: 'O', x: 0, y: -0.8 },
    { el: 'H', x: 0, y: 4 },
  ],
  NH4: tetrahedron('N', 5.4),
  SCN: [
    { el: 'S', x: -6.6, y: 0 },
    { el: 'N', x: 6.4, y: 0 },
    { el: 'C', x: 0.2, y: 0 },
  ],
  FeSCN: [
    { el: 'Fe', x: -13, y: 0 },
    { el: 'S', x: 9, y: 0 },
    { el: 'N', x: -4.4, y: 0 },
    { el: 'C', x: 2, y: 0 },
  ],
  'Cu(NH3)4': [
    ...ammine(0, -10, 0, -1),
    ...ammine(-10, 0, -1, 0),
    ...ammine(10, 0, 1, 0),
    ...ammine(0, 10, 0, 1),
    { el: 'Cu', x: 0, y: 0 },
  ],
  CaCO3: [{ el: 'Ca', x: -12.6, y: 0 }, ...carbonate(3)],
  CaO: [
    { el: 'Ca', x: -5, y: 0 },
    { el: 'O', x: 5.6, y: 0 },
  ],
  AgCl: [
    { el: 'Ag', x: -5.8, y: 0 },
    { el: 'Cl', x: 5.8, y: 0 },
  ],
  H: [{ el: 'H', x: 0, y: 0 }],
  C: [{ el: 'C', x: 0, y: 0 }],
  Cl: [{ el: 'Cl', x: 0, y: 0 }],
  Fe: [{ el: 'Fe', x: 0, y: 0 }],
  Cu: [{ el: 'Cu', x: 0, y: 0 }],
  Ag: [{ el: 'Ag', x: 0, y: 0 }],
} satisfies Record<string, Atom[]>;

/** The formula in plain digits: `H2O2`. */
export type MoleculeName = keyof typeof SHAPES;

export const isMoleculeName = (name: string): name is MoleculeName => Object.hasOwn(SHAPES, name);

/** The elements of the atoms drawn, one entry for each atom. */
export const moleculeAtoms = (name: MoleculeName): string[] =>
  SHAPES[name].map((atom: Atom) => atom.el);

/** The box round an unturned molecule, in its own units, for a drawing that is cut to fit it. */
export function moleculeBox(name: MoleculeName): {
  left: number;
  top: number;
  width: number;
  height: number;
} {
  const atoms: Atom[] = SHAPES[name];
  const left = Math.min(...atoms.map((a) => a.x - SIZE[a.el]));
  const top = Math.min(...atoms.map((a) => a.y - SIZE[a.el]));
  return {
    left,
    top,
    width: Math.max(...atoms.map((a) => a.x + SIZE[a.el])) - left,
    height: Math.max(...atoms.map((a) => a.y + SIZE[a.el])) - top,
  };
}

export function SmallMolecule({
  name,
  x = 0,
  y = 0,
  turn = 0,
  scale = 1,
}: {
  name: MoleculeName;
  x?: number;
  y?: number;
  /** Degrees. */
  turn?: number;
  scale?: number;
}) {
  const atoms: Atom[] = SHAPES[name];
  // The atoms are moved round, and the group is not turned: a turned group would turn the light
  // on every ball with it.
  const cos = Math.cos((turn * Math.PI) / 180);
  const sin = Math.sin((turn * Math.PI) / 180);
  const round = (n: number) => Math.round(n * 100) / 100;
  return (
    <g transform={`translate(${x} ${y})${scale !== 1 ? ` scale(${scale})` : ''}`}>
      {atoms.map((a, i) => (
        <circle
          key={i}
          cx={round(a.x * cos - a.y * sin)}
          cy={round(a.x * sin + a.y * cos)}
          r={SIZE[a.el]}
          fill={ball(ELEMENT_VISUALS[a.el].color)}
        />
      ))}
    </g>
  );
}
