import { describe, expect, it } from 'vitest';

import { centresOf, groupsAt, isSaturated } from '@shared/engine/chirality';
import { fischerMolecule, relationOf } from '@shared/engine/fischer';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';
import { sameMolecule } from '@shared/engine/sameMolecule';

import { PAIR_ITEMS, pairSlip, relationIn, USE_ITEMS } from '../data/handhverfur';
import { countSlip, GROUP_COUNTS, GROUP_ITEMS, rightCount } from '../data/hopar';
import { ALIKE, SEARCH, UNLIKE } from '../data/kanna';
import {
  ALANINE,
  CENTRE_ITEMS,
  centresInWords,
  GLUCOSE,
  marksSlip,
  moleculeOf,
  RIBOSE,
} from '../data/midjur';
import { bestPosition, matches, mirrored } from '../engine/tetra';

const of = <T extends { id: string }>(items: readonly T[], id: string) =>
  items.find((item) => item.id === id)!;

describe('Kanna', () => {
  it('predicts what the turning shows', () => {
    const lies = (groups: readonly string[]) =>
      matches(groups, bestPosition(groups, mirrored(groups))) === groups.length;
    expect(lies(ALIKE.groups)).toBe(ALIKE.outcome === 'ja');
    expect(lies(UNLIKE.groups)).toBe(UNLIKE.outcome === 'ja');
  });

  it('has one right rule, and each wrong one is met with a molecule that breaks it', () => {
    expect(SEARCH.options.filter(({ reply }) => reply === null).map(({ id }) => id)).toEqual([
      'fjorir',
    ]);
  });
});

describe('Fjórir ólíkir hópar', () => {
  // The counts, by hand.
  it.each([
    ['brombutan', 4],
    ['isopropyl', 3],
    ['metylhexan', 4],
    ['dimetylpentan', 2],
    ['butandiol', 4],
    ['metylbutanol', 3],
    ['metylhringhexan', 3],
    ['metylhringhexanon', 4],
  ])('%s has %i', (id, count) => {
    expect(rightCount(of(GROUP_ITEMS, id))).toBe(count);
  });

  it('asks about a carbon with four groups each time, and offers every count', () => {
    for (const item of GROUP_ITEMS) {
      const mol = parseSmiles(item.smiles);
      expect(isSaturated(mol, item.carbon), item.id).toBe(true);
      expect(groupsAt(mol, item.carbon), item.id).toHaveLength(4);
      expect(GROUP_COUNTS).toContain(rightCount(item));
    }
  });

  it('does not say how many there are when a count is wrong', () => {
    for (const item of GROUP_ITEMS)
      for (const count of GROUP_COUNTS)
        if (count !== rightCount(item))
          expect(countSlip(item, count)).not.toMatch(/tveir|þrír|fjórir|allir ólíkir|\d/);
  });
});

