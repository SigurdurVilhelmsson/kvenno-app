/**
 * The name of a molecule, worked out from its bonds as the class's naming booklet teaches
 * it: find the main chain or ring, number it, name what hangs on it.
 *
 * A practice stores a molecule and never a name (`molecule.ts`). Everything a screen asks
 * about comes from here: which atoms may be marked as the main chain or ring
 * (`parentCandidates`), where the numbers may start (`numberingsOf`), and the parts of the
 * name in order (`nameMolecule`). So the drawing, the right answer and the explanation are
 * one reading of one molecule.
 *
 * **What it names:** alkanes with unbranched side groups and the two branched ones the
 * booklet names (`ísóprópýl`, `tert-bútýl`), rings and rings as side groups (`hringbútýl`),
 * chains and rings with double bonds, chains with triple bonds, and benzene with side groups
 * or as the side group `fenýl`. That is the booklet's hydrocarbon part. Then halogens
 * (`klór`), the nitro group (`nítró`) and ethers (`metoxý`), which are side groups with no
 * ending of their own, and its seven families that have one (`families.ts`): alcohols,
 * aldehydes, ketones, carboxylic acids, esters, amines and amides, with a lower family named
 * in front as `hýdroxý`, `oxó`
 * or `amínó`.
 *
 * **It refuses instead of guessing.** A molecule outside that grammar throws, and so does
 * one that sits on a rule the booklet does not settle:
 *
 * - a ring and a chain of the same size, or a ring that is larger while the chain holds
 *   the multiple bond (the booklet names a ring as a side group only on "a long chain");
 * - main chains of equal rank that would give different names;
 * - any other branched side group, a side group with a multiple bond or with a group of its
 *   own, rings that share an atom;
 * - a family's group that is not on the main chain or ring;
 * - a ring that holds both a multiple bond and the group the name ends on.
 *
 * `nameMolecule` runs when the data is loaded, so a molecule like that fails the tests and
 * never reaches a student.
 *
 * **The rules, in the order they are applied.**
 *
 * 1. The main chain or ring is the one that carries the group the name ends on, the
 *    highest family the molecule holds ("þessi hópur ræður mestu"). Among chains that do,
 *    and in a hydrocarbon, it is the chain with the most double and triple bonds, then the
 *    longest (the booklet's `3-hringpentýl-2-própýldek-1-en` has a longer chain that
 *    misses the double bond), then the one with the most side groups. In a hydrocarbon a
 *    ring is the parent when it is larger than that chain. A halogen or an ether changes
 *    none of this.
 * 2. Numbers: the group the name ends on gets the lowest numbers; then the multiple bonds,
 *    double before triple at a tie; then the side groups, compared number by number from
 *    the lowest; then the side group that comes first in the alphabet gets the lower
 *    number. In a ring a double bond is always counted across, so it lies between carbons
 *    1 and 2. Benzene's bonds are never counted.
 * 3. Side groups are written in alphabetical order, `dí`, `trí` and `tert-` not counted,
 *    each with its numbers. One side group alone on a ring with no double bond takes no
 *    number, unless the ring carries the group the name ends on, which is then at carbon 1.
 *    Neither does one alone on a chain of one or two carbons (`klóretan`). A carbon group on
 *    the nitrogen of an amine or an amide has `N` where the others have a number
 *    (`N,3-dímetýlbútanamíð`).
 * 4. The ending for the family comes last, after `an`, `en` or `ýn`: `ól`, `al`, `on`,
 *    `sýra`, `at`, `amín`, `amíð`. An acid's, an ester's, an amide's and an aldehyde's
 *    carbon is always carbon 1 and takes no number. The others' number is written, except
 *    where there is one place only and nothing else to number: `metanól`, `etanól`,
 *    `própanon`, and one such group on a ring (`hringpentanon`). An ester's other part, the
 *    group on the far side of its oxygen, stands first in the name with no number
 *    (`etýlbútanat`).
 *
 * **The booklet says "lowest sum" where step 2 compares number by number.** The two agree
 * on almost every molecule a class meets; `bookletNumberingAgrees` says whether they agree
 * on a given one, and the data test keeps every practice molecule to those.
 *
 * **Name form** (Siggi, 2026-12-23): a number stands directly before the part it places,
 * and a hyphen only between a number and a letter: `3,5-dímetýlhex-1-en`,
 * `1-etýl-3-metýlhringpentan`, `4-hýdroxýhex-2-enal`. `joinParts` is the one place that
 * is written. The `N` that places a group on a nitrogen is written as a number is, and
 * `tert-bútýl` keeps the hyphen it has in the booklet.
 */

