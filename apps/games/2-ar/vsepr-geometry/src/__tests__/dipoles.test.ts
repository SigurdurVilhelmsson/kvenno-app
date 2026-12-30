import { describe, expect, it } from 'vitest';

import {
  CO2,
  H2O,
  LONG_BOND,
  SHORT_BOND,
  SKAUTUN_ITEMS,
  answerOf,
  NONPOLAR,
} from '../data/skautun';
import {
  SHAPE_SITES,
  bondDepth,
  bondMoments,
  endDirection,
  magnitude,
  netMoment,
  polarity,
  project,
  sitesOf,
  type PolarMolecule,
  type ShapeId,
  type Vec3,
} from '../utils/dipoles';

const byId = (id: string) => {
  const item = SKAUTUN_ITEMS.find((m) => m.id === id);
  if (!item) throw new Error(`No item ${id}`);
  return item;
};

const angleBetween = (a: Vec3, b: Vec3) =>
  (Math.acos((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (magnitude(a) * magnitude(b))) * 180) /
  Math.PI;

describe('the corners of each shape', () => {
  it('are unit vectors', () => {
    for (const sites of Object.values(SHAPE_SITES)) {
      for (const site of sites) expect(magnitude(site)).toBeCloseTo(1, 12);
    }
  });

  it('stand at the angles the shape is named for', () => {
    const [a, b] = SHAPE_SITES.linear;
    expect(angleBetween(a, b)).toBeCloseTo(180, 9);
    const planar = SHAPE_SITES['trigonal-planar'];
    expect(angleBetween(planar[0], planar[1])).toBeCloseTo(120, 9);
    expect(angleBetween(planar[1], planar[2])).toBeCloseTo(120, 9);
    const tetra = SHAPE_SITES.tetrahedral;
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        // 109,47°: the book rounds it to 109,5°.
        expect(angleBetween(tetra[i], tetra[j])).toBeCloseTo(109.47, 2);
      }
    }
    const [h1, h2] = SHAPE_SITES.bent;
    expect(angleBetween(h1, h2)).toBeCloseTo(109.47, 2);
    const pyramid = SHAPE_SITES['trigonal-pyramidal'];
    expect(angleBetween(pyramid[0], pyramid[1])).toBeCloseTo(109.47, 2);
    const bipyramid = SHAPE_SITES['trigonal-bipyramidal'];
    expect(angleBetween(bipyramid[0], bipyramid[1])).toBeCloseTo(180, 9);
    expect(angleBetween(bipyramid[0], bipyramid[2])).toBeCloseTo(90, 9);
    expect(angleBetween(bipyramid[2], bipyramid[3])).toBeCloseTo(120, 9);
    expect(angleBetween(bipyramid[3], bipyramid[4])).toBeCloseTo(120, 9);
    const octa = SHAPE_SITES.octahedral;
    expect(angleBetween(octa[0], octa[2])).toBeCloseTo(90, 9);
    expect(angleBetween(octa[4], octa[5])).toBeCloseTo(180, 9);
  });

  it('sum to zero in every shape that has no lone pair', () => {
    const symmetric: ShapeId[] = [
      'linear',
      'trigonal-planar',
      'tetrahedral',
      'trigonal-bipyramidal',
      'octahedral',
    ];
    for (const shape of symmetric) {
      const sum = SHAPE_SITES[shape].reduce<Vec3>(
        (s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]],
        [0, 0, 0]
      );
      expect(magnitude(sum), shape).toBeLessThan(1e-12);
    }
  });

  it('refuses a molecule whose atoms do not fill its shape', () => {
    const wrong: PolarMolecule = { ...CO2, outer: ['O', 'O', 'O'] };
    expect(() => sitesOf(wrong)).toThrow(/3 atoms on a shape of 2 corners/);
  });
});

describe('bond moments', () => {
  it('points at the more electronegative atom, with the difference as its size', () => {
    const [hf] = bondMoments(byId('hf'));
    expect(hf.toward).toBe('F');
    expect(hf.size).toBe(1.9);
    // H is written first and sits at the middle: the arrow runs out along the bond.
    expect(hf.vector).toEqual([1.9, 0, 0]);

    // In methane the carbon is the more electronegative, so each arrow points inward.
    for (const m of bondMoments(byId('ch4'))) {
      expect(m.toward).toBe('C');
      expect(m.size).toBe(0.4);
      expect(
        m.vector[0] * m.site[0] + m.vector[1] * m.site[1] + m.vector[2] * m.site[2]
      ).toBeCloseTo(-0.4, 12);
    }
  });

  it("gives the book's short and long arrow: C–H 0,4 and B–F 2,0", () => {
    expect(bondMoments(SHORT_BOND)[0].size).toBe(0.4);
    expect(bondMoments(LONG_BOND)[0].size).toBe(2);
    expect(bondMoments(LONG_BOND)[0].toward).toBe('F');
  });

  it('is nothing for two atoms that pull alike', () => {
    const h2: PolarMolecule = {
      id: 'h2',
      formula: 'H₂',
      shape: 'diatomic',
      central: 'H',
      outer: ['H'],
      lonePairs: 0,
      ends: ['H', 'H'],
    };
    const [bond] = bondMoments(h2);
    expect(bond.toward).toBeNull();
    expect(bond.size).toBe(0);
    expect(polarity(h2)).toEqual({ polar: false });
  });
});

