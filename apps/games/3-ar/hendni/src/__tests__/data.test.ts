import { describe, expect, it } from 'vitest';

import { centresOf, groupsAt, isSaturated } from '@shared/engine/chirality';
import { fischerMolecule, relationOf } from '@shared/engine/fischer';
import { nameMolecule } from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';
import { sameMolecule } from '@shared/engine/sameMolecule';

import { PAIR_ITEMS, pairSlip, relationIn, USE_ITEMS } from '../data/handhverfur';
import { countSlip, GROUP_COUNTS, GROUP_ROUNDS, rightCount } from '../data/hopar';
import { ALIKE, SEARCH, UNLIKE } from '../data/kanna';
import {
  ALANINE,
  CENTRE_ROUNDS,
  centresInWords,
  GLUCOSE,
  marksSlip,
  moleculeOf,
  RIBOSE,
} from '../data/midjur';
import { bestPosition, matches, mirrored } from '../engine/tetra';

const of = <T extends { id: string }>(items: readonly T[], id: string) =>
  items.find((item) => item.id === id)!;

const ALL_GROUPS = GROUP_ROUNDS.flat();
const ALL_CENTRES = CENTRE_ROUNDS.flat();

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
    ['pentanol', 3],
    ['klorpentan', 4],
    ['metyloktan', 4],
    ['klormetylpentan', 3],
    ['diklorbutan', 4],
    ['diklorpropan', 2],
    ['metylhringpentanon', 4],
    ['hringpentanol', 3],
  ])('%s has %i', (id, count) => {
    expect(rightCount(of(ALL_GROUPS, id))).toBe(count);
  });

  it('asks about a carbon with four groups each time, and offers every count', () => {
    for (const item of ALL_GROUPS) {
      const mol = parseSmiles(item.smiles);
      expect(isSaturated(mol, item.carbon), item.id).toBe(true);
      expect(groupsAt(mol, item.carbon), item.id).toHaveLength(4);
      expect(GROUP_COUNTS).toContain(rightCount(item));
    }
  });

  it('does not say how many there are when a count is wrong', () => {
    for (const item of ALL_GROUPS)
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
    ['bromheptan', 1],
    ['etylpentan', 0],
    ['diklorpentan', 2],
    ['klorbuten', 1],
    ['klorhringpentanon', 1],
    ['klorhringhexanol', 2],
    ['fenylpropansyra', 1],
    ['serin', 1],
    ['arabinosi', 3],
    ['mannosi', 4],
  ])('%s has %i', (id, count) => {
    expect(centresOf(moleculeOf(of(ALL_CENTRES, id)))).toHaveLength(count);
  });

  it('names each line drawing as the naming engine does', () => {
    for (const item of ALL_CENTRES)
      if ('smiles' in item && !['mentol', 'fenylpropansyra'].includes(item.id))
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
    // The second set: L-serine, D-arabinose and D-mannose.
    const other = (id: string) => {
      const item = of(ALL_CENTRES, id);
      if (!('drawing' in item)) throw new Error(`${id} is not a Fischer drawing`);
      return item.drawing;
    };
    expect(drawn(other('serin'), 'OCC(N)C(=O)O')).toBe(true);
    expect(other('serin').crossings[0].left).toBe('NH₂');
    expect(side(other('arabinosi'))).toBe('LRR');
    expect(side(other('mannosi'))).toBe('LLRR');
  });

  it('says what is wrong with a mark, and not how many are missing', () => {
    const item = of(ALL_CENTRES, 'metylpenten');
    expect(marksSlip(item, { marked: [1], none: false })).toContain('tvítengi');
    expect(marksSlip(item, { marked: [4], none: false })).toContain('fleiri en eitt vetni');
    expect(marksSlip(of(ALL_CENTRES, 'dimetylpentan'), { marked: [1], none: false })).toContain(
      'tveir hópar eins'
    );
    const mentol = of(ALL_CENTRES, 'mentol');
    const [one] = centresOf(moleculeOf(mentol));
    const some = marksSlip(mentol, { marked: [one], none: false });
    expect(some).toContain('fleiri');
    expect(some).not.toMatch(/\d|tvær|þrjár|fjórar/);
    expect(centresInWords(mentol)).toMatch(/^Þrjár hendnimiðjur, merktar með stjörnu/);
    expect(centresInWords(of(ALL_CENTRES, 'alanin'))).toMatch(/^Ein hendnimiðja, merkt með/);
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
