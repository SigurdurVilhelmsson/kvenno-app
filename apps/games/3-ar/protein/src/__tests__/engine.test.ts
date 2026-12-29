import { describe, expect, it } from 'vitest';

import {
  ALA,
  AMINOS,
  ARG,
  ASP,
  CYS,
  GLU,
  GLY,
  HIS,
  LYS,
  PHE,
  pIOf,
  SER,
  VAL,
} from '../data/aminos';
import {
  chargeAt,
  chargeAtSeven,
  chargeOf,
  formAt,
  holding,
  neutralAt,
  peptideMass,
} from '../engine/amino';
import { boxOf, canDraw, draw } from '../engine/drawing';
import { bend, facingWater, openSides, straight, type Chain } from '../engine/fold';

describe('charge and pH', () => {
  it('is half held where the pH is the pKa', () => {
    expect(holding(4, 4)).toBe(0.5);
    expect(holding(4, 3)).toBeCloseTo(10 / 11, 10);
  });

  /** OpenStax Organic Chemistry, table 26.1. */
  it.each([
    ['ala', 6.01],
    ['asn', 5.41],
    ['gln', 5.65],
    ['gly', 5.97],
    ['ile', 6.02],
    ['phe', 5.48],
    ['ser', 5.68],
    ['thr', 5.6],
    ['tyr', 5.66],
    ['val', 5.96],
    ['asp', 2.77],
    ['glu', 3.22],
    ['arg', 10.76],
    ['his', 7.59],
    ['lys', 9.74],
  ])('works out the pI that the book has for %s', (id, printed) => {
    const amino = AMINOS.find((each) => each.id === id)!;
    // The book has some a hundredth or so off the mean of their two pKa values.
    expect(Math.abs(neutralAt(amino) - printed)).toBeLessThan(0.12);
  });

  // The book's 5,07 counts the SH of the side chain, which the game leaves out and never asks about.
  it('has the pI of cysteine without its SH', () => {
    expect(neutralAt(CYS)).toBeCloseTo((1.96 + 10.28) / 2, 2);
  });

  it('covers every amino acid of the game', () => {
    expect(AMINOS).toHaveLength(16);
    expect(new Set(AMINOS.map(({ id }) => id)).size).toBe(16);
  });

  it('only falls as the pH rises', () => {
    for (const amino of AMINOS)
      for (let pH = 0; pH < 14; pH += 0.5)
        expect(chargeAt(amino, pH + 0.5)).toBeLessThan(chargeAt(amino, pH));
  });

  it('gives the form most molecules are in the whole charge nearest the mean', () => {
    expect(chargeOf(ALA, formAt(ALA, 1))).toBe(1);
    expect(chargeOf(ALA, formAt(ALA, 7))).toBe(0);
    expect(chargeOf(LYS, formAt(LYS, 1))).toBe(2);
    expect(chargeOf(LYS, formAt(LYS, 7))).toBe(1);
    expect(chargeOf(LYS, formAt(LYS, 13))).toBe(-1);
    expect(chargeOf(ASP, formAt(ASP, 1))).toBe(1);
    expect(chargeOf(ASP, formAt(ASP, 7))).toBe(-1);
    expect(chargeOf(ASP, formAt(ASP, 13))).toBe(-2);
    for (const amino of [ALA, ASP, LYS, GLU, ARG])
      expect(Math.abs(chargeOf(amino, formAt(amino, 7)) - chargeAt(amino, 7))).toBeLessThan(0.1);
  });

  it('is written to one decimal', () => {
    expect([ASP, ALA, LYS, HIS].map(pIOf)).toEqual([2.8, 6, 9.7, 7.6]);
  });
});

describe('peptides', () => {
  // On paper: 75 + 165 - 18, and 75 + 89 + 117 - 36.
  it('loses a water for every bond', () => {
    expect(peptideMass([75, 165])).toBe(222);
    expect(peptideMass([75, 89, 117])).toBe(245);
    expect(peptideMass([75])).toBe(75);
  });
  it('has the charge of its side chains at pH 7', () => {
    expect(chargeAtSeven([ALA, LYS, GLY])).toBe(1);
    expect(chargeAtSeven([ASP, GLU, LYS])).toBe(-1);
    expect(chargeAtSeven([ALA, SER])).toBe(0);
  });
});

