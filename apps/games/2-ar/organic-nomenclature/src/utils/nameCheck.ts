/**
 * What part 2 says about a name a student built from parts, or typed, for a drawn molecule.
 *
 * A name is taken apart into what each part stands for (the carbons of the chain, the kind
 * of bond, the bond's number, a side group and its number) and each is compared with the
 * molecule itself, never with the spelling of the key. So the first verdict on a wrong name
 * can say which part to look at again without printing the name, and a typed name and a
 * built one are judged by one rule.
 */

import { CHAIN_STEMS } from '@shared/engine/organicStems';

import { BOND_ENDINGS, type BondType } from './naming';
import type { OrganicBranch } from './organicConverter';

export type MoleculeType = 'alkane' | 'alkene' | 'alkyne';

/** What the check needs of a molecule in the pool. */
export interface NamedMolecule {
  type: MoleculeType;
  /** Carbons in the longest chain. */
  carbons: number;
  correctName: string;
  doublePosition?: number;
  triplePosition?: number;
  branches?: OrganicBranch[];
}

/** A name taken apart: by the parts placed, or read off what was typed. */
export interface NameAttempt {
  /** The carbons the prefix stands for. */
  carbons: number | null;
  type: MoleculeType | null;
  /** The number of the double or triple bond. */
  position: number | null;
  /** A side group and its number. Null when the name has none. */
  branch: { length: number; position: number | null } | null;
}

const BOND_OF: Record<MoleculeType, BondType> = {
  alkane: 'single',
  alkene: 'double',
  alkyne: 'triple',
};
const BOND_WORD: Record<MoleculeType, string> = {
  alkane: 'eintengi',
  alkene: 'tvítengi',
  alkyne: 'þrítengi',
};
/** Side groups as the names in this pool write them. */
const BRANCH_NAMES: Record<number, string> = { 1: 'metýl', 2: 'etýl' };

/** The prefix of an alkyl group of this many carbons. */
export function branchName(length: number): string {
  const name = BRANCH_NAMES[length];
  if (!name) throw new Error(`No branch name for a ${length}-carbon branch`);
  return name;
}

/** Every carbon in the molecule: the longest chain and its branches. */
export function totalCarbons(molecule: NamedMolecule): number {
  return molecule.carbons + (molecule.branches ?? []).reduce((sum, b) => sum + b.length, 0);
}

/**
 * The number a name needs for its double or triple bond, or null when it needs none: with
 * two or three carbons the bond has only one place to be.
 */
export function bondNumber(molecule: NamedMolecule): number | null {
  if (molecule.type === 'alkane' || molecule.carbons < 4) return null;
  return molecule.doublePosition ?? molecule.triplePosition ?? null;
}

// ---------------------------------------------------------------------------------------
// Reading a typed name
// ---------------------------------------------------------------------------------------

/** Lower case, no accents, no spaces, one kind of hyphen: `2-Metýl própan` is `2-metylpropan`. */
export function plain(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\s+/g, '');
}

const STEMS = Object.entries(CHAIN_STEMS)
  .map(([carbons, stem]) => ({ carbons: Number(carbons), stem: plain(stem) }))
  // Longest first, so that no stem is read as the start of another.
  .sort((a, b) => b.stem.length - a.stem.length);
const ENDINGS = (Object.keys(BOND_OF) as MoleculeType[]).map((type) => ({
  type,
  ending: plain(BOND_ENDINGS[BOND_OF[type]]),
}));
const BRANCHES = Object.entries(BRANCH_NAMES).map(([length, name]) => ({
  length: Number(length),
  name: plain(name),
}));

const NAME = new RegExp(
  `^(?:(?:(\\d+)-?)?(${BRANCHES.map((b) => b.name).join('|')})-?)?` +
    `(?:(\\d+)-)?(${STEMS.map((s) => s.stem).join('|')})` +
    `(?:-(\\d+)-)?(${ENDINGS.map((e) => e.ending).join('|')})$`
);

/**
 * A typed name taken apart, or null when it is not a name of this kind at all. Accents and
 * capitals do not matter. The bond's number may stand before the ending (`bút-1-en`), as
 * the game and the class's booklet write it, or in front of the name (`1-búten`), as the
 * textbook does, and a side group may be set off by a hyphen (`2-metýl-pentan`), as the
 * booklet writes it: a student who learnt either form is not marked wrong for it.
 */
export function readName(text: string): NameAttempt | null {
  const match = NAME.exec(plain(text));
  if (!match) return null;
  const [, branchAt, branch, front, stem, infix, ending] = match;
  // Two numbers for one bond is not a name.
  if (front && infix) return null;
  const number = front ?? infix;
  return {
    carbons: STEMS.find((s) => s.stem === stem)!.carbons,
    type: ENDINGS.find((e) => e.ending === ending)!.type,
    position: number ? Number(number) : null,
    branch: branch
      ? {
          length: BRANCHES.find((b) => b.name === branch)!.length,
          position: branchAt ? Number(branchAt) : null,
        }
      : null,
  };
}