import { readFamilies, type Family } from './families';
import { bondBetween, isHalogen, neighbours, type Halogen, type Molecule } from './molecule';
import { BRANCH_MULTIPLIERS, CHAIN_STEMS } from './organicStems';

/** The main chain or ring of a name. */
export interface Parent {
  kind: 'chain' | 'ring';
  /** A chain's atoms from one end to the other; a ring's in the order round it. */
  atoms: number[];
  /** A benzene ring. */
  aromatic: boolean;
}

export type PartKind =
  /** An ester's group on the far side of its oxygen, first in the name: `etýl`. */
  | 'alkyl'
  /** One or more numbers: `2`, `3,5`; and `N`, `N,3` for a group on a nitrogen. */
  | 'locants'
  /** A side group with its multiplier: `metýl`, `dímetýl`, `hringbútýl`, `fenýl`, `oxó`. */
  | 'group'
  /** `hring`, in front of a ring's stem. */
  | 'ring'
  /** The stem that counts the carbons: `pent`, and `penta` before `díen`. */
  | 'stem'
  /** What the bonds make the name end on: `an`, `en`, `díen`, `ýn`. */
  | 'ending'
  /** What the highest family adds after it: `ól`, `díól`, `al`, `on`, `sýra`, `amín` … */
  | 'suffix'
  /** `bensen`, which takes no stem and no ending. */
  | 'whole';

export interface NamePart {
  kind: PartKind;
  text: string;
}

export interface SideGroup {
  /** The parent atom it hangs on, or the nitrogen for a group on one. */
  at: number;
  /** Its name without multiplier: `metýl`, `hringbútýl`, `fenýl`, `klór`, `metoxý`, `oxó`. */
  name: string;
  /** Its own atoms. */
  atoms: number[];
}

/** A lower family's OH on the main chain, named in front as a side group. */
export const HYDROXY = 'hýdroxý';
/** A lower family's =O on the main chain, named in front as a side group. */
export const OXO = 'oxó';

/** An NH₂ on the main chain below the group the name ends on, named as a side group. */
export const AMINO = 'amínó';

/** The three-carbon group held by its middle carbon, own name `própan-2-ýl`. */
export const ISOPROPYL = 'ísóprópýl';
/** The four-carbon group held by the carbon the other three are on. */
export const TERT_BUTYL = 'tert-bútýl';

/** The halogens as side groups: their Icelandic names, with no ending added. */
export const HALOGEN_NAMES: Record<Halogen, string> = {
  F: 'flúor',
  Cl: 'klór',
  Br: 'bróm',
  I: 'joð',
};

/** What stands in front of a group on a nitrogen, where another has a number. */
export const ON_NITROGEN = 'N';

/** What each family makes the name end on. */
export const FAMILY_SUFFIX: Record<Family, string> = {
  acid: 'sýra',
  ester: 'at',
  amide: 'amíð',
  aldehyde: 'al',
  ketone: 'on',
  alcohol: 'ól',
  amine: 'amín',
};

export interface Named {
  name: string;
  parts: NamePart[];
  /** Every main chain or ring that gives this name; any of them may be marked. */
  parents: Parent[];
}

const ICELANDIC = 'aábdðeéfghiíjklmnoóprstuúvxyýþæö';