describe('the drawing', () => {
  const texts = (drawing: ReturnType<typeof draw>) => drawing.letters.map(({ text }) => text);

  it('draws every amino acid but histidine, which is never shown', () => {
    expect(AMINOS.filter((amino) => !canDraw(amino))).toEqual([HIS]);
  });

  it('has one bond of each kind for an amino acid, and one peptide bond fewer', () => {
    const { bonds } = draw([ALA, PHE, SER]);
    const count = (stem: RegExp) => bonds.filter(({ id }) => stem.test(id)).length;
    expect(count(/^n-a\d/)).toBe(3);
    expect(count(/^a-c\d/)).toBe(3);
    expect(count(/^oxo\d/)).toBe(3);
    expect(count(/^peptid\d/)).toBe(2);
  });

  it('holds its protons as the form says', () => {
    expect(texts(draw([ALA], { form: formAt(ALA, 1) }))).toEqual(
      expect.arrayContaining(['H₃N⁺', 'OH'])
    );
    expect(texts(draw([ALA], { form: formAt(ALA, 12) }))).toEqual(
      expect.arrayContaining(['H₂N', 'O⁻'])
    );
    expect(texts(draw([LYS], { form: formAt(LYS, 13) }))).toContain('NH₂');
    expect(texts(draw([ASP], { form: formAt(ASP, 2) }))).toContain('COOH');
  });

  it('is the same molecule turned round', () => {
    const [plain, turned] = [draw([ALA, SER]), draw([ALA, SER], { turned: true })];
    const at = (drawing: typeof plain, id: string) =>
      drawing.letters.find((letter) => letter.id === id)!.at.x;
    expect(at(plain, 'n0')).toBeLessThan(at(plain, 'end'));
    expect(at(turned, 'n0')).toBeGreaterThan(at(turned, 'end'));
    expect(turned.bonds).toHaveLength(plain.bonds.length);
  });

  it('lets no letter stand on another', () => {
    for (const amino of AMINOS.filter(canDraw)) {
      const { letters } = draw([VAL, amino, VAL]);
      const boxes = letters.map((letter) => ({ id: letter.id, ...boxOf([letter]) }));
      for (const [index, a] of boxes.entries())
        for (const b of boxes.slice(index + 1)) {
          const apart =
            a.left + a.width - 3 <= b.left ||
            b.left + b.width - 3 <= a.left ||
            a.top + a.height <= b.top + 1 ||
            b.top + b.height <= a.top + 1;
          expect(apart, `${amino.id}: ${a.id} and ${b.id}`).toBe(true);
        }
    }
  });
});

describe('the model chain', () => {
  const beside = (a: Chain[number], b: Chain[number]) =>
    Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

  it('stays a chain, with no two beads in one place, however it is bent', () => {
    let chain = straight(8);
    for (let turn = 0; turn < 400; turn += 1) {
      chain = bend(chain, (turn * 5 + (turn % 7)) % 8);
      expect(new Set(chain.map(({ x, y }) => `${x},${y}`)).size).toBe(8);
      for (let index = 1; index < 8; index += 1)
        expect(beside(chain[index - 1], chain[index])).toBe(true);
    }
  });

  it('has nothing to turn at an end', () => {
    const chain = straight(4);
    expect(bend(chain, 0)).toBe(chain);
    expect(bend(chain, 3)).toBe(chain);
  });

  it('comes back to where it was after its three ways of lying', () => {
    const chain = straight(4);
    let next = chain;
    const seen = new Set<string>();
    for (let turn = 0; turn < 3; turn += 1) {
      next = bend(next, 1);
      seen.add(JSON.stringify(next));
    }
    expect(seen.size).toBe(3);
    expect(next).toEqual(chain);
  });

  it('counts the open sides of the beads water does not pull on', () => {
    const chain = straight(3);
    expect(openSides(chain, 0)).toHaveLength(3);
    expect(openSides(chain, 1)).toHaveLength(2);
    expect(facingWater(chain, [true, false, true])).toBe(6);
    expect(facingWater(chain, [false, true, false])).toBe(2);
  });
});