describe('Hendnimiðjur', () => {
  // How many there are, by hand.
  it.each([
    ['klorhexan', 1],
    ['dimetylpentan', 0],
    ['bromklorbutan', 2],
    ['metylpenten', 1],
    ['metylhringhexanon', 1],
    ['metylhringpentanol', 2],
    ['mentol', 3],
    ['alanin', 1],
    ['ribosi', 3],
    ['glukosi', 4],
  ])('%s has %i', (id, count) => {
    expect(centresOf(moleculeOf(of(CENTRE_ITEMS, id)))).toHaveLength(count);
  });

  it('names each line drawing as the naming engine does', () => {
    for (const item of CENTRE_ITEMS)
      if ('smiles' in item && item.id !== 'mentol')
        expect(nameMolecule(parseSmiles(item.smiles)).name).toBe(item.name);
  });

  it('draws the sugars and the amino acid they are called', () => {
    const drawn = (drawing: typeof RIBOSE, smiles: string) =>
      sameMolecule(fischerMolecule(drawing).mol, parseSmiles(smiles));
    expect(drawn(RIBOSE, 'O=CC(O)C(O)C(O)CO')).toBe(true);
    expect(drawn(GLUCOSE, 'O=CC(O)C(O)C(O)C(O)CO')).toBe(true);
    expect(drawn(ALANINE, 'CC(N)C(=O)O')).toBe(true);
    // D-ribose has all its OH to the right, D-glucose the second one to the left, and L-alanine
    // its amino group to the left.
    const side = (drawing: typeof RIBOSE) =>
      drawing.crossings.map(({ right }) => (right === 'OH' ? 'R' : 'L')).join('');
    expect(side(RIBOSE)).toBe('RRR');
    expect(side(GLUCOSE)).toBe('RLRR');
    expect(ALANINE.crossings[0].left).toBe('NH₂');
  });

  it('says what is wrong with a mark, and not how many are missing', () => {
    const item = of(CENTRE_ITEMS, 'metylpenten');
    expect(marksSlip(item, { marked: [1], none: false })).toContain('tvítengi');
    expect(marksSlip(item, { marked: [4], none: false })).toContain('fleiri en eitt vetni');
    expect(marksSlip(of(CENTRE_ITEMS, 'dimetylpentan'), { marked: [1], none: false })).toContain(
      'tveir hópar eins'
    );
    const mentol = of(CENTRE_ITEMS, 'mentol');
    const [one] = centresOf(moleculeOf(mentol));
    const some = marksSlip(mentol, { marked: [one], none: false });
    expect(some).toContain('fleiri');
    expect(some).not.toMatch(/\d|tvær|þrjár|fjórar/);
    expect(centresInWords(mentol)).toMatch(/^Þrjár hendnimiðjur, merktar með stjörnu/);
    expect(centresInWords(of(CENTRE_ITEMS, 'alanin'))).toMatch(/^Ein hendnimiðja, merkt með/);
  });
});

describe('Handhverfur', () => {
  it.each([
    ['snuin', 'same'],
    ['spegill', 'mirror'],
    ['tvaereins', 'same'],
    ['mjolkursyra', 'mirror'],
    ['haldurhalf', 'same'],
    ['glyseraldehyd', 'same'],
    ['glukosi', 'mirror'],
    ['galaktosi', 'other'],
  ])('%s is %s', (id, relation) => {
    expect(relationIn(of(PAIR_ITEMS, id))).toBe(relation);
  });

  it('never shows two pictures that are alike as drawn', () => {
    for (const item of PAIR_ITEMS) {
      if ('one' in item) expect(item.other, item.id).not.toEqual(item.one);
      else expect(item.drawings[0], item.id).not.toEqual(item.drawings[1]);
    }
  });

  it('draws galactose, which differs from glucose at the third crossing', () => {
    const item = of(PAIR_ITEMS, 'galaktosi');
    if ('one' in item) throw new Error('Not a drawing');
    const [glucose, galactose] = item.drawings;
    expect(galactose.crossings.map(({ right }) => right)).toEqual(['OH', 'H', 'H', 'OH']);
    expect(relationOf(glucose, galactose)).toBe('other');
  });

  it('says of a wrong choice only what is true of the pair', () => {
    for (const item of PAIR_ITEMS) {
      const right = relationIn(item);
      const long = 'drawings' in item && item.drawings[0].crossings.length > 1;
      for (const picked of ['same', 'mirror', 'other'] as const) {
        if (picked === right) continue;
        const slip = pairSlip(item, picked);
        // Two long chains with the same groups may be neither, so that is not said of them.
        if (long) expect(slip, item.id).not.toContain('annaðhvort');
        expect(slip, item.id).not.toMatch(/^(Þetta er|Rétt)/);
      }
    }
  });

  it('has one right option in each choice', () => {
    for (const { options } of USE_ITEMS)
      expect(options.filter(({ correct }) => correct)).toHaveLength(1);
  });
});
