import { describe, expect, it } from 'vitest';

import { nameMolecule } from '@shared/engine/iupac';
import { neighbours, parseSmiles } from '@shared/engine/molecule';
import { closestPair, layoutMolecule } from '@shared/engine/moleculeLayout';
import { sameMolecule } from '@shared/engine/sameMolecule';

import { STRUCTURES } from '../data/structure-practice';
import {
  after,
  build,
  nameOf,
  PIECE_IDS,
  PIECES,
  room,
  sameStructure,
  type Structure,
} from '../utils/structure';

const chain = (size: number, more: Partial<Structure> = {}): Structure => ({
  kind: 'chain',
  size,
  double: [],
  pieces: [],
  ...more,
});
const ring = (size: number, more: Partial<Structure> = {}): Structure => ({
  ...chain(size, more),
  kind: 'ring',
});
/** The same structure counted from its other end. */
const turned = ({ kind, size, double, pieces }: Structure): Structure => ({
  kind,
  size,
  double: double.map((at) => (at === size ? size : size - at)),
  pieces: pieces.map(({ at, piece }) => ({ at: size + 1 - at, piece })),
});

describe('a structure as atoms and bonds', () => {
  it('joins its carbons in the order they are numbered', () => {
    for (const structure of STRUCTURES) {
      const { mol, carbons } = build(structure);
      expect(carbons).toHaveLength(structure.size);
      carbons.forEach((id, index) => {
        expect(mol.atoms[id].element).toBe('C');
        const next = after(structure, index + 1);
        if (next === null) return;
        const bond = neighbours(mol, id).find(({ atom }) => atom === carbons[next - 1])?.bond;
        expect(bond?.order).toBe(structure.double.includes(index + 1) ? 2 : 1);
      });
    }
  });
  it('closes a ring, with a double bond there too', () => {
    const { mol, carbons } = build(ring(5, { double: [5] }));
    expect(mol.rings).toEqual([carbons]);
    const closing = neighbours(mol, carbons[4]).find(({ atom }) => atom === carbons[0]);
    expect(closing?.bond.order).toBe(2);
  });
  it('counts the atoms of every piece', () => {
    for (const piece of PIECE_IDS) {
      const { mol, carbons } = build(chain(3, { pieces: [{ at: 1, piece }] }));
      // The carbons after the piece are the chain's own: a wrong count would put them in it.
      expect(carbons[2]).toBe(mol.atoms.length - 1);
    }
  });
  it('knows how many bonds a carbon has left', () => {
    const hung = chain(4, { double: [1], pieces: [{ at: 3, piece: 'oxo' }] });
    expect([1, 2, 3, 4].map((at) => room(hung, at))).toEqual([2, 1, 0, 3]);
    expect(room(ring(4), 1)).toBe(2);
    expect(room(ring(4, { double: [4] }), 1)).toBe(1);
    expect(PIECES.oxo.bonds).toBe(2);
  });
});

describe('the name of a structure', () => {
  it('is the naming engine’s', () => {
    for (const structure of STRUCTURES)
      expect(nameOf(structure)).toBe(nameMolecule(build(structure).mol).name);
  });
  it('is none where the rules have none, and nothing is thrown', () => {
    // An OH on the carbon of a double bond.
    expect(nameOf(chain(4, { double: [1], pieces: [{ at: 2, piece: 'hydroxy' }] }))).toBeNull();
  });
  it('reads a chain that runs on into a piece', () => {
    expect(nameOf(chain(4, { pieces: [{ at: 4, piece: 'etyl' }] }))).toBe('hexan');
  });
});

describe('whether two structures are one molecule', () => {
  it('does not depend on which end is counted from', () => {
    for (const structure of STRUCTURES)
      expect(sameStructure(turned(structure), structure)).toBe(true);
  });
  it('does not depend on what is the chain and what hangs on it', () => {
    const short = chain(4, {
      pieces: [
        { at: 4, piece: 'metyl' },
        { at: 2, piece: 'hydroxy' },
      ],
    });
    const long = chain(5, { pieces: [{ at: 4, piece: 'hydroxy' }] });
    expect(sameStructure(short, long)).toBe(true);
  });
  it('tells apart molecules with the same atoms', () => {
    const at = (place: number) => chain(6, { pieces: [{ at: place, piece: 'metyl' }] });
    expect(sameStructure(at(2), at(3))).toBe(false);
    expect(sameStructure(at(2), at(5))).toBe(true);
    // Both C₆H₁₂: a ring against a chain with a double bond.
    expect(sameStructure(ring(6), chain(6, { double: [1] }))).toBe(false);
    const alcohol = chain(4, { pieces: [{ at: 1, piece: 'hydroxy' }] });
    const ether = chain(3, { pieces: [{ at: 1, piece: 'metoxy' }] });
    expect(sameStructure(alcohol, ether)).toBe(false);
  });
  it('tells a double bond from a single one, and one element from another', () => {
    expect(sameMolecule(parseSmiles('CC=CC'), parseSmiles('C=CCC'))).toBe(false);
    expect(sameMolecule(parseSmiles('CCO'), parseSmiles('CCN'))).toBe(false);
    expect(sameMolecule(parseSmiles('CC(=O)O'), parseSmiles('OC(C)=O'))).toBe(true);
  });
  it('tells every molecule of the section from every other', () => {
    for (const [i, a] of STRUCTURES.entries())
      for (const [j, b] of STRUCTURES.entries()) expect(sameStructure(a, b)).toBe(i === j);
  });
});

it('draws every molecule of the section with a bond’s length between its atoms', () => {
  for (const structure of STRUCTURES) {
    const { mol } = build(structure);
    const layout = layoutMolecule(mol);
    expect(closestPair(mol, layout)).toBeGreaterThanOrEqual(44);
    // A phone of 360 px shows it without scrolling sideways.
    expect(layout.width).toBeLessThanOrEqual(312);
  }
});
