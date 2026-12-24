import { describe, expect, it } from 'vitest';

import {
  bookletNumberingAgrees,
  esterAlkylOf,
  nameMolecule,
  numberingsOf,
  parentCandidates,
  sideGroupsOf,
} from '../utils/iupac';
import { parseSmiles } from '../utils/molecule';
import { readOxygen } from '../utils/oxygen';

/**
 * The booklet's five families with oxygen (EFNA2EH05, "Lífræn efnafræði – Nafnakerfið"):
 * alkóhól, aldehýð, keton, karboxýlsýrur and esterar, and its order of precedence. Each
 * molecule is written here from the booklet's name and the engine has to read the name
 * back off the bonds, in the form Siggi ruled on 2026-12-23: a number directly before the
 * part it places and a hyphen only between a number and a letter.
 */

const read = (smiles: string) => nameMolecule(parseSmiles(smiles));
const nameOf = (smiles: string) => read(smiles).name;

/** The booklet's own names, each beside the molecule it names. */
const BOOKLET: [string, string][] = [
  // Alkóhól
  ['CCC(O)CC', 'pentan-3-ól'],
  ['CC(O)CC=CC', 'hex-4-en-2-ól'],
  ['OC1CCCCC1O', 'hringhexan-1,2-díól'],
  ['OCC(O)CC(O)CC', 'hexan-1,2,4-tríól'],
  ['OCC=CCCO', 'pent-2-en-1,5-díól'],
  // Aldehýð
  ['CC=O', 'etanal'],
  ['O=CCC(C)C(C)C', '3,4-dímetýlpentanal'],
  ['O=CC=CC(O)CC', '4-hýdroxýhex-2-enal'],
  ['CCCC(C)C=O', '2-metýlpentanal'],
  ['CCC(C)(C)C=O', '2,2-dímetýlbútanal'],
  ['O=CCC(CC)=CC(=O)CCC', '3-etýl-5-oxóokt-3-enal'],
  // Keton
  ['CC(=O)CC', 'bútan-2-on'],
  ['CCC(=O)C(O)C(C)C', '4-hýdroxý-5-metýlhexan-3-on'],
  ['O=C1CC(CC)CC(C)C1', '3-etýl-5-metýlhringhexanon'],
  ['CC(O)C(=O)CC=O', '4-hýdroxý-3-oxópentanal'],
  ['CC(=O)C(c1ccccc1)CCC', '3-fenýlhexan-2-on'],
  ['O=C1CCCC1', 'hringpentanon'],
  ['OCC(=O)CC(O)CC', '1,4-díhýdroxýhexan-2-on'],
  // Karboxýlsýrur
  ['CCCC(=O)O', 'bútansýra'],
  ['OC(=O)C(CC)C(C)CC(C)=O', '2-etýl-3-metýl-5-oxóhexansýra'],
  ['OC(=O)CC=CC(O)C=O', '5-hýdroxý-6-oxóhex-3-ensýra'],
  // Esterar
  ['CCOC(=O)CCC(CC)CC', 'etýl-4-etýlhexanat'],
  ['CCCCOC(=O)C=CC(C)=O', 'bútýl-4-oxópent-2-enat'],
  ['CCCCOC(=O)CC(O)CC', 'bútýl-3-hýdroxýpentanat'],
  ['O=C(OC1CCCCC1)CC(=O)CC#CCC', 'hringhexýl-3-oxóokt-5-ýnat'],
];

/**
 * Two of the booklet's names list their side groups out of alphabetical order, against
 * its own rule. The engine writes them in order; `docs/REVIEW-QUEUE.md` C56 lists both.
 */
const BOOKLET_OUT_OF_ORDER: [string, string][] = [
  ['O=CC(C)C(=O)C(C)C1CCCCC1', '4-hringhexýl-2-metýl-3-oxópentanal'],
  ['OC(=O)CC(=O)C(C)CC', '4-metýl-3-oxóhexansýra'],
];

/** The names the game's own Stig 3 prints, and the smallest of each family. */
const SMALL: [string, string][] = [
  ['CO', 'metanól'],
  ['CCO', 'etanól'],
  ['CCCO', 'própan-1-ól'],
  ['CC(C)O', 'própan-2-ól'],
  ['CCCCO', 'bútan-1-ól'],
  ['C=O', 'metanal'],
  ['CC(C)=O', 'própanon'],
  ['OC=O', 'metansýra'],
  ['CC(=O)O', 'etansýra'],
  ['CC(=O)OC', 'metýletanat'],
  ['CCOC=O', 'etýlmetanat'],
  ['CCOC(=O)CCC', 'etýlbútanat'],
  ['OC1CCCCC1', 'hringhexanól'],
];

