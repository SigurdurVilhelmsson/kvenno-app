import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { nameMolecule } from '@shared/engine/iupac';
import { CHAIN_STEMS } from '@shared/engine/organicStems';

import { molecules } from '../components/Level2';
import { LEVEL3_CHALLENGES, LEVEL3_EXTRA_ITEMS, LEVEL3_ITEMS } from '../components/Level3';
import { BUILD_CHALLENGES } from '../components/StructureFromNameChallenge';
import { PRACTICES } from '../data/naming-practice';
import { BOND_ENDINGS, nameChain, numbered, type BondType } from '../utils/naming';

/**
 * How the game writes a name (Siggi, 2026-12-23: "Use the IUPAC numbering and hyphen rules,
 * and the Icelandic endings, per the booklet", the class's naming handout for the IUPAC week):
 *
 * 1. a number stands directly before the part of the name it places: the bond's before the
 *    ending, the alcohol's before `-ól`, a side group's before the side group;
 * 2. a hyphen stands only between a number and a letter, so a side group joins the chain's
 *    name with none;
 * 3. a ketone ends in `-on` and an ester in `-at`.
 *
 * Until then the game wrote the textbook's forms, with the bond's number in front of the
 * whole name and the endings with an accented ó. Two forms in one game is what this guards
 * against: every name the game prints, and every text it teaches with, is held to the three
 * rules. A typed name is still read in either form (`name-check.test.ts`).
 */

const STEM = Object.values(CHAIN_STEMS).join('|');
/** A number in front of a chain's name, placing its bond, its OH or its C=O. */
const NUMBER_IN_FRONT = new RegExp(
  `(?<![\\wáéíóúýþæö-])\\d-(?:${STEM})(?:en|ýn|an[óo]l|an[óo]n)`,
  'i'
);
/** The textbook's endings for a ketone and an ester. */
const ACCENTED_ENDING = /(?:an|en)(?:ón|óat)(?![a-záéíóúýþæö])/i;
/**
 * A side group set off from the chain by a hyphen, or `hring` from the chain it closes.
 * The booklet's own names have both (`1-etýl-3-metýl-hringpentan`).
 */
const HYPHEN_AFTER_GROUP =
  /(?:metýl|etýl|própýl|bútýl|pentýl|hexýl|fenýl|hring)-(?=[a-záéíóúýþæö])/i;

const RULES: [what: string, pattern: RegExp][] = [
  ['a number in front of the name', NUMBER_IN_FRONT],
  ['the ending -ón or -óat', ACCENTED_ENDING],
  ['a hyphen between a side group and the chain', HYPHEN_AFTER_GROUP],
];

const broken = (text: string): string[] =>
  RULES.filter(([, pattern]) => pattern.test(text)).map(([what]) => what);

describe('the rules catch the forms the game no longer writes', () => {
  it('fails each old form', () => {
    for (const old of ['1-búten', '2-Pentýn', 'Í 2-búteni', '1-própanól', '2-bútanón']) {
      expect(broken(old), old).toContain('a number in front of the name');
    }
    for (const old of ['própanón', 'metýletanóat', 'Etýlmetanóat væri']) {
      expect(broken(old), old).toContain('the ending -ón or -óat');
    }
    for (const old of [
      '2-metýl-pentan',
      '3-etýl-hexan',
      '1-etýl-3-metýl-hringpentan',
      '3-hringbútýl-hexan',
      'hring-hexan',
      '4-fenýl-heptan',
      '1,4-dímetýl-bensen',
    ]) {
      expect(broken(old), old).toContain('a hyphen between a side group and the chain');
    }
  });

  it('passes the forms it writes, and the words the ruling left alone', () => {
    for (const fine of [
      'bút-1-en',
      'pent-2-ýn',
      'Í bút-2-eni',
      'cis-bút-2-en',
      'própan-1-ól',
      'PRÓPAN-1-ÓL',
      'bútan-2-on',
      'própanon',
      'metýletanat',
      '2-metýlpentan',
      '2,2,4-trímetýlpentan',
      '4-metýlpent-1-en',
      '4-etýl-2-metýlhexan',
      '1-etýl-3-metýlhringpentan',
      '3-hringbútýlhexan',
      'með hring- fyrir framan',
      '3-metýlhexa-1,4-díen',
      'hex-1-en-3-ýn',
      '3-metýlhringhexen',
      '1-etýl-3-metýlbensen',
      '4-fenýl-2-metýlheptan',
      // Not ruled on: the family word, the common names, the carbonyl group.
      'Ketón (C–CO–C)',
      'asetón',
      'metýlasetat',
      'karbónýlhópur',
      'metýl- og etýlhópar',
    ]) {
      expect(broken(fine), fine).toEqual([]);
    }
  });
});

