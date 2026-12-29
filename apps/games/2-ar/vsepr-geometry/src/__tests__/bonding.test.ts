import { describe, expect, it } from 'vitest';

import { parseSmiles } from '@shared/engine/molecule';

import {
  BONDS_ITEMS,
  COUNT_HINT,
  countsLabel,
  countsReason,
  countsRight,
  countsSlip,
  drawingWords,
  EXAMPLE,
  keptWhole,
  MARK_HINT,
  markReason,
  marksRight,
  markSlip,
  PREDICTION,
  rightMarks,
  type Marks,
} from '../data/bonds';
import { carbonsOf, countBonds, hybridOn, type CarbonHybrid } from '../utils/bonding';

/**
 * σ- og π-tengi í stærri sameindum: what the section works out from a structure, held against
 * numbers counted by hand and against the one relation every structure obeys: a molecule of n
 * atoms with r rings has n − 1 + r σ bonds.
 */

const hybrids = (smiles: string) => {
  const mol = parseSmiles(smiles);
  return carbonsOf(mol)
    .map((id) => hybridOn(mol, id))
    .join(' ');
};
const counts = (smiles: string) => {
  const { sigma, pi } = countBonds(parseSmiles(smiles));
  return [sigma, pi];
};

describe('svigrúmablöndun from the structure', () => {
  it.each([
    ['CC', 'sp³ sp³'],
    ['C=C', 'sp² sp²'],
    ['C#C', 'sp sp'],
    ['CC#N', 'sp³ sp'],
    ['C=C=C', 'sp² sp sp²'],
    ['CC(=O)O', 'sp³ sp²'],
    ['C1CCCCC1', 'sp³ sp³ sp³ sp³ sp³ sp³'],
  ])('%s: %s', (smiles, expected) => expect(hybrids(smiles)).toBe(expected));
});

describe('the σ and π bonds of a structure', () => {
  it.each([
    ['CC', 7, 0],
    ['C=C', 5, 1],
    ['C#C', 3, 2],
    ['CC(=O)O', 7, 1],
    ['C1=CC=CC=C1', 12, 3],
    ['CC#N', 5, 2],
  ])('%s has %i σ and %i π', (smiles, sigma, pi) => expect(counts(smiles)).toEqual([sigma, pi]));

  it('refuses a ring drawn with a circle, whose double bonds have no places', () => {
    expect(() => countBonds(parseSmiles('c1ccccc1'))).toThrow(/double bonds/);
  });
});

/** Counted by hand on the drawings. */
const BY_HAND: Record<string, { marks: string; sigma: number; pi: number }> = {
  'Própanon (asetón)': { marks: 'sp³ sp² sp³', sigma: 9, pi: 1 },
  'Bút-1-en-3-ýn': { marks: 'sp² sp² sp sp', sigma: 7, pi: 3 },
  'Própa-1,2-díen': { marks: 'sp² sp sp²', sigma: 6, pi: 2 },
  Sorbínsýra: { marks: 'sp³ sp² sp² sp² sp² sp²', sigma: 15, pi: 3 },
  Límónen: { marks: 'sp³ sp² sp² sp³ sp³ sp³ sp³ sp² sp² sp³', sigma: 26, pi: 2 },
  Parasetamól: { marks: 'sp³ sp² sp² sp² sp² sp² sp² sp²', sigma: 20, pi: 4 },
};

/** The formula each name stands for, as atoms in all. */
const ATOMS: Record<string, number> = {
  'Própanon (asetón)': 10, // C₃H₆O
  'Bút-1-en-3-ýn': 8, // C₄H₄
  'Própa-1,2-díen': 7, // C₃H₄
  Sorbínsýra: 16, // C₆H₈O₂
  Límónen: 26, // C₁₀H₁₆
  Parasetamól: 20, // C₈H₉NO₂
};

describe('the six molecules', () => {
  it('are the ones checked here', () =>
    expect(BONDS_ITEMS.map((item) => item.name)).toEqual(Object.keys(BY_HAND)));

  it.each(BONDS_ITEMS.map((item) => [item.name, item] as const))(
    '%s: marks, counts and formula',
    (name, { mol }) => {
      const { marks, sigma, pi } = BY_HAND[name];
      expect([...rightMarks(mol).values()].join(' ')).toBe(marks);
      expect(countsRight(mol, sigma, pi)).toBe(true);
      const bonds = countBonds(mol);
      expect(mol.atoms.length + bonds.toHydrogen).toBe(ATOMS[name]);
      expect(sigma).toBe(ATOMS[name] - 1 + mol.rings.length);
      expect(countsLabel(mol)).toBe(`${sigma} σ-tengi og ${pi} π-tengi`);
      expect(countsReason(mol)).toContain(`= ${sigma}.`);
    }
  );

  it('meet all three kinds of carbon, and the carbon with two double bonds', () => {
    const met = new Set(BONDS_ITEMS.flatMap(({ mol }) => [...rightMarks(mol).values()]));
    expect(met).toEqual(new Set(['sp³', 'sp²', 'sp']));
    expect(markReason(BONDS_ITEMS[2].mol)).toContain('tvö tvítengi');
  });
});