describe('names of the five families, read off the bonds', () => {
  it.each(BOOKLET)('%s is %s', (smiles, name) => {
    expect(nameOf(smiles)).toBe(name);
  });

  it.each(BOOKLET_OUT_OF_ORDER)('%s is %s, its side groups in alphabetical order', (s, name) => {
    expect(nameOf(s)).toBe(name);
  });

  it.each(SMALL)('%s is %s', (smiles, name) => {
    expect(nameOf(smiles)).toBe(name);
  });

  it('gives the same name however the molecule is written', () => {
    expect(nameOf('CCC(O)C=CC=O')).toBe('4-hýdroxýhex-2-enal');
    expect(nameOf('CC(C)C(O)C(=O)CC')).toBe('4-hýdroxý-5-metýlhexan-3-on');
    expect(nameOf('CCC(CC)CCC(=O)OCC')).toBe('etýl-4-etýlhexanat');
    expect(nameOf('O=C(O)CCC')).toBe('bútansýra');
  });

  it('leaves every hydrocarbon as it was', () => {
    expect(nameOf('CC(C)CCC')).toBe('2-metýlpentan');
    expect(nameOf('CC1CCCCC1')).toBe('metýlhringhexan');
    expect(nameOf('C=CC')).toBe('própen');
    expect(readOxygen(parseSmiles('C=CC#CCC'))).toEqual({
      groups: [],
      principal: null,
      carriers: [],
    });
  });
});

describe('which family the name ends on', () => {
  const principalOf = (smiles: string) => readOxygen(parseSmiles(smiles)).principal;

  it('is the highest the molecule holds: acid, ester, aldehyde, ketone, alcohol', () => {
    expect(principalOf('CC(O)CC')).toBe('alcohol');
    expect(principalOf('CC(O)C(C)=O')).toBe('ketone');
    expect(principalOf('CC(O)C(=O)CC=O')).toBe('aldehyde');
    expect(principalOf('CCCCOC(=O)C=CC(C)=O')).toBe('ester');
    expect(principalOf('OC(=O)CC=CC(O)C=O')).toBe('acid');
  });

  it('names a lower family in front, an OH as hýdroxý and a =O as oxó', () => {
    const mol = parseSmiles('OC(=O)CC=CC(O)C=O');
    const [parent] = parentCandidates(mol);
    const [order] = numberingsOf(mol, parent);
    const groups = sideGroupsOf(mol, parent).map((group) => ({
      name: group.name,
      number: order.indexOf(group.at) + 1,
    }));
    expect(groups).toEqual([
      { name: 'hýdroxý', number: 5 },
      { name: 'oxó', number: 6 },
    ]);
  });

  it('reads an ester as two parts, the far side of its oxygen first and with no number', () => {
    const mol = parseSmiles('CCOC(=O)CCC(CC)CC');
    expect(esterAlkylOf(mol)?.name).toBe('etýl');
    expect(esterAlkylOf(parseSmiles('CCCC(=O)O'))).toBeNull();
    expect(read('CCOC(=O)CCC(CC)CC').parts).toEqual([
      { kind: 'alkyl', text: 'etýl' },
      { kind: 'locants', text: '4' },
      { kind: 'group', text: 'etýl' },
      { kind: 'stem', text: 'hex' },
      { kind: 'ending', text: 'an' },
      { kind: 'suffix', text: 'at' },
    ]);
  });

  it('puts the family ending last, its number directly before it', () => {
    expect(read('CC(O)CC=CC').parts).toEqual([
      { kind: 'stem', text: 'hex' },
      { kind: 'locants', text: '4' },
      { kind: 'ending', text: 'en' },
      { kind: 'locants', text: '2' },
      { kind: 'suffix', text: 'ól' },
    ]);
  });
});