/** Alphabetical order as the Icelandic alphabet has it, letter by letter. */
export function compareIcelandic(a: string, b: string): number {
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i++) {
    const difference = ICELANDIC.indexOf(a[i]) - ICELANDIC.indexOf(b[i]);
    if (difference !== 0) return difference;
  }
  return a.length - b.length;
}

/** What the alphabet reads of a side group's name: `tert-bútýl` stands under b. */
export const alphabetKey = (group: string): string => group.replace(/^tert-/, '');

/** The order side groups are cited in: the alphabet's, `tert-` not counted. */
export const compareGroups = (a: string, b: string): number =>
  compareIcelandic(alphabetKey(a), alphabetKey(b));

function stemOf(mol: Molecule, carbons: number): string {
  const stem = CHAIN_STEMS[carbons];
  if (!stem) throw new Error(`"${mol.smiles}": no stem for ${carbons} carbons`);
  return stem;
}

const isAromaticRing = (mol: Molecule, ring: number[]) => mol.atoms[ring[0]].aromatic;

/** The pairs of neighbours along a parent: a chain's links, and a ring's closing one too. */
function links(parent: Parent): [number, number][] {
  const pairs: [number, number][] = [];
  for (let i = 0; i + 1 < parent.atoms.length; i++)
    pairs.push([parent.atoms[i], parent.atoms[i + 1]]);
  if (parent.kind === 'ring') pairs.push([parent.atoms[parent.atoms.length - 1], parent.atoms[0]]);
  return pairs;
}

/** How many double and how many triple bonds a parent holds. Benzene holds neither. */
export function unsaturation(mol: Molecule, parent: Parent): { double: number; triple: number } {
  let double = 0;
  let triple = 0;
  for (const [a, b] of links(parent)) {
    const bond = bondBetween(mol, a, b);
    if (!bond || bond.aromatic) continue;
    if (bond.order === 2) double += 1;
    if (bond.order === 3) triple += 1;
  }
  return { double, triple };
}

/** Every chain through the carbons that stand in no ring, each written once. */
function chainsOf(mol: Molecule): Parent[] {
  const open = (id: number) => mol.atoms[id].element === 'C' && mol.ringOf[id] === null;
  const chains: Parent[] = [];
  const extend = (path: number[]) => {
    if (path[0] <= path[path.length - 1])
      chains.push({ kind: 'chain', atoms: [...path], aromatic: false });
    for (const next of neighbours(mol, path[path.length - 1])) {
      if (!open(next.atom) || path.includes(next.atom)) continue;
      path.push(next.atom);
      extend(path);
      path.pop();
    }
  };
  for (const atom of mol.atoms) if (open(atom.id)) extend([atom.id]);
  return chains;
}

/**
 * The main chains or the main ring of a molecule: every parent of the highest rank. More
 * than one comes back where chains tie (a chain that ends in a fork may end on either
 * arm); `nameMolecule` checks that they all give one name.
 */