describe("the molecule's sum, held to what the book says of each (m68742)", () => {
  // „… CO₂ … tvískautsvægi tengjanna … jafnast út … óskautuð“; „vatn … skautuð sameind“.
  it('koldíoxíð is óskautað and vatn is skautað, negative at the oxygen', () => {
    expect(polarity(CO2)).toEqual({ polar: false });
    expect(polarity(H2O)).toEqual({ polar: true, negativeEnd: 'O' });
  });

  // The book's verdict on each molecule the practice asks about.
  const BOOK: Record<string, string> = {
    hf: 'F',
    h2s: 'S',
    bf3: NONPOLAR,
    nh3: 'N',
    ch4: NONPOLAR,
    ch3cl: 'Cl',
    pf5: NONPOLAR,
    sf6: NONPOLAR,
  };

  it('covers every molecule asked, and no other', () => {
    expect(SKAUTUN_ITEMS.map((m) => m.id).sort()).toEqual(Object.keys(BOOK).sort());
  });

  it.each(Object.entries(BOOK))('%s: %s', (id, expected) => {
    expect(answerOf(byId(id))).toBe(expected);
  });

  it('adds methane and klórmetan as the book describes them', () => {
    expect(magnitude(netMoment(byId('ch4')))).toBeLessThan(1e-12);
    // „… vísa öll tvískautsvægi tengjanna í átt að Cl-enda sameindarinnar“: C–Cl 0,5 up the axis, and each
    // C–H 0,4 a third of the way along it, so 0,5 + 3 × 0,4 ÷ 3 = 0,9 straight at the chlorine.
    const [x, y, z] = netMoment(byId('ch3cl'));
    expect(x).toBeCloseTo(0, 12);
    expect(z).toBeCloseTo(0, 12);
    expect(y).toBeCloseTo(0.9, 12);
  });

  it('says which end by the atoms, not by the order they are listed in', () => {
    const turned: PolarMolecule = { ...H2O, ends: ['H', 'O'] };
    expect(polarity(turned)).toEqual({ polar: true, negativeEnd: 'O' });
    const chloro = byId('ch3cl');
    expect(polarity({ ...chloro, ends: ['H', 'Cl'] })).toEqual({ polar: true, negativeEnd: 'Cl' });
  });

  it("an end's direction runs from the other atoms to that end's", () => {
    const [, y] = endDirection(H2O, 'O');
    expect(y).toBeGreaterThan(0);
    expect(endDirection(H2O, 'H')[1]).toBeLessThan(0);
    expect(() => endDirection(H2O, 'N')).toThrow(/has no N/);
  });
});

describe('the picture', () => {
  it('keeps a sum of zero at zero: the arrows close on themselves on screen too', () => {
    for (const id of ['bf3', 'ch4', 'pf5', 'sf6']) {
      const molecule = byId(id);
      const end = bondMoments(molecule)
        .map((m) => project(molecule.shape, m.vector))
        .reduce((p, q) => ({ x: p.x + q.x, y: p.y + q.y }), { x: 0, y: 0 });
      expect(Math.hypot(end.x, end.y), id).toBeLessThan(1e-12);
    }
  });

  it('draws up as up: y grows down the screen', () => {
    expect(project('tetrahedral', [0, 1, 0])).toEqual({ x: 0, y: -1 });
    expect(project('linear', [1, 0, 0])).toEqual({ x: 1, y: -0 });
  });

  it('swings the bond toward the reader down and to the left, the one away up and right', () => {
    const front = project('octahedral', [0, 0, 1]);
    expect(front.x).toBeLessThan(0);
    expect(front.y).toBeGreaterThan(0);
    const back = project('octahedral', [0, 0, -1]);
    expect(back.x).toBeGreaterThan(0);
    expect(back.y).toBeLessThan(0);
  });

  it('sets no two atoms of a shape on one spot', () => {
    for (const [shape, sites] of Object.entries(SHAPE_SITES) as [ShapeId, readonly Vec3[]][]) {
      const points = [{ x: 0, y: 0 }, ...sites.map((s) => project(shape, s))];
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          const gap = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
          // Two atoms are drawn 0,4 of a bond wide at most.
          expect(gap, `${shape} ${i}-${j}`).toBeGreaterThan(0.45);
        }
      }
    }
  });

  it('marks a bond as wedge, dashes or line by its depth', () => {
    const [top, left, back, front] = SHAPE_SITES.tetrahedral;
    expect(bondDepth(top)).toBe('plane');
    expect(bondDepth(left)).toBe('plane');
    expect(bondDepth(back)).toBe('back');
    expect(bondDepth(front)).toBe('front');
    expect(SHAPE_SITES['trigonal-planar'].map(bondDepth)).toEqual(['plane', 'plane', 'plane']);
  });
});