describe('the main chain carries the group the name ends on', () => {
  it('is not the longest chain where that one misses the group', () => {
    // Seven carbons in a row, and the OH on a branch of two: the name is built on the
    // chain through the OH carbon.
    const mol = parseSmiles('CCCC(C(C)O)CCC');
    const [parent] = parentCandidates(mol);
    expect(parent.atoms).toHaveLength(6);
    expect(nameOf('CCCC(C(C)O)CCC')).toBe('3-própýlhexan-2-ól');
  });

  it('is the chain, not a larger ring beside it', () => {
    expect(nameOf('OCCc1ccccc1')).toBe('2-fenýletan-1-ól');
    expect(nameOf('CC(=O)C1CCCCC1')).toBe('1-hringhexýletan-1-on');
  });

  it('is the ring where the ring carries it', () => {
    const mol = parseSmiles('CCCCCCCC1CCCC(O)C1');
    expect(parentCandidates(mol)[0].kind).toBe('ring');
    expect(nameOf('CCCCCCCC1CCCC(O)C1')).toBe('3-heptýlhringhexanól');
  });
});

describe('numbering with a group the name ends on', () => {
  it('gives that group the lowest number, before a double bond and before side groups', () => {
    expect(nameOf('C=CCCC(C)O')).toBe('hex-5-en-2-ól');
    expect(nameOf('CC(C)CCC(=O)CC')).toBe('6-metýlheptan-3-on');
    expect(nameOf('CC(C)C(C)CCO')).toBe('3,4-dímetýlpentan-1-ól');
  });

  it('starts a ring at the carbon that carries it', () => {
    expect(nameOf('CC1CCCCC1O')).toBe('2-metýlhringhexanól');
    expect(nameOf('CC1CCC(=O)CC1')).toBe('4-metýlhringhexanon');
  });

  it('writes the number of an alcohol or a ketone unless there is one place only', () => {
    expect(nameOf('CC(O)CO')).toBe('própan-1,2-díól');
    expect(nameOf('CCC(=O)CC')).toBe('pentan-3-on');
    expect(nameOf('C=CC(=O)O')).toBe('próp-2-ensýra');
  });

  it("agrees with the booklet's wording on the booklet's own molecules", () => {
    for (const [smiles] of [...BOOKLET, ...BOOKLET_OUT_OF_ORDER]) {
      const mol = parseSmiles(smiles);
      for (const parent of parentCandidates(mol))
        expect(bookletNumberingAgrees(mol, parent), smiles).toBe(true);
    }
  });
});

describe('what it refuses, since the booklet has no name for it', () => {
  const refused: [string, string, RegExp][] = [
    ['an ether', 'CCOCC', /no ester/],
    ['two oxygens in a row', 'COOC', /bonded to each other/],
    ['two OH on one carbon', 'CC(O)O', /two OH groups/],
    ['carbon dioxide', 'O=C=O', /two double bonds to oxygen/],
    ['an OH on a benzene ring', 'Oc1ccccc1', /benzene ring/],
    ['an OH on a carbon of a double bond', 'C=C(O)C', /double or triple bond/],
    ['an acid straight on a benzene ring', 'OC(=O)c1ccccc1', /straight on a ring/],
    ['an aldehyde straight on a ring', 'O=CC1CCCCC1', /straight on a ring/],
    ['an acid and an ester', 'OC(=O)CC(=O)OC', /an acid and an ester/],
    ['two aldehydes', 'O=CCCC=O', /more than one aldehyde/],
    ['two ketones', 'CC(=O)CC(C)=O', /more than one ketone/],
    ['an anhydride', 'CC(=O)OC(C)=O', /both carry =O/],
    ['a carbonate', 'COC(=O)OC', /two more oxygens/],
    ['a ring with a double bond and a ketone', 'O=C1C=CCCC1', /ring with a multiple bond/],
    ['an OH off the main chain', 'CC(CO)CCC(=O)O', /not on the main chain/],
    ['an OH on an ester`s far side', 'OCCOC(C)=O', /not on the main chain/],
    ['alcohols on a ring and on its side chain', 'OCC1CCCC(O)C1', /carries every group/],
    ['four OH groups', 'OCC(O)C(O)CO', /more OH groups/],
    ['water', 'O', /bonded to nothing/],
  ];

  it.each(refused)('%s', (_, smiles, why) => {
    expect(() => nameMolecule(parseSmiles(smiles))).toThrow(why);
  });

  it('refuses an oxygen in a ring or with three bonds when the line is read', () => {
    expect(() => parseSmiles('C1CCOC1')).toThrow(/oxygen in a ring/);
    expect(() => parseSmiles('C#O')).toThrow(/more than two bonds/);
    expect(() => parseSmiles('CO(C)C')).toThrow(/more than two bonds/);
  });
});