export function parentCandidates(mol: Molecule): Parent[] {
  const refuse = (why: string): never => {
    throw new Error(`"${mol.smiles}": ${why}`);
  };
  const multiple = (parent: Parent) => {
    const { double, triple } = unsaturation(mol, parent);
    return double + triple;
  };

  // Rule 1 among chains: most multiple bonds, then longest, then most double bonds, then
  // most side groups (counted by what hangs on the chain, whether or not it has a name).
  const chains = chainsOf(mol);
  const hanging = (chain: Parent) =>
    chain.atoms.reduce(
      (sum, id) =>
        sum + neighbours(mol, id).filter((next) => !chain.atoms.includes(next.atom)).length,
      0
    );
  const rank = (chain: Parent) => [
    multiple(chain),
    chain.atoms.length,
    unsaturation(mol, chain).double,
    hanging(chain),
  ];
  const better = (a: number[], b: number[]) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  };
  let best: Parent[] = [];
  for (const chain of chains) {
    const against = best.length === 0 ? 1 : better(rank(chain), rank(best[0]));
    if (against > 0) best = [chain];
    else if (against === 0) best.push(chain);
  }

  const rings: Parent[] = mol.rings.map((atoms) => ({
    kind: 'ring',
    atoms,
    aromatic: isAromaticRing(mol, atoms),
  }));

  // The group the name ends on decides first: the parent is the chain or ring that carries
  // every one of them. A chain and a ring share no atom, so only one kind can.
  const { principal, carriers, groups } = readFamilies(mol);
  if (principal !== null) {
    const carries = (parent: Parent) => carriers.every((id) => parent.atoms.includes(id));
    const ring = rings.filter(carries);
    let chosen: Parent[] = ring;
    if (ring.length === 0) {
      for (const chain of chains.filter(carries)) {
        const against = chosen.length === 0 ? 1 : better(rank(chain), rank(chosen[0]));
        if (against > 0) chosen = [chain];
        else if (against === 0) chosen.push(chain);
      }
    } else if (multiple(ring[0]) > 0) {
      refuse('a ring with a multiple bond and the group the name ends on');
    }
    if (chosen.length === 0) refuse('no chain or ring carries every group the name ends on');
    for (const parent of chosen)
      if (groups.some((group) => !parent.atoms.includes(group.carbon)))
        refuse('a group of a lower family that is not on the main chain or ring');
    return chosen;
  }
  if (rings.length === 0) return best;

  // A ring against the best chain, and ring against ring: the larger is the parent.
  const largestRing = Math.max(...rings.map((ring) => ring.atoms.length));
  const chainLength = best.length > 0 ? best[0].atoms.length : 0;
  if (largestRing === chainLength) refuse('a ring and a chain of the same size');
  const winners =
    largestRing > chainLength ? rings.filter((ring) => ring.atoms.length === largestRing) : best;
  if (largestRing > chainLength && winners.length > 1) refuse('two rings of the same size');
  const losers = [...rings, ...best].filter((parent) => !winners.includes(parent));
  if (losers.some((parent) => multiple(parent) > multiple(winners[0])))
    refuse('the larger of ring and chain is not the one with the multiple bonds');
  return winners;
}

/** The atoms of one side group: everything reached from `start` without entering the parent. */
function branchFrom(mol: Molecule, start: number, parent: Set<number>): number[] {
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length > 0) {
    const at = queue.shift() as number;
    for (const next of neighbours(mol, at)) {
      if (parent.has(next.atom) || seen.has(next.atom)) continue;
      seen.add(next.atom);
      queue.push(next.atom);
    }
  }
  return [...seen];
}

/** The name of one side group, or a refusal where the booklet has no name for it. */
function groupName(mol: Molecule, atoms: number[], root: number): string {
  const refuse = (why: string): never => {
    throw new Error(`"${mol.smiles}": ${why}`);
  };
  const inside = new Set(atoms);
  const within = (id: number) => neighbours(mol, id).filter((next) => inside.has(next.atom));
  if (atoms.some((id) => mol.atoms[id].element !== 'C'))
    refuse('a side group with a group of its own has no name here');
  for (const id of atoms)
    if (within(id).some((next) => next.bond.order !== 1 && !next.bond.aromatic))
      refuse('a side group with a double or triple bond has no name here');

  if (atoms.every((id) => mol.ringOf[id] === null)) {
    // An unbranched chain held by its end: metýl, etýl, própýl …
    if (atoms.every((id) => within(id).length <= 2) && within(root).length <= 1)
      return `${stemOf(mol, atoms.length)}ýl`;
    // The two branched ones the booklet names: single carbons round the one that holds them.
    const single = within(root).length === atoms.length - 1;
    if (single && atoms.length === 3) return ISOPROPYL;
    if (single && atoms.length === 4) return TERT_BUTYL;
    return refuse('a branched side group has no name here');
  }
  const ring = mol.ringOf[root] === null ? null : mol.rings[mol.ringOf[root] as number];
  if (!ring || ring.length !== atoms.length)
    refuse('a side group that is more than one chain or one ring has no name here');
  return isAromaticRing(mol, ring as number[]) ? 'fenýl' : `hring${stemOf(mol, atoms.length)}ýl`;
}