describe('one function writes a numbered name', () => {
  it('puts the number before the ending, between two hyphens, and leaves it out when null', () => {
    expect(numbered('bút', 1, 'en')).toBe('bút-1-en');
    expect(numbered('própan', 2, 'ól')).toBe('própan-2-ól');
    expect(numbered('próp', null, 'en')).toBe('própen');
  });

  it('names every chain the Sameindasmiður can build in that form', () => {
    for (let carbons = 2; carbons <= 8; carbons++) {
      for (const type of ['double', 'triple'] as const) {
        for (let position = 1; position < carbons; position++) {
          const { name, principal } = nameChain({
            carbons,
            bonds: [{ position, type }],
            branches: [],
          });
          const expected =
            carbons < 4
              ? `${CHAIN_STEMS[carbons]}${BOND_ENDINGS[type]}`
              : `${CHAIN_STEMS[carbons]}-${principal!.locant}-${BOND_ENDINGS[type]}`;
          expect(name, `${carbons} carbons, ${type} at ${position}`).toBe(expected);
          expect(broken(name), name).toEqual([]);
        }
      }
    }
  });

  it('joins a side group to the chain with no hyphen', () => {
    const branched = (bonds: { position: number; type: BondType }[], branches: number[]) =>
      nameChain({ carbons: 5, bonds, branches }).name;
    expect(branched([], [2])).toBe('2-metýlpentan');
    expect(branched([], [2, 3])).toBe('2,3-dímetýlpentan');
    expect(branched([{ position: 1, type: 'double' }], [4])).toBe('4-metýlpent-1-en');
    expect(branched([{ position: 2, type: 'triple' }], [4])).toBe('4-metýlpent-2-ýn');
  });
});

describe('every name the game asks for is in the one form', () => {
  it('part 2: the number of a double or triple bond stands before the ending', () => {
    const ENDING = { alkane: 'an', alkene: 'en', alkyne: 'ýn' } as const;
    for (const molecule of molecules) {
      expect(broken(molecule.correctName), molecule.correctName).toEqual([]);
      if (molecule.branches?.length) continue;
      const number = molecule.doublePosition ?? molecule.triplePosition;
      const stem = CHAIN_STEMS[molecule.carbons];
      const expected =
        molecule.type !== 'alkane' && molecule.carbons >= 4
          ? `${stem}-${number}-${ENDING[molecule.type]}`
          : `${stem}${ENDING[molecule.type]}`;
      expect(molecule.correctName).toBe(expected);
    }
  });

  // The hint prints no name since 2026-12-24 (`hints.test.tsx`), so only the name is held here.
  it('Byggja sameindir: likewise', () => {
    for (const challenge of BUILD_CHALLENGES) {
      expect(broken(challenge.name), challenge.name).toEqual([]);
      const bond = challenge.target.bonds[0];
      const stem = CHAIN_STEMS[challenge.target.carbons];
      const ending = BOND_ENDINGS[bond?.type ?? 'single'];
      const expected =
        bond && challenge.target.carbons >= 4
          ? `${stem}-${bond.position}-${ending}`
          : `${stem}${ending}`;
      expect(challenge.name).toBe(expected);
    }
  });

  it('part 3: every question, option and reason', () => {
    for (const challenge of LEVEL3_CHALLENGES) {
      expect(broken(challenge.question), challenge.question).toEqual([]);
    }
    // The eleven counted questions and the seven of the Ítarefni.
    const items = [...LEVEL3_ITEMS, ...LEVEL3_EXTRA_ITEMS];
    expect(items).toHaveLength(LEVEL3_CHALLENGES.length);
    for (const item of items) {
      for (const option of item.options) {
        expect(broken(option.text), option.text).toEqual([]);
        expect(broken(option.explanation), option.explanation).toEqual([]);
      }
    }
    const names = items.flatMap((item) => item.options.map((o) => o.text));
    for (const name of [
      'própan-1-ól',
      'bútan-1-ól',
      'própanon',
      'metýletanat',
      'etýlmetanat',
      'cis-bút-2-en',
      'trans-bút-2-en',
      'bút-1-en',
      'bút-2-ýn',
      'pent-2-en',
      'pent-1-en',
    ]) {
      expect(names, name).toContain(name);
    }
  });
});

describe('the names built from a drawing', () => {
  it('are in the one form, every molecule of every practice', () => {
    const drawn = Object.values(PRACTICES).flatMap((practice) => [
      practice.predict,
      ...(practice.further ?? []),
      ...practice.molecules,
    ]);
    expect(drawn.length).toBeGreaterThanOrEqual(62);
    for (const mol of drawn) {
      const { name } = nameMolecule(mol);
      expect(broken(name), name).toEqual([]);
      // A hyphen only between a number and a letter, and never two in a row. Two signs count as
      // numbers: `tert-`, which says how a side group branches, and `N-`, its place on nitrogen.
      const plain = name.replace(/tert-(?=b)/, '').replace(/^N(?=[-,])/, '1');
      expect(plain, name).not.toMatch(/[a-záéíóúýþæö]-[a-záéíóúýþæö]|--|^-|-$/i);
    }
  });
});

describe('no screen teaches with the other form', () => {
  const SRC = resolve(__dirname, '..');
  const FILES = ['components', 'data', 'utils'].flatMap((dir) =>
    readdirSync(join(SRC, dir))
      .filter((file) => /\.tsx?$/.test(file))
      .map((file) => join(dir, file))
  );
  /** What is printed: the source without its comments, where the older forms are history. */
  const printed = (file: string) =>
    readFileSync(join(SRC, file), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|\s)\/\/.*$/gm, '$1');

  it('reads every component, data file and helper', () => {
    expect(FILES.length).toBeGreaterThanOrEqual(15);
    expect(FILES).toContain(join('components', 'Level3.tsx'));
    expect(FILES).toContain(join('components', 'ChainScreen.tsx'));
  });

  it('finds none of the three in what the game prints', () => {
    const found = FILES.flatMap((file) =>
      printed(file)
        .split('\n')
        .flatMap((line) => broken(line).map((what) => `${file}: ${what}: ${line.trim()}`))
    );
    expect(found).toEqual([]);
  });
});
