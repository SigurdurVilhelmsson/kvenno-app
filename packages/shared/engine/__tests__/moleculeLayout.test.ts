import { describe, expect, it } from 'vitest';

import { hydrogensOn, parseSmiles } from '../molecule';
import {
  BOND,
  HYDROGEN_MARGIN,
  HYDROGEN_REACH,
  MARGIN,
  closestPair,
  hydrogenPoints,
  layoutMolecule,
} from '../moleculeLayout';

const draw = (smiles: string) => {
  const mol = parseSmiles(smiles);
  return { mol, layout: layoutMolecule(mol) };
};

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

/** Chains, rings, benzene, double and triple bonds, crowded carbons, rings on chains. */
const DRAWN = [
  'C',
  'CC',
  'CCCCCCCC',
  'CC(C)CCC',
  'CC(C)CCC(CC)CC',
  'CC(C)(C)CC(C)C',
  'CC(C)C(C)CCC',
  'C1CC1',
  'C1CCC1',
  'C1CCCC1',
  'C1CCCCC1',
  'CC1CCCCC1C',
  'CCC1CC(C)CC1',
  'CC1(C)CC(C)CCC1',
  'CC(C1CCC1)CCC',
  'CC=CC',
  'C=CC(C)CC(C)C',
  'CCC1=CC(C)CC(C)C1',
  'C#CCC',
  'CC#CC(C)(C)C',
  'C=C(CC)C#CC(C)CC',
  'Cc1ccccc1',
  'Cc1ccc(C)cc1',
  'CCCCc1cccc(CC)c1',
  'CC(c1ccccc1)CCC(CC)CCC',
  'C1CC1c1ccccc1',
];

describe('the drawing of a molecule', () => {
  it.each(DRAWN)('draws every bond of %s one bond long', (smiles) => {
    const { mol, layout } = draw(smiles);
    expect(layout.points).toHaveLength(mol.atoms.length);
    for (const bond of mol.bonds)
      expect(distance(layout.points[bond.a], layout.points[bond.b])).toBeCloseTo(BOND, 6);
  });

  it.each(DRAWN)('keeps the carbons of %s that are not bonded apart', (smiles) => {
    const { mol, layout } = draw(smiles);
    expect(closestPair(mol, layout)).toBeGreaterThan(BOND - 1e-6);
  });

  it.each(DRAWN)('leaves the margin round %s and no more', (smiles) => {
    const { layout } = draw(smiles);
    const xs = layout.points.map((point) => point.x);
    const ys = layout.points.map((point) => point.y);
    expect(Math.min(...xs)).toBeCloseTo(MARGIN, 6);
    expect(Math.min(...ys)).toBeCloseTo(MARGIN, 6);
    expect(Math.max(...xs)).toBeCloseTo(layout.width - MARGIN, 6);
    expect(Math.max(...ys)).toBeCloseTo(layout.height - MARGIN, 6);
  });

  it('draws a chain as a zig-zag that runs to the right', () => {
    const { layout } = draw('CCCCCCCC');
    const { points } = layout;
    for (let i = 1; i < points.length; i++) {
      expect(points[i].x).toBeGreaterThan(points[i - 1].x);
      // Up, down, up, down: every second carbon on one line.
      if (i >= 2) expect(points[i].y).toBeCloseTo(points[i - 2].y, 6);
    }
    expect(points[1].y).toBeLessThan(points[0].y);
    // Eight carbons across fit a phone's 328 px.
    expect(layout.width).toBeLessThanOrEqual(328);
  });

  it('draws the atoms outside the brackets as the line across, the bracketed ones off it', () => {
    // The same molecule written two ways: the chain that runs across differs.
    const across = draw('CC(C)CCC');
    const line = [0, 1, 3, 4, 5];
    for (let i = 1; i < line.length; i++)
      expect(across.layout.points[line[i]].x).toBeGreaterThan(across.layout.points[line[i - 1]].x);
    // The bracketed carbon stands straight off its atom.
    expect(across.layout.points[2].x).toBeCloseTo(across.layout.points[1].x, 6);

    const bent = draw('CCCC(C)C');
    expect(bent.layout.points[4].x).toBeCloseTo(bent.layout.points[3].x, 6);
    expect(bent.layout.width).toBeCloseTo(across.layout.width, 6);
  });

  it('draws a ring as a regular polygon round its middle', () => {
    for (const smiles of ['C1CC1', 'C1CCC1', 'C1CCCC1', 'C1CCCCC1', 'c1ccccc1']) {
      const { mol, layout } = draw(smiles);
      const radius = BOND / (2 * Math.sin(Math.PI / mol.atoms.length));
      for (const point of layout.points)
        expect(distance(point, layout.centres[0])).toBeCloseTo(radius, 6);
    }
  });

  it('points what hangs on a ring straight out from its middle', () => {
    const { mol, layout } = draw('CC1CCCCC1');
    const [methyl, ringAtom] = [layout.points[0], layout.points[1]];
    const centre = layout.centres[mol.ringOf[1] as number];
    // Middle, ring carbon and methyl lie on one line, the methyl outermost.
    expect(distance(centre, methyl)).toBeCloseTo(distance(centre, ringAtom) + BOND, 6);
  });

  it('draws the carbons of a triple bond in one straight line', () => {
    const { layout } = draw('CC#CC');
    const [a, b, c, d] = layout.points;
    expect(distance(a, d)).toBeCloseTo(3 * BOND, 6);
    expect(distance(a, c)).toBeCloseTo(2 * BOND, 6);
    expect(distance(b, d)).toBeCloseTo(2 * BOND, 6);
  });

  it('gives two side groups on one carbon a place each', () => {
    const { layout } = draw('CC(C)(C)CC');
    const [, , first, second] = layout.points;
    expect(distance(first, second)).toBeGreaterThan(BOND - 1e-6);
  });

  it('measures how near two carbons that are not bonded come', () => {
    // In a square the nearest pair that is not bonded is the diagonal.
    const { mol, layout } = draw('C1CCC1');
    expect(closestPair(mol, layout)).toBeCloseTo(BOND * Math.SQRT2, 6);
    // Two carbons alone are bonded, so nothing is measured.
    const two = draw('CC');
    expect(closestPair(two.mol, two.layout)).toBe(Infinity);
  });
});