/** An ether's smaller part with its oxygen: `metýl` becomes `metoxý`. */
function etherGroupName(mol: Molecule, atoms: number[], oxygen: number): string {
  const rest = atoms.filter((id) => id !== oxygen);
  const root = neighbours(mol, oxygen).find((next) => rest.includes(next.atom))!.atom;
  const alkyl = groupName(mol, rest, root);
  if (alkyl !== `${CHAIN_STEMS[rest.length]}ýl` || rest.length > 4)
    throw new Error(`"${mol.smiles}": an ether whose smaller part is no short chain`);
  return `${CHAIN_STEMS[rest.length]}oxý`;
}

/**
 * What hangs on a parent, in the order of the parent's atoms. The atoms of the group the
 * name ends on are not side groups; a lower family's are, as `hýdroxý`, `oxó` or `amínó`.
 * What hangs on an amine's or an amide's nitrogen comes from `nitrogenGroupsOf`.
 */
export function sideGroupsOf(mol: Molecule, parent: Parent): SideGroup[] {
  const inParent = new Set(parent.atoms);
  const { principal, groups: families, ethers } = readFamilies(mol);
  const groups: SideGroup[] = [];
  for (const at of parent.atoms) {
    const carried = families.find((group) => group.carbon === at);
    for (const next of neighbours(mol, at)) {
      if (inParent.has(next.atom)) continue;
      const { element } = mol.atoms[next.atom];
      if (isHalogen(element)) {
        groups.push({ at, name: HALOGEN_NAMES[element], atoms: [next.atom] });
        continue;
      }
      if (element === 'NO₂') {
        groups.push({ at, name: 'nítró', atoms: [next.atom] });
        continue;
      }
      if (ethers.some((ether) => ether.oxygen === next.atom)) {
        const atoms = branchFrom(mol, next.atom, inParent);
        groups.push({ at, name: etherGroupName(mol, atoms, next.atom), atoms });
        continue;
      }
      if (element !== 'C') {
        // An oxygen or a nitrogen here with no group of this carbon's is the far side of an
        // ester, an amide or a larger amine.
        if (!carried || !carried.atoms.includes(next.atom))
          throw new Error(`"${mol.smiles}": the main chain is on the far side of its group`);
        if (carried.family === principal) continue;
        if (carried.family === 'alcohol') groups.push({ at, name: HYDROXY, atoms: [next.atom] });
        else if (carried.family === 'amine') groups.push({ at, name: AMINO, atoms: [next.atom] });
        else if (carried.family === 'ketone' || carried.family === 'aldehyde')
          groups.push({ at, name: OXO, atoms: [next.atom] });
        else throw new Error(`"${mol.smiles}": a ${carried.family} below the name's ending`);
        continue;
      }
      if (next.bond.order !== 1)
        throw new Error(`"${mol.smiles}": a side group is held by a single bond`);
      const atoms = branchFrom(mol, next.atom, inParent);
      groups.push({ at, name: groupName(mol, atoms, next.atom), atoms });
    }
  }
  return groups;
}

/**
 * The carbon groups on the nitrogen of the amine or the amide the name ends on, each `at`
 * the nitrogen. Empty for any other molecule, and where the nitrogen holds hydrogen only.
 */
export function nitrogenGroupsOf(mol: Molecule): SideGroup[] {
  const { principal, groups } = readFamilies(mol);
  if (principal !== 'amine' && principal !== 'amide') return [];
  const main = groups.find((group) => group.family === principal)!;
  const nitrogen = main.atoms.find((id) => mol.atoms[id].element === 'N') as number;
  return main.onNitrogen!.map((root) => {
    const atoms = branchFrom(mol, root, new Set([nitrogen]));
    return { at: nitrogen, name: groupName(mol, atoms, root), atoms };
  });
}

/**
 * An ester's group on the far side of its oxygen (`etýl` in `etýlbútanat`), or null where
 * the name does not end on an ester.
 */
