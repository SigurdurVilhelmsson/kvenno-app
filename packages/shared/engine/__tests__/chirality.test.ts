import { describe, expect, it } from 'vitest';

import { centresOf, groupsAt, isCentre, kindsAt, relationOfPlaces } from '../chirality';
import { parseSmiles } from '../molecule';
import { sameMolecule } from '../sameMolecule';

const texts = (smiles: string, carbon: number) =>
  groupsAt(parseSmiles(smiles), carbon)
    .map(({ text }) => text)
    .sort();

describe('sameMolecule', () => {
  it('knows one molecule however it is written', () => {
    expect(sameMolecule(parseSmiles('CCC(C)C'), parseSmiles('CC(C)CC'))).toBe(true);
    expect(sameMolecule(parseSmiles('CC1CCCCC1'), parseSmiles('C1CCCCC1C'))).toBe(true);
  });
  it('tells isomers apart', () => {
    expect(sameMolecule(parseSmiles('CCCO'), parseSmiles('CC(O)C'))).toBe(false);
    expect(sameMolecule(parseSmiles('C=CCC'), parseSmiles('CC=CC'))).toBe(false);
  });
});

describe('the groups on a carbon', () => {
  it('writes each of the four as it is read', () => {
    expect(texts('CC(O)CC', 1)).toEqual(['CH₂CH₃', 'CH₃', 'H', 'OH'].sort());
    expect(texts('OC(=O)C(N)C', 3)).toEqual(['COOH', 'NH₂', 'CH₃', 'H'].sort());
    expect(texts('O=CC(O)CO', 2)).toEqual(['CHO', 'OH', 'CH₂OH', 'H'].sort());
    expect(texts('CC(=O)C(C)C=C', 3)).toEqual(['COCH₃', 'CH₃', 'CH=CH₂', 'H'].sort());
    expect(texts('CC(C)C(C)O', 3)).toEqual(['CH(CH₃)₂', 'CH₃', 'H', 'OH'].sort());
  });

  it('writes the two ways round a ring, each from the carbon', () => {
    expect(texts('CC1CCCC(=O)C1', 1)).toEqual(
      ['CH₃', 'H', 'CH₂–CH₂–CH₂–CO–CH₂', 'CH₂–CO–CH₂–CH₂–CH₂'].sort()
    );
  });

  it('counts how many of them differ', () => {
    const count = (smiles: string, carbon: number) => kindsAt(parseSmiles(smiles), carbon);
    expect(count('CC(C)(C)C', 1)).toBe(1);
    expect(count('CCC', 1)).toBe(2);
    expect(count('CCC(C)CC', 2)).toBe(3);
    expect(count('CCC(C)CCC', 2)).toBe(4);
    expect(count('CC1CCCCC1', 1)).toBe(3);
    expect(count('CC1CCCCC1=O', 1)).toBe(4);
  });
});

describe('chirality centres', () => {
  // Each molecule with its centres, by hand.
  it.each<[string, string, number[]]>([
    ['pentan', 'CCCCC', []],
    ['pentan-3-ól', 'CCC(O)CC', []],
    ['hexan-3-ól', 'CCC(O)CCC', [2]],
    ['vínsýra', 'OC(=O)C(O)C(O)C(=O)O', [3, 5]],
    ['4-metýlhringhexan-1-ól', 'CC1CCC(O)CC1', []],
    ['3-metýlhringhexan-1-ól', 'CC1CC(O)CCC1', [1, 3]],
    ['límónen', 'CC1=CCC(C(=C)C)CC1', [4]],
    ['1-fenýletanól', 'CC(O)c1ccccc1', [1]],
  ])('finds those of %s', (_, smiles, centres) => {
    expect(centresOf(parseSmiles(smiles))).toEqual(centres);
  });

  it('calls no carbon in a double bond a centre', () => {
    const mol = parseSmiles('CC(Cl)=C(F)C');
    expect(mol.atoms.some(({ id }) => isCentre(mol, id))).toBe(false);
  });
});

describe('two sets of groups on the same places', () => {
  const ONE = ['a', 'b', 'c', 'd'];
  it('is a mirror image after one exchange and the same molecule after two', () => {
    expect(relationOfPlaces(ONE, ['b', 'a', 'c', 'd'])).toBe('mirror');
    expect(relationOfPlaces(ONE, ['b', 'a', 'd', 'c'])).toBe('same');
    expect(relationOfPlaces(ONE, ['b', 'c', 'a', 'd'])).toBe('same');
    expect(relationOfPlaces(ONE, ['b', 'c', 'd', 'a'])).toBe('mirror');
  });
  it('is the same molecule wherever two groups are alike', () => {
    expect(relationOfPlaces(['a', 'a', 'b', 'c'], ['a', 'b', 'a', 'c'])).toBe('same');
  });
  it('is neither with other groups', () => {
    expect(relationOfPlaces(ONE, ['a', 'b', 'c', 'e'])).toBe('other');
  });
});
