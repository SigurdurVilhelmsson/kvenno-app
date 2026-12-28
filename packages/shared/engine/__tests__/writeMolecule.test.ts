import { describe, expect, it } from 'vitest';

import { nameMolecule } from '../iupac';
import { parseSmiles } from '../molecule';
import { sameMolecule } from '../sameMolecule';
import { writeMolecule } from '../writeMolecule';

const LINES = [
  'C',
  'CCBr',
  'CC(C)CC',
  'CC(=O)OCC',
  'CC(C)(C)Br',
  'C1CCCC1Br',
  'CC1=CCCCC1',
  'Cc1ccccc1',
  'CC(CC1CCC1)CO',
  'CCC(=O)NC',
  'CC#CC',
  'c1ccccc1CC(=O)O',
  'CC(C)C1CCCCC1C',
  'Cc1ccc(NO₂)cc1',
];

describe('writing a molecule back as a line', () => {
  it.each(LINES)('%s is the same molecule from whichever atom it is written', (smiles) => {
    const mol = parseSmiles(smiles);
    for (const { id } of mol.atoms) {
      const { mol: again, from } = writeMolecule(mol, id);
      expect(sameMolecule(mol, again), `${again.smiles} from atom ${id}`).toBe(true);
      expect(from[0]).toBe(id);
      expect([...from].sort((a, b) => a - b)).toEqual(mol.atoms.map((atom) => atom.id));
      again.atoms.forEach((atom) => expect(atom.element).toBe(mol.atoms[from[atom.id]].element));
    }
  });

  it('writes the longest way on outside the brackets', () => {
    expect(writeMolecule(parseSmiles('C(CCC)(C)C'), 0).mol.smiles).toBe('C(C)(C)CCC');
    expect(writeMolecule(parseSmiles('BrC1CCCC1'), 0).mol.smiles).toBe('BrC1CCCC1');
  });

  it('leaves out what does not hang together with the first atom', () => {
    const mol = parseSmiles('CCBr');
    const cut = { atoms: mol.atoms, bonds: mol.bonds.filter((bond) => bond.b !== 2) };
    expect(writeMolecule(cut, 0).mol.smiles).toBe('CC');
    expect(writeMolecule(cut, 2).mol.smiles).toBe('Br');
  });

  it('gives a line the naming engine reads', () => {
    expect(nameMolecule(writeMolecule(parseSmiles('OCC(C)C'), 3).mol).name).toBe(
      '2-metýlprópan-1-ól'
    );
  });

  it('reads a nitro group as one atom that is named nítró', () => {
    const named = (line: string) => nameMolecule(parseSmiles(line)).name;
    expect(named('c1ccccc1NO₂')).toBe('nítróbensen');
    expect(named('Cc1ccc(NO₂)cc1')).toBe('1-metýl-4-nítróbensen');
    expect(named('Clc1cccc(NO₂)c1')).toBe('1-klór-3-nítróbensen');
    expect(() => parseSmiles('CNO₂C')).toThrow('more than one bond');
  });
});