describe('the prediction', () => {
  it('asks for the σ bonds of própen, and its options are the ways to miss the hydrogens', () => {
    expect(PREDICTION.outcome).toBe('8');
    expect(PREDICTION.options.map((option) => option.id)).toEqual(['2', '3', '8', '9']);
    expect(PREDICTION.explanation).toContain('6 alls');
  });

  it('is not about a molecule that is asked for later', () =>
    expect(BONDS_ITEMS.map((item) => item.mol.smiles)).not.toContain(EXAMPLE.mol.smiles));
});

describe('a first wrong marking', () => {
  const all = (mol: (typeof BONDS_ITEMS)[number]['mol'], name: CarbonHybrid): Marks =>
    new Map(carbonsOf(mol).map((id) => [id, name]));
  const aseton = BONDS_ITEMS[0].mol;

  it('names the slip: every line counted, or only what is drawn', () => {
    expect(markSlip(aseton, all(aseton, 'sp³'))).toMatch(/^Eitt kolefni .*Margfalt tengi/);
    // A CH₃ group at the end of a line, marked by its one drawn neighbour and one more.
    const enyn = BONDS_ITEMS[1].mol;
    const marks = new Map(rightMarks(enyn));
    marks.set(1, 'sp'); // =CH–: two drawn neighbours, and a hydrogen that is not drawn.
    expect(markSlip(enyn, marks)).toMatch(/Mundu eftir vetnisatómunum/);
  });

  it('says how many are wrong, and neither which nor what they are', () => {
    for (const { mol } of BONDS_ITEMS)
      for (const name of ['sp³', 'sp²', 'sp'] as const) {
        const marks = all(mol, name);
        if (marksRight(mol, marks)) continue;
        const wrong = carbonsOf(mol).filter((id) => hybridOn(mol, id) !== name);
        const said = markSlip(mol, marks);
        expect(said.startsWith(wrong.length === 1 ? 'Eitt ' : `${wrong.length} `)).toBe(true);
        for (const other of ['sp³', 'sp²', 'sp'].filter((each) => each !== name))
          expect(said.split(/[ .,]/), said).not.toContain(other);
      }
  });
});

describe('a first wrong count', () => {
  const [aseton, enyn, , sorbin, , paracetamol] = BONDS_ITEMS.map((item) => item.mol);

  it('names the slip each number shows', () => {
    // Asetón has 3 drawn neighbours, 4 lines, 9 σ and 1 π.
    expect(countsSlip(aseton, 3, 1)).toMatch(/π-tengja er réttur.*ekki vetnisatómin á kolefnunum/);
    expect(countsSlip(aseton, 4, 1)).toMatch(/allar línurnar/);
    expect(countsSlip(aseton, 10, 1)).toMatch(/taldir π-tengin með/);
    expect(countsSlip(aseton, 9, 2)).toMatch(/σ-tengja er réttur.*allar línurnar π-tengi/);
    expect(countsSlip(aseton, 1, 9)).toMatch(/hvort er hvort/);
    expect(countsSlip(aseton, 5, 5)).toMatch(/^Hvorug/);
    // A triple bond taken as a double one.
    expect(countsSlip(enyn, 7, 2)).toMatch(/Þrítengi er ekki/);
    // The hydrogen of an OH group forgotten.
    expect(countsSlip(sorbin, 14, 3)).toMatch(/eins og í OH/);
    expect(countsSlip(paracetamol, 18, 4)).toMatch(/eins og í OH/);
  });

  it('never prints a right number', () => {
    for (const { mol } of BONDS_ITEMS) {
      const { sigma, pi } = countBonds(mol);
      for (let s = 0; s <= sigma + pi; s++)
        for (let p = 0; p <= pi + 4; p++) {
          if (countsRight(mol, s, p)) continue;
          expect(countsSlip(mol, s, p), `${s} ${p}`).not.toMatch(/\d/);
        }
    }
  });

  it('says that the hydrogens are drawn in exactly when the σ count was wrong', () => {
    for (const { mol } of BONDS_ITEMS) {
      const { sigma, pi } = countBonds(mol);
      expect(countsSlip(mol, sigma, pi + 1)).not.toContain('teiknuð inn');
      for (const s of [0, sigma - 1, sigma + 1, sigma + pi, pi])
        if (s !== sigma) expect(countsSlip(mol, s, pi)).toContain('teiknuð inn');
    }
  });
});

describe('the words', () => {
  it('hint at the rule and never at a molecule', () => {
    for (const hint of [MARK_HINT, COUNT_HINT]) expect(hint).not.toMatch(/\d/);
  });

  it('keep a kind of bond and a sum on one line', () => {
    expect(keptWhole('Alls 9 σ-tengi: 3 + 6 = 9. π-tengið er eitt.')).toBe(
      'Alls 9 {σ-tengi}: {3 + 6 = 9}. {π-tengið} er eitt.'
    );
  });

  it('describe a drawing without its hydrogens until they are drawn', () => {
    const { mol } = BONDS_ITEMS[0];
    expect(drawingWords(mol, false)).not.toContain('vetnisatóm');
    expect(drawingWords(mol, true).match(/3 vetnisatóm/g)).toHaveLength(2);
  });
});
