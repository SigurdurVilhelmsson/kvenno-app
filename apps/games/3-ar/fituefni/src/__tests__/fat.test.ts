import { describe, expect, it } from 'vitest';

import * as acids from '../data/acids';
import { all, bentChain, chainAsV, flatChain, type Point } from '../engine/chain';
import {
  acidFormula,
  fatFormula,
  hydrogenFor,
  kindOf,
  omegaOf,
  type FattyAcid,
} from '../engine/fat';

const ACIDS = Object.values(acids).filter(
  (each): each is FattyAcid => typeof each === 'object' && 'carbons' in each
);
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

describe('a fatty acid', () => {
  // Formulas, kinds and omega numbers by hand, from the names.
  it.each([
    [acids.LAURIC, 'C₁₂H₂₄O₂', 'mettuð', null],
    [acids.STEARIC, 'C₁₈H₃₆O₂', 'mettuð', null],
    [acids.PALMITOLEIC, 'C₁₆H₃₀O₂', 'einómettuð', 7],
    [acids.OLEIC, 'C₁₈H₃₄O₂', 'einómettuð', 9],
    [acids.LINOLEIC, 'C₁₈H₃₂O₂', 'fjölómettuð', 6],
    [acids.ALPHA_LINOLENIC, 'C₁₈H₃₀O₂', 'fjölómettuð', 3],
    [acids.GAMMA_LINOLENIC, 'C₁₈H₃₀O₂', 'fjölómettuð', 6],
    [acids.ARACHIDONIC, 'C₂₀H₃₂O₂', 'fjölómettuð', 6],
  ] as const)('$name', (acid, formula, kind, omega) => {
    expect(acidFormula(acid)).toBe(formula);
    expect(kindOf(acid)).toBe(kind);
    expect(omegaOf(acid)).toBe(omega);
  });

  it('melts higher as it grows longer, and lower with each of its first two double bonds', () => {
    const { LAURIC, MYRISTIC, PALMITIC, STEARIC, ARACHIDIC } = acids;
    const straight = [LAURIC, MYRISTIC, PALMITIC, STEARIC, ARACHIDIC].map(({ melts }) => melts!);
    expect([...straight].sort((a, b) => a - b)).toEqual(straight);
    expect(acids.STEARIC.melts!).toBeGreaterThan(acids.TRANS_OLEIC.melts!);
    expect(acids.TRANS_OLEIC.melts!).toBeGreaterThan(acids.OLEIC.melts!);
    expect(acids.OLEIC.melts!).toBeGreaterThan(acids.LINOLEIC.melts!);
  });
});

describe('a fat', () => {
  it('is glycerol and three acids less three waters', () => {
    expect(fatFormula(acids.TRIOLEIN)).toBe('C₅₇H₁₀₄O₆');
    expect(fatFormula(acids.TRILAURIN)).toBe('C₃₉H₇₄O₆');
    expect(fatFormula(acids.TRIPALMITIN)).toBe('C₅₁H₉₈O₆');
  });
  it('takes up one H₂ for each C=C', () => {
    expect(hydrogenFor(acids.TRIPALMITIN)).toBe(0);
    expect(hydrogenFor(acids.TRIOLEIN)).toBe(3);
    expect(hydrogenFor([acids.LINOLEIC, acids.STEARIC, acids.OLEIC])).toBe(3);
  });
});

describe('a drawn chain', () => {
  it.each(ACIDS.map((acid) => [acid.name, acid] as const))(
    '%s has bonds of one length, and no two atoms on top of each other',
    (_, acid) => {
      const drawn = bentChain(acid);
      expect(drawn.carbons).toHaveLength(acid.carbons);
      for (const carbons of [drawn.carbons, flatChain(acid)]) {
        for (let at = 1; at < carbons.length; at += 1)
          expect(apart(carbons[at], carbons[at - 1])).toBeCloseTo(1, 1);
      }
      const points = all(drawn);
      points.forEach((point, i) =>
        points.slice(i + 1).forEach((next) => expect(apart(point, next)).toBeGreaterThan(0.8))
      );
    }
  );

  it('bends at a cis bond and not at a trans one', () => {
    const reach = (acid: FattyAcid) => {
      const { carbons } = bentChain(acid);
      return apart(carbons[0], carbons.at(-1)!);
    };
    expect(reach(acids.TRANS_OLEIC)).toBeGreaterThan(0.97 * reach(acids.STEARIC));
    expect(reach(acids.OLEIC)).toBeLessThan(0.95 * reach(acids.STEARIC));
    expect(reach(acids.LINOLEIC)).toBeLessThan(reach(acids.OLEIC));
    expect(chainAsV(acids.OLEIC)).not.toEqual(chainAsV(acids.STEARIC));
  });
});
