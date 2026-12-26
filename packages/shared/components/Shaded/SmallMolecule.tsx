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
};

/** Drawn in order, so the last atom lies in front. */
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
  CH4: [
    { el: 'H', x: 0, y: -5.6 },
    { el: 'H', x: -5, y: 2.6 },
    { el: 'H', x: 5, y: 2.6 },
    { el: 'C', x: 0, y: 0 },
    { el: 'H', x: 0.6, y: 3.4 },
  ],
} satisfies Record<string, Atom[]>;

/** The formula in plain digits: `H2O2`. */
export type MoleculeName = keyof typeof SHAPES;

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
  return (
    <g
      transform={`translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}${scale !== 1 ? ` scale(${scale})` : ''}`}
    >
      {atoms.map((a, i) => (
        <circle key={i} cx={a.x} cy={a.y} r={SIZE[a.el]} fill={ball(ELEMENT_VISUALS[a.el].color)} />
      ))}
    </g>
  );
}
