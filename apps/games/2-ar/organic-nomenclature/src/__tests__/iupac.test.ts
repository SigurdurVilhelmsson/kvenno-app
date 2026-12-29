import { describe, expect, it } from 'vitest';

import {
  bookletNumberingAgrees,
  compareIcelandic,
  joinParts,
  nameMolecule,
  numberingsOf,
  parentCandidates,
  sideGroupsOf,
} from '@shared/engine/iupac';
import { parseSmiles } from '@shared/engine/molecule';

/**
 * The practices on the booklet's topics store molecules and no names. These tests hold the
 * engine that reads a name off the bonds to names written here by hand: the booklet's own
 * (EFNA2EH05, "Lífræn efnafræði – Nafnakerfið"), in the form Siggi ruled on 2026-12-23
 * (a hyphen only between a number and a letter), with the game's stems.
 */

const nameOf = (smiles: string) => nameMolecule(parseSmiles(smiles)).name;

/** The booklet's hydrocarbon names, each beside the molecule it names. */
const BOOKLET: [string, string][] = [
  // Alkanar
  ['CC(C)CCC', '2-metýlpentan'],
  ['CC(C)CCC(CC)CC', '5-etýl-2-metýlheptan'],
  ['CC(C)CC(C)C', '2,4-dímetýlpentan'],
  ['CC(C)C(C)CCC', '2,3-dímetýlhexan'],
  // Hringir
  ['C1CCCCC1', 'hringhexan'],
  ['CC1CCCCC1C', '1,2-dímetýlhringhexan'],
  ['CCC1CC(C)CC1', '1-etýl-3-metýlhringpentan'],
  ['CC1CC(C)CCC1', '1,3-dímetýlhringhexan'],
  ['CC(C1CCC1)CCC', '2-hringbútýlpentan'],
  // Alkenar
  ['CC=CC', 'bút-2-en'],
  ['C=CC(C)CC(C)C', '3,5-dímetýlhex-1-en'],
  ['CC=C(C)CC(C)C', '3,5-dímetýlhex-2-en'],
  ['C=C(CCC)C(C1CCCC1)CCCCCCC', '3-hringpentýl-2-própýldek-1-en'],
  ['CCC1=CC(C)CC(C)C1', '1-etýl-3,5-dímetýlhringhexen'],
  // Alkýnar
  ['C#CCC', 'bút-1-ýn'],
  ['CC#CC(C)(C)C', '4,4-dímetýlpent-2-ýn'],
  ['C=CC#CCC', 'hex-1-en-3-ýn'],
  ['C=C(CC)C#CC(C)CC', '2-etýl-5-metýlhept-1-en-3-ýn'],
  // Arómatar
  ['Cc1ccccc1', 'metýlbensen'],
  ['Cc1ccc(C)cc1', '1,4-dímetýlbensen'],
  ['CCc1cccc(C)c1', '1-etýl-3-metýlbensen'],
  ['CCCCc1cccc(CC)c1', '1-bútýl-3-etýlbensen'],
  ['CCCCc1cc(CC)cc(C)c1', '1-bútýl-3-etýl-5-metýlbensen'],
];

/**
 * Dienes. The booklet writes `pent-1,3-díen` and `okt-2,4-díen` beside
 * `hexa-1,4-díen`; the engine writes the joining `a` every time, as IUPAC does.
 */
const DIENES: [string, string][] = [
  ['C=CC=CC', 'penta-1,3-díen'],
  ['CC=CC=CCCC', 'okta-2,4-díen'],
  ['C=CC(C)(C)C(C)=CC', '3,3,4-trímetýlhexa-1,4-díen'],
  ['C1=CC=CCC1', 'hringhexa-1,3-díen'],
];

/** Names the booklet does not print, which follow from its rules. */
const FURTHER: [string, string][] = [
  ['C', 'metan'],
  ['CC', 'etan'],
  ['C=C', 'eten'],
  ['CC=C', 'própen'],
  ['C#C', 'etýn'],
  ['CC#C', 'própýn'],
  ['CC(C)=C', '2-metýlprópen'],
  ['CC(C)CC', '2-metýlbútan'],
  ['CC1CCCCC1', 'metýlhringhexan'],
  ['C1CCC1', 'hringbútan'],
  ['C1=CCCCC1', 'hringhexen'],
  ['CC1=CCCCC1', '1-metýlhringhexen'],
  ['CC1C=CCCC1', '3-metýlhringhexen'],
  ['c1ccccc1', 'bensen'],
  ['CCc1ccccc1', 'etýlbensen'],
  ['C1CC1c1ccccc1', 'hringprópýlbensen'],
  ['CC(c1ccccc1)CCCCCC', '2-fenýloktan'],
  ['CC(c1ccccc1)CCC(CC)CCC', '5-etýl-2-fenýloktan'],
  // The same numbers from both ends: the side group first in the alphabet takes the lower.
  ['CCC(CC)CC(C)CC', '3-etýl-5-metýlheptan'],
  // Double before triple where the two would get the same numbers.
  ['C=CCC#C', 'pent-1-en-4-ýn'],
  ['CC(C)(C)CC(C)C', '2,2,4-trímetýlpentan'],
];