export function esterAlkylOf(mol: Molecule): SideGroup | null {
  const { principal, groups } = readFamilies(mol);
  if (principal !== 'ester') return null;
  const ester = groups.find((group) => group.family === 'ester')!;
  const root = ester.alkylRoot as number;
  const atoms = branchFrom(mol, root, new Set(ester.atoms));
  return { at: ester.carbon, name: groupName(mol, atoms, root), atoms };
}

/** Every way to number a parent: a chain from either end, a ring from any atom either way. */
function everyNumbering(mol: Molecule, parent: Parent): number[][] {
  const { atoms } = parent;
  if (parent.kind === 'chain')
    return atoms.length === 1 ? [[...atoms]] : [[...atoms], [...atoms].reverse()];
  const size = atoms.length;
  const orders: number[][] = [];
  for (let start = 0; start < size; start++) {
    for (const step of [1, -1]) {
      const order = atoms.map((_, k) => atoms[(((start + step * k) % size) + size) % size]);
      // A double bond in a ring is counted across: it never lies between the last carbon
      // and the first.
      const closing = bondBetween(mol, order[size - 1], order[0]);
      if (closing && !closing.aromatic && closing.order !== 1) continue;
      orders.push(order);
    }
  }
  return orders;
}

interface Locants {
  /** The numbers of the carbons that carry the group the name ends on, sorted. */
  principal: number[];
  /** The lower number of each double or triple bond, sorted. */
  multiple: number[];
  double: number[];
  triple: number[];
  /** Every side group's number, sorted. A group on a nitrogen has none. */
  groups: number[];
  /**
   * The side groups in alphabetical order, each with its sorted numbers and with how many
   * of its kind are on the nitrogen.
   */
  cited: { name: string; at: number[]; onNitrogen: number }[];
}

function locantsOf(mol: Molecule, parent: Parent, order: number[]): Locants {
  const position = new Map(order.map((id, index) => [id, index + 1]));
  const at = (id: number) => position.get(id) as number;
  const double: number[] = [];
  const triple: number[] = [];
  for (const [a, b] of links(parent)) {
    const bond = bondBetween(mol, a, b);
    if (!bond || bond.aromatic || bond.order === 1) continue;
    (bond.order === 2 ? double : triple).push(Math.min(at(a), at(b)));
  }
  const onNitrogen = nitrogenGroupsOf(mol).map((group) => group.name);
  const byName = new Map<string, number[]>(onNitrogen.map((name) => [name, []]));
  for (const group of sideGroupsOf(mol, parent))
    byName.set(group.name, [...(byName.get(group.name) ?? []), at(group.at)]);
  const ascending = (a: number, b: number) => a - b;
  const cited = [...byName.entries()]
    .map(([name, numbers]) => ({
      name,
      at: numbers.sort(ascending),
      onNitrogen: onNitrogen.filter((other) => other === name).length,
    }))
    .sort((a, b) => compareGroups(a.name, b.name));
  const { carriers } = readFamilies(mol);
  return {
    principal: carriers
      .filter((id) => position.has(id))
      .map(at)
      .sort(ascending),
    multiple: [...double, ...triple].sort(ascending),
    double: double.sort(ascending),
    triple: triple.sort(ascending),
    groups: cited.flatMap((group) => group.at).sort(ascending),
    cited,
  };
}