describe('the hydrogens drawn in', () => {
  const withHydrogens = (smiles: string) => {
    const mol = parseSmiles(smiles);
    const layout = layoutMolecule(mol, BOND, HYDROGEN_MARGIN);
    return { mol, layout, points: hydrogenPoints(mol, layout) };
  };
  const MOLECULES = ['C=CC', 'C=C=C', 'CC(C)CC', 'CC(=O)O', 'CC(N)CO', 'C1CCCCC1C'];

  it('gives each atom the hydrogens it has', () => {
    for (const smiles of MOLECULES) {
      const { mol, points } = withHydrogens(smiles);
      for (const { id } of mol.atoms)
        expect(points.filter((each) => each.atom === id)).toHaveLength(hydrogensOn(mol, id));
    }
  });

  it('stands each one its reach from its atom, clear of every other atom and letter', () => {
    for (const smiles of MOLECULES) {
      const { layout, points } = withHydrogens(smiles);
      points.forEach(({ atom, point }, at) => {
        expect(distance(point, layout.points[atom])).toBeCloseTo(HYDROGEN_REACH, 6);
        layout.points.forEach((other, id) => {
          if (id !== atom) expect(distance(point, other), smiles).toBeGreaterThan(24);
        });
        points.slice(at + 1).forEach((other) =>
          // A letter is about 9 px across.
          expect(distance(point, other.point), smiles).toBeGreaterThan(14)
        );
      });
    }
  });

  it('stays inside the drawing', () => {
    for (const smiles of MOLECULES) {
      const { layout, points } = withHydrogens(smiles);
      for (const { point } of points) {
        expect(Math.min(point.x, point.y)).toBeGreaterThanOrEqual(8);
        expect(point.x).toBeLessThanOrEqual(layout.width - 8);
        expect(point.y).toBeLessThanOrEqual(layout.height - 8);
      }
    }
  });

  it('draws a carbon with two double bonds straight', () => {
    const { layout } = withHydrogens('C=C=C');
    const [a, , c] = layout.points;
    expect(distance(a, c)).toBeCloseTo(2 * BOND, 6);
  });
});