describe('names read off the bonds', () => {
  it.each(BOOKLET)('%s is %s, as the booklet has it', (smiles, name) => {
    expect(nameOf(smiles)).toBe(name);
  });

  it.each(DIENES)('%s is %s', (smiles, name) => {
    expect(nameOf(smiles)).toBe(name);
  });

  it.each(FURTHER)('%s is %s', (smiles, name) => {
    expect(nameOf(smiles)).toBe(name);
  });

  it('gives the same name however the molecule is written', () => {
    const written = ['CC(C)CCC(CC)CC', 'CCC(CC)CCC(C)C', 'C(C)(C)CCC(CC)CC', 'CCC(CCC(C)C)CC'];
    expect(new Set(written.map(nameOf))).toEqual(new Set(['5-etýl-2-metýlheptan']));
    const ring = ['CCC1CC(C)CC1', 'CC1CCC(CC)C1', 'C1(CC)CC(C)CC1'];
    expect(new Set(ring.map(nameOf))).toEqual(new Set(['1-etýl-3-metýlhringpentan']));
  });
});

describe('a hyphen stands only between a number and a letter', () => {
  it('joins parts in that form', () => {
    expect(
      joinParts([
        { kind: 'locants', text: '3,5' },
        { kind: 'group', text: 'dímetýl' },
        { kind: 'stem', text: 'hex' },
        { kind: 'locants', text: '1' },
        { kind: 'ending', text: 'en' },
      ])
    ).toBe('3,5-dímetýlhex-1-en');
  });

  it('never writes a hyphen between a side group and what follows it', () => {
    for (const [, name] of [...BOOKLET, ...DIENES, ...FURTHER])
      expect(name).not.toMatch(/[a-záéíóúýþæö]-[a-záéíóúýþæö]/);
  });

  it('names the parts in order', () => {
    const { parts } = nameMolecule(parseSmiles('CCC1CC(C)CC1'));
    expect(parts.map((part) => `${part.kind}:${part.text}`)).toEqual([
      'locants:1',
      'group:etýl',
      'locants:3',
      'group:metýl',
      'ring:hring',
      'stem:pent',
      'ending:an',
    ]);
  });
});

describe('the main chain or ring', () => {
  it('is the chain that holds the double bond, not the longest one', () => {
    // The booklet's own case: twelve carbons in a row, ten in the chain with the bond.
    const mol = parseSmiles('C=C(CCC)C(C1CCCC1)CCCCCCC');
    const [parent] = parentCandidates(mol);
    expect(parent.kind).toBe('chain');
    expect(parent.atoms).toHaveLength(10);
    expect(parent.atoms).toContain(0);
  });

  it('offers every chain of equal rank, and they all give one name', () => {
    // Each end of 2,4-dímetýlpentan is a fork, so four chains of five are equally right.
    const mol = parseSmiles('CC(C)CC(C)C');
    expect(parentCandidates(mol)).toHaveLength(4);
    expect(nameMolecule(mol).parents).toHaveLength(4);
  });

  it('is the ring when the ring is larger, and the chain when the chain is', () => {
    expect(parentCandidates(parseSmiles('CCCCc1cccc(CC)c1'))[0].kind).toBe('ring');
    expect(parentCandidates(parseSmiles('CC(C1CCC1)CCC'))[0].kind).toBe('chain');
  });

  it('lists what hangs on it', () => {
    const mol = parseSmiles('CC(c1ccccc1)CCC(CC)CCC');
    const [parent] = parentCandidates(mol);
    expect(sideGroupsOf(mol, parent).map((group) => `${group.name} á ${group.at}`)).toEqual([
      'fenýl á 1',
      'etýl á 10',
    ]);
  });
});