/** Compare two lists number by number; the first difference decides. */
function firstDifference(a: number[], b: number[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}

const sameOrder = (a: number[], b: number[]) => a.every((id, index) => id === b[index]);

/** Keep the numberings no other beats, by the given comparisons in turn. */
function lowest(
  mol: Molecule,
  parent: Parent,
  orders: number[][],
  keys: ((locants: Locants) => number[])[]
): number[][] {
  let kept = orders;
  for (const key of keys) {
    const scored = kept.map((order) => ({ order, score: key(locantsOf(mol, parent, order)) }));
    const least = scored.reduce((a, b) => (firstDifference(b.score, a.score) < 0 ? b : a));
    kept = scored
      .filter((entry) => firstDifference(entry.score, least.score) === 0)
      .map((entry) => entry.order);
  }
  return kept;
}

const PRINCIPAL_KEY = (l: Locants) => l.principal;
const BOND_KEYS = [(l: Locants) => l.multiple, (l: Locants) => l.double];
const CITED_KEY = (l: Locants) => l.cited.flatMap((group) => group.at);

/**
 * The right numberings of a parent, each as its atoms from carbon 1 on. More than one
 * comes back where the molecule is the same from both sides, and all of them give the
 * same numbers in the name.
 */
export function numberingsOf(mol: Molecule, parent: Parent): number[][] {
  return lowest(mol, parent, everyNumbering(mol, parent), [
    PRINCIPAL_KEY,
    ...BOND_KEYS,
    (l: Locants) => l.groups,
    CITED_KEY,
  ]);
}

/**
 * Whether the booklet's own wording picks the same numberings. For a chain it says to
 * count "from the end nearer the first side group"; for a ring and for benzene that "the
 * sum of the numbers is to be as low as possible", the alphabet deciding at a tie. The
 * group the name ends on and the multiple bonds come before both, there as here.
 */
export function bookletNumberingAgrees(mol: Molecule, parent: Parent): boolean {
  const afterBonds = lowest(mol, parent, everyNumbering(mol, parent), [
    PRINCIPAL_KEY,
    ...BOND_KEYS,
  ]);
  const sum = (l: Locants) => [l.groups.reduce((total, n) => total + n, 0)];
  const nearest = (l: Locants) => [l.groups[0] ?? 0];
  const first = lowest(mol, parent, afterBonds, [parent.kind === 'ring' ? sum : nearest]);
  // Two ends equally near a side group, with the next side groups at different numbers:
  // the booklet's sentence for a chain does not say which end to take.
  const sets = new Set(first.map((order) => locantsOf(mol, parent, order).groups.join(',')));
  if (parent.kind === 'chain' && sets.size > 1) return false;
  const booklet = lowest(mol, parent, first, [CITED_KEY]);
  const right = numberingsOf(mol, parent);
  return (
    booklet.length === right.length &&
    booklet.every((order) => right.some((other) => sameOrder(order, other)))
  );
}

/** The parts of the name a parent and one numbering of it give. */
export function partsWith(mol: Molecule, parent: Parent, order: number[]): NamePart[] {
  const refuse = (why: string): never => {
    throw new Error(`"${mol.smiles}": ${why}`);
  };
  const locants = locantsOf(mol, parent, order);
  const { double, triple, cited } = locants;
  const { principal } = readFamilies(mol);
  const size = parent.atoms.length;
  const parts: NamePart[] = [];
  const numbers = (list: (number | string)[]) =>
    parts.push({ kind: 'locants', text: list.join(',') });

  // An ester's far side comes first, with no number.
  const alkyl = esterAlkylOf(mol);
  if (alkyl) parts.push({ kind: 'alkyl', text: alkyl.name });

  // Side groups. One alone on a ring with no double bond has only one place to be, unless
  // the ring carries the group the name ends on: that one is carbon 1. On a chain of two
  // carbons one alone has one place too, and on a single carbon every group has.
  const alone =
    principal === null &&
    (parent.kind === 'ring'
      ? locants.groups.length === 1 && locants.multiple.length === 0
      : size === 1 || (size === 2 && locants.groups.length === 1));
  for (const group of cited) {
    if (!alone) numbers([...Array(group.onNitrogen).fill(ON_NITROGEN), ...group.at]);
    const times = BRANCH_MULTIPLIERS[group.onNitrogen + group.at.length];
    if (times === undefined) refuse('too many side groups of one kind');
    parts.push({ kind: 'group', text: `${times}${group.name}` });
  }

  if (parent.aromatic) {
    parts.push({ kind: 'whole', text: 'bensen' });
    return parts;
  }
  if (parent.kind === 'ring') parts.push({ kind: 'ring', text: 'hring' });
  const stem = stemOf(mol, size);
  // A bond that has only one place to be takes no number: eten, própen, hringhexen. With
  // a group at carbon 1 a bond in a chain of three has two places, so it is numbered.
  const onePlace = principal === null && (parent.kind === 'ring' ? double.length === 1 : size <= 3);
  if (triple.length > 0 && parent.kind === 'ring') refuse('a triple bond in a ring');
  if (double.length === 0 && triple.length === 0) {
    parts.push({ kind: 'stem', text: stem }, { kind: 'ending', text: 'an' });
  } else if (triple.length === 0 && double.length === 1) {
    parts.push({ kind: 'stem', text: stem });
    if (!onePlace) numbers(double);
    parts.push({ kind: 'ending', text: 'en' });
  } else if (triple.length === 0) {
    parts.push({ kind: 'stem', text: `${stem}a` });
    numbers(double);
    parts.push({ kind: 'ending', text: `${BRANCH_MULTIPLIERS[double.length]}en` });
  } else if (double.length === 0 && triple.length === 1) {
    parts.push({ kind: 'stem', text: stem });
    if (!onePlace) numbers(triple);
    parts.push({ kind: 'ending', text: 'ýn' });
  } else if (double.length === 1 && triple.length === 1) {
    parts.push({ kind: 'stem', text: stem });
    numbers(double);
    parts.push({ kind: 'ending', text: 'en' });
    numbers(triple);
    parts.push({ kind: 'ending', text: 'ýn' });
  } else {
    refuse('more multiple bonds than the booklet names');
  }

  if (principal !== null) {
    const held = locants.principal;
    const times = principal === 'alcohol' ? { 1: '', 2: 'dí', 3: 'trí' }[held.length] : '';
    if (times === undefined) refuse('more OH groups than the booklet names');
    // Carbon 1 by its nature: an acid, an ester, an aldehyde.
    const atTheEnd = principal !== 'alcohol' && principal !== 'ketone' && principal !== 'amine';
    if (atTheEnd && (parent.kind !== 'chain' || held[0] !== 1))
      refuse(`the ${principal} group is not carbon 1 of a chain`);
    // One place only, and nothing else on the chain to number against.
    const onlyPlace =
      held.length === 1 &&
      (parent.kind === 'ring' ||
        (locants.groups.length === 0 && size <= (principal === 'ketone' ? 3 : 2)));
    if (!atTheEnd && !onlyPlace) numbers(held);
    parts.push({ kind: 'suffix', text: `${times}${FAMILY_SUFFIX[principal]}` });
  }
  return parts;
}

/** Parts written as one name: a hyphen stands only between a number and a letter. */
export function joinParts(parts: NamePart[]): string {
  let name = '';
  parts.forEach((part, index) => {
    const before = parts[index - 1];
    if (before && (before.kind === 'locants') !== (part.kind === 'locants')) name += '-';
    name += part.text;
  });
  return name;
}

/**
 * The name of a molecule, with its parts and every parent that may be marked for it.
 * Throws where the molecule is outside the booklet's grammar or its parents and
 * numberings do not all give one name.
 */
export function nameMolecule(mol: Molecule): Named {
  readFamilies(mol);
  // Two double bonds on one carbon (an allene) are beyond the booklet.
  for (const atom of mol.atoms) {
    const doubles = neighbours(mol, atom.id).filter(
      (next) => next.bond.order === 2 && !next.bond.aromatic
    );
    if (doubles.length > 1) throw new Error(`"${mol.smiles}": two double bonds on one carbon`);
  }
  const parents = parentCandidates(mol);
  const readings = parents.flatMap((parent) =>
    numberingsOf(mol, parent).map((order) => partsWith(mol, parent, order))
  );
  const names = new Set(readings.map(joinParts));
  if (names.size !== 1)
    throw new Error(`"${mol.smiles}": more than one name: ${[...names].join(', ')}`);
  return { name: [...names][0], parts: readings[0], parents };
}
