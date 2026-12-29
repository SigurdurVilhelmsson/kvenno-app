import { describe, expect, it } from 'vitest';

import { centresOf } from '../chirality';
import {
  CARBONYL,
  isCarbonyl,
  fischerMolecule,
  mirrored,
  relationOf,
  turnedOver,
  type Fischer,
} from '../fischer';
import { parseSmiles } from '../molecule';
import { sameMolecule } from '../sameMolecule';

const H_OH = { left: 'H', right: 'OH' } as const;
const OH_H = { left: 'OH', right: 'H' } as const;
const sugar = (...crossings: Fischer['crossings'][number][]): Fischer => ({
  top: 'CHO',
  bottom: 'CH₂OH',
  crossings,
});
/** Tartaric acid with both OH on one side is its own mirror image. */
const acid = (...crossings: Fischer['crossings'][number][]): Fischer => ({
  top: 'COOH',
  bottom: 'COOH',
  crossings,
});

describe('a Fischer drawing', () => {
  it('is read as the molecule it shows', () => {
    const { mol, crossings, top, bottom } = fischerMolecule(sugar(H_OH, OH_H, H_OH, H_OH));
    expect(sameMolecule(mol, parseSmiles('O=CC(O)C(O)C(O)C(O)CO'))).toBe(true);
    expect(centresOf(mol)).toEqual(crossings);
    expect(mol.atoms[top!].element).toBe('C');
    expect(mol.atoms[bottom!].element).toBe('C');
  });

  it('has no carbon at an end that holds none', () => {
    const { mol, top } = fischerMolecule({ top: 'OH', bottom: 'CH₃', crossings: [H_OH] });
    expect(top).toBeNull();
    expect(mol.atoms.filter(({ element }) => element === 'C')).toHaveLength(2);
  });
});

describe('a chain with its C=O inside', () => {
  const ketose = (...crossings: Fischer['crossings'][number][]): Fischer => ({
    top: 'CH₂OH',
    bottom: 'CH₂OH',
    crossings: [CARBONYL, ...crossings],
  });

  it('is read as a ketone, whose carbon is no centre', () => {
    const { mol, crossings } = fischerMolecule(ketose(OH_H, H_OH, H_OH));
    expect(sameMolecule(mol, parseSmiles('OCC(=O)C(O)C(O)C(O)CO'))).toBe(true);
    expect(centresOf(mol)).toEqual(crossings.slice(1));
    expect(ketose(H_OH).crossings.map(isCarbonyl)).toEqual([true, false]);
  });

  it('keeps the double bond where it is in the mirror image', () => {
    const drawing = ketose(OH_H, H_OH);
    expect(mirrored(drawing)).toEqual(ketose(H_OH, OH_H));
    expect(relationOf(drawing, mirrored(drawing))).toBe('mirror');
  });
});

describe('two Fischer drawings', () => {
  it('are mirror images when every crossing is turned about', () => {
    for (const drawing of [sugar(H_OH), sugar(H_OH, OH_H, H_OH, H_OH), acid(H_OH, OH_H)])
      expect(relationOf(drawing, mirrored(drawing))).toBe('mirror');
  });
  it('show one molecule when one is the other turned half round', () => {
    for (const drawing of [sugar(H_OH), acid(H_OH, OH_H), acid(H_OH, H_OH)])
      expect(relationOf(drawing, turnedOver(drawing))).toBe('same');
  });
  it('are neither when some of the crossings are turned about', () => {
    expect(relationOf(sugar(H_OH, H_OH), sugar(H_OH, OH_H))).toBe('other');
  });
  it('show one molecule where the mirror image is the drawing turned half round', () => {
    expect(relationOf(acid(H_OH, H_OH), mirrored(acid(H_OH, H_OH)))).toBe('same');
  });
  it('are neither with other groups', () => {
    expect(relationOf(sugar(H_OH), acid(H_OH))).toBe('other');
  });
  it('let the groups of a single crossing stand anywhere', () => {
    const moved: Fischer = {
      top: 'OH',
      bottom: 'CH₂OH',
      crossings: [{ left: 'CHO', right: 'H' }],
    };
    expect(relationOf(sugar(H_OH), moved)).toBe('same');
    expect(relationOf(sugar(OH_H), moved)).toBe('mirror');
  });
});