describe('numbering', () => {
  const numbered = (smiles: string) => {
    const mol = parseSmiles(smiles);
    const [parent] = parentCandidates(mol);
    return { mol, parent, orders: numberingsOf(mol, parent) };
  };

  it('starts a chain at the end nearer the first side group', () => {
    // Carbon 3 holds the fork, so the chain ends on either of its two carbons.
    const { orders } = numbered('CCCC(C)C');
    expect(orders).toEqual([[4, 3, 2, 1, 0]]);
  });

  it('gives a double bond the lowest number before any side group', () => {
    // 3,5-dímetýlhex-1-en: counted from the methyl end it would be 2,4-dímetýlhex-5-en.
    const { orders } = numbered('C=CC(C)CC(C)C');
    expect(orders.every((order) => order[0] === 0)).toBe(true);
  });

  it('counts across the double bond of a ring', () => {
    const { mol, orders } = numbered('CCC1=CC(C)CC(C)C1');
    expect(orders).toHaveLength(1);
    const [first, second] = orders[0];
    expect(mol.bonds.find((b) => b.order === 2)).toMatchObject({ a: first, b: second });
  });

  it('accepts both ways round a ring that is the same from both sides', () => {
    // metýlhringhexan: carbon 1 holds the methyl, and either neighbour may be carbon 2.
    const { orders } = numbered('CC1CCCCC1');
    expect(orders).toHaveLength(2);
    expect(orders.every((order) => order[0] === 1)).toBe(true);
  });

  it('agrees with the booklet\'s "lowest sum" on the booklet\'s own molecules', () => {
    for (const [smiles] of [...BOOKLET, ...DIENES]) {
      const mol = parseSmiles(smiles);
      for (const parent of parentCandidates(mol))
        expect(bookletNumberingAgrees(mol, parent), smiles).toBe(true);
    }
  });

  it("says where number by number and the booklet's wording part ways", () => {
    // 2,3,5-trímetýlhexan: both ends are equally near a side group.
    const chain = parseSmiles('CC(C)C(C)CC(C)C');
    expect(nameMolecule(chain).name).toBe('2,3,5-trímetýlhexan');
    expect(bookletNumberingAgrees(chain, parentCandidates(chain)[0])).toBe(false);
    // 1,2,4-trímetýlhringhexan is also 1,3,4 by the sum (7 against 8, so they agree here),
    // while 1,1,3 against 1,3,3 is where the lower sum is the wrong name.
    const ring = parseSmiles('CC1(C)CC(C)(C)CC(C)C1');
    expect(nameMolecule(ring).name).toBe('1,1,3,3,5-pentametýlhringhexan');
  });
});

describe('what it refuses', () => {
  const refused: [string, string, RegExp][] = [
    ['a ring and a chain of one size', 'CCCCCCC1CCCCC1', /same size/],
    ['a larger ring beside a chain with the double bond', 'C=CC1CCCCC1', /multiple bonds/],
    [
      "the booklet's 1-etýl-4-fenýlhringpenten, where benzene is the larger ring",
      'CCC1=CCC(c2ccccc2)C1',
      /multiple bonds/,
    ],
    [
      'a branched side group that is not ísóprópýl or tert-bútýl',
      'CCCCC(C(C)CC)CCCC',
      /branched side group/,
    ],
    [
      // Through both pentyl groups the chain is eleven carbons, so the nine the booklet
      // counts are not the longest chain, and what is left over is no side group it names.
      "the booklet's 2-fenýl-4-pentýlnonan, whose longest chain is eleven carbons",
      'CC(c1ccccc1)CC(CCCCC)CCCCC',
      /more than one chain or one ring/,
    ],
    ['two double bonds on one carbon', 'C=C=CC', /two double bonds/],
    ['two rings of one size', 'C1CCCCC1C1CCCCC1', /same size/],
    ['a chain too long for the stems', 'CCCCCCCCCCC', /no stem/],
  ];

  it.each(refused)('%s', (_, smiles, why) => {
    expect(() => nameMolecule(parseSmiles(smiles))).toThrow(why);
  });
});

describe('reading the written line', () => {
  it('refuses what is not a hydrocarbon in this notation', () => {
    for (const line of ['', 'CS', 'C(C', 'C)C', 'C1CC', 'C=', '=C', 'C()C', 'C.C', 'CC(C)(C)(C)C'])
      expect(() => parseSmiles(line), line).toThrow();
  });

  it('refuses rings that share an atom, and benzene written any other way', () => {
    expect(() => parseSmiles('C1CCC2CCCCC2C1')).toThrow(/share an atom/);
    expect(() => parseSmiles('c1cccc1')).toThrow(/benzene ring of six/);
    expect(() => parseSmiles('cC')).toThrow(/benzene ring of six/);
  });

  it('keeps the order of writing, which the drawing follows', () => {
    const mol = parseSmiles('CC(C)CC');
    expect(mol.writtenAfter).toEqual([null, 0, 1, 1, 3]);
    expect(mol.branch).toEqual([false, false, true, false, false]);
  });

  it('finds each ring once, in the order round it', () => {
    const mol = parseSmiles('CC(c1ccccc1)CC1CCC1');
    expect(mol.rings.map((ring) => ring.length).sort()).toEqual([4, 6]);
    expect(mol.ringOf[0]).toBeNull();
  });
});

describe('alphabetical order', () => {
  it('is the Icelandic alphabet, where ý follows y and r comes before both', () => {
    const groups = ['própýl', 'hýdroxý', 'metýl', 'fenýl', 'etýl', 'hringbútýl', 'bútýl', 'oxó'];
    expect([...groups].sort(compareIcelandic)).toEqual([
      'bútýl',
      'etýl',
      'fenýl',
      'hringbútýl',
      'hýdroxý',
      'metýl',
      'oxó',
      'própýl',
    ]);
  });
});