// ---------------------------------------------------------------------------------------
// Judging a name
// ---------------------------------------------------------------------------------------

export type NamePart =
  | 'prefix'
  | 'suffix'
  | 'position'
  | 'positionMissing'
  | 'positionExtra'
  | 'branchMissing'
  | 'branchExtra'
  | 'branchName'
  | 'branchPosition';

/** The parts of a name that do not fit the molecule, in the order a name is worked out. */
export function wrongParts(molecule: NamedMolecule, attempt: NameAttempt): NamePart[] {
  const wrong: NamePart[] = [];
  if (attempt.carbons !== molecule.carbons) wrong.push('prefix');
  if (attempt.type !== molecule.type) wrong.push('suffix');

  const number = bondNumber(molecule);
  if (number === null) {
    if (attempt.position !== null) wrong.push('positionExtra');
  } else if (attempt.position === null) {
    wrong.push('positionMissing');
  } else if (attempt.position !== number) {
    wrong.push('position');
  }

  const branch = molecule.branches?.[0] ?? null;
  if (!branch) {
    if (attempt.branch) wrong.push('branchExtra');
  } else if (!attempt.branch) {
    wrong.push('branchMissing');
  } else {
    if (attempt.branch.length !== branch.length) wrong.push('branchName');
    if (attempt.branch.position !== branch.atPosition) wrong.push('branchPosition');
  }
  return wrong;
}

/** What to look at again for one wrong part. Says what the part means, never what it is. */
function lookAgain(part: NamePart, branched: boolean): string {
  switch (part) {
    case 'prefix':
      return branched
        ? 'Forskeytið telur kolefnin í lengstu keðjunni, ekki öll kolefnin í sameindinni.'
        : 'Forskeytið ræðst af fjölda kolefna í keðjunni. Teldu kolefnin á myndinni.';
    case 'suffix':
      return 'Viðskeytið ræðst af því hvort tengin milli kolefnanna eru öll eintengi eða hvort eitt þeirra er tvítengi eða þrítengi.';
    case 'position':
      return 'Talan segir á hvaða kolefni tví- eða þrítengið byrjar, talið frá þeim enda sem gefur lægri tölu.';
    case 'positionMissing':
      return 'Í keðju með fjórum kolefnum eða fleiri þarf tölu sem segir hvar tví- eða þrítengið byrjar.';
    case 'positionExtra':
      return 'Hér þarf enga tölu: hún segir hvar tví- eða þrítengi byrjar og er aðeins notuð þegar staðirnir eru fleiri en einn.';
    case 'branchMissing':
      return 'Sameindin er greinótt: nafnið þarf að segja hvaða hliðarhópur er á lengstu keðjunni og við hvaða kolefni.';
    case 'branchExtra':
      return 'Í þessari sameind er enginn hliðarhópur: öll kolefnin eru í einni keðju.';
    case 'branchName':
      return 'Nafn hliðarhóps ræðst af fjölda kolefna í honum.';
    case 'branchPosition':
      return 'Talan framan við hliðarhópinn segir við hvaða kolefni keðjunnar hann er tengdur, talið frá þeim enda sem gefur lægri tölu.';
  }
}

/** The first verdict on a wrong name: which parts to look at again, without the answer. */
export function nameHint(molecule: NamedMolecule, attempt: NameAttempt): string {
  const branched = (molecule.branches?.length ?? 0) > 0;
  return wrongParts(molecule, attempt)
    .map((part) => lookAgain(part, branched))
    .join(' ');
}

/**
 * How the name is put together, part by part: shown with a right answer, and with the name
 * once the second try has gone wrong too.
 */
export function explainName(molecule: NamedMolecule): string {
  // In the order the name is written: the stem, the bond's number, the ending.
  const number = bondNumber(molecule);
  const parts = [
    `${CHAIN_STEMS[molecule.carbons]} (${molecule.carbons} kolefni)`,
    ...(number !== null ? [`staðsetningartala ${number}`] : []),
    `${BOND_ENDINGS[BOND_OF[molecule.type]]} (${BOND_WORD[molecule.type]})`,
  ];
  const branches = molecule.branches ?? [];
  for (const branch of branches) {
    parts.push(`${branchName(branch.length)}hópur á kolefni ${branch.atPosition}`);
  }
  // A branched molecule's explanation used to stop at the chain and the bond, so
  // 2-metýlprópan read as plain própan (decisions item 92).
  const longest =
    branches.length > 0
      ? ` Forskeytið telur kolefnin í lengstu keðjunni, ${molecule.carbons}, ekki öll ${totalCarbons(
          molecule
        )} kolefnin í sameindinni.`
      : '';
  return `${parts.join(' + ')}.${longest}`;
}
