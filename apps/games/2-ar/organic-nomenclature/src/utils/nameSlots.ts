/**
 * The three steps of the naming practices, and what the screen says at each.
 *
 * A student marks the chain or ring a name is built on, numbers it, and then builds the
 * name part by part from chips: a number, a side group, a number, a side group, the chain
 * or ring, the ending. Everything here is worked out from the engine's reading of the
 * molecule (`iupac.ts`), so the chips, the hints and the explanation cannot disagree with
 * the drawing. No name and no number is stored.
 *
 * A hint on a first wrong try says what a part means or which rule decides, never what
 * the part is.
 */

import {
  compareIcelandic,
  esterAlkylOf,
  FAMILY_SUFFIX,
  HYDROXY,
  joinParts,
  numberingsOf,
  OXO,
  sideGroupsOf,
  unsaturation,
  type NamePart,
  type Parent,
  type SideGroup,
} from './iupac';
import { bondBetween, neighbours, type Molecule } from './molecule';
import { BOND_ENDINGS, BRANCH_MULTIPLIERS, CHAIN_STEMS } from './naming';
import { readOxygen, type Family } from './oxygen';

/* ------------------------------------------------------------------------------------ */
/* Words                                                                                  */
/* ------------------------------------------------------------------------------------ */

/** `2 og 3`, `2, 2 og 4`, `etýl og metýl`. */
export function listed(items: readonly (string | number)[]): string {
  const words = items.map(String);
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} og ${words[words.length - 1]}`;
}

const WITH_CARBONS: Record<number, string> = {
  1: 'einu kolefni',
  2: 'tveimur kolefnum',
  3: 'þremur kolefnum',
  4: 'fjórum kolefnum',
  5: 'fimm kolefnum',
  6: 'sex kolefnum',
};

/** How many carbons, in the dative: `einu kolefni`, `sex kolefnum`. */
export const withCarbons = (count: number): string => WITH_CARBONS[count] ?? `${count} kolefnum`;

const sameSet = (a: readonly number[], marked: ReadonlySet<number>): boolean =>
  a.length === marked.size && a.every((id) => marked.has(id));

const capital = (text: string): string => `${text[0].toUpperCase()}${text.slice(1)}`;

/* ------------------------------------------------------------------------------------ */
/* Double and triple bonds                                                                */
/* ------------------------------------------------------------------------------------ */

export interface BondCount {
  double: number;
  triple: number;
}

const NO_BONDS: BondCount = { double: 0, triple: 0 };

/** The double and triple bonds of a molecule in the definite, as a sentence speaks of them. */
export interface BondWords {
  /** `tvítengið`, `tvítengin`, `tvítengið og þrítengið`. */
  nom: string;
  dat: string;
  plural: boolean;
}

/** Null where every bond is single. A benzene ring's bonds are not counted. */
export function bondWords({ double, triple }: BondCount): BondWords | null {
  if (double + triple === 0) return null;
  if (triple === 0)
    return double === 1
      ? { nom: 'tvítengið', dat: 'tvítenginu', plural: false }
      : { nom: 'tvítengin', dat: 'tvítengjunum', plural: true };
  if (double === 0)
    return triple === 1
      ? { nom: 'þrítengið', dat: 'þrítenginu', plural: false }
      : { nom: 'þrítengin', dat: 'þrítengjunum', plural: true };
  return { nom: 'tvítengið og þrítengið', dat: 'tvítenginu og þrítenginu', plural: true };
}

/** Every double and triple bond of the molecule, before a chain or ring is marked. */
export function bondCount(mol: Molecule): BondCount {
  // A C=O is no double bond of the chain: only bonds between two carbons are counted.
  const plain = mol.bonds.filter(
    (bond) =>
      !bond.aromatic && mol.atoms[bond.a].element === 'C' && mol.atoms[bond.b].element === 'C'
  );
  return {
    double: plain.filter((bond) => bond.order === 2).length,
    triple: plain.filter((bond) => bond.order === 3).length,
  };
}

/** A double or triple bond of a parent under a numbering: the two carbons it joins. */
export interface BondAt {
  order: 2 | 3;
  low: number;
  high: number;
}

/**
 * Where a parent's double and triple bonds lie under any numbering a student can pick,
 * also one that puts a ring's double bond between its last carbon and its first.
 */
export function bondsUnder(mol: Molecule, parent: Parent, order: readonly number[]): BondAt[] {
  const found: BondAt[] = [];
  const pairs = order.map((_, k) => [k, (k + 1) % order.length] as const);
  for (const [k, next] of parent.kind === 'ring' ? pairs : pairs.slice(0, -1)) {
    const bond = bondBetween(mol, order[k], order[next]);
    if (!bond || bond.aromatic || bond.order === 1) continue;
    found.push({ order: bond.order, low: Math.min(k, next) + 1, high: Math.max(k, next) + 1 });
  }
  return found.sort((a, b) => a.low - b.low);
}

const betweenCarbons = (bond: BondAt): string => `kolefna ${bond.low} og ${bond.high}`;

/** `tvítengið á milli kolefna 1 og 2 og þrítengið á milli kolefna 3 og 4`. */
function bondPlaces(bonds: readonly BondAt[]): string {
  const say = (list: BondAt[], one: string, many: string): string[] =>
    list.length === 0
      ? []
      : [`${list.length === 1 ? one : many} á milli ${listed(list.map(betweenCarbons))}`];
  return [
    ...say(
      bonds.filter((bond) => bond.order === 2),
      'tvítengið',
      'tvítengin'
    ),
    ...say(
      bonds.filter((bond) => bond.order === 3),
      'þrítengið',
      'þrítengin'
    ),
  ].join(' og ');
}

/** Where the double and triple bonds lie under a numbering, as a sentence. */
export function bondStatus(parent: Parent, bonds: readonly BondAt[]): string {
  if (bonds.length === 0) return '';
  const from = parent.kind === 'ring' ? 'Með þessari númeringu' : 'Talið frá þessum enda';
  return `${from} ${bonds.length === 1 ? 'er' : 'eru'} ${bondPlaces(bonds)}.`;
}

/* ------------------------------------------------------------------------------------ */
/* Step 1: the chain or ring the name is built on                                         */
/* ------------------------------------------------------------------------------------ */

export type ParentTrace =
  | { kind: 'right'; parent: Parent }
  /** The marked carbons do not hang together. */
  | { kind: 'apart' }
  /** A marked carbon is bonded to three marked carbons. */
  | { kind: 'forked' }
  /** An unbroken chain, shorter than the one the name is built on. */
  | { kind: 'short'; length: number }
  /** The name is built on a ring, and something else was marked. */
  | { kind: 'ring-wanted' }
  /** The ring and more besides. */
  | { kind: 'ring-extra' }
  /** The name is built on a chain, and a ring was marked. */
  | { kind: 'chain-wanted'; ring: number }
  /** An unbroken chain, long enough, that leaves a double or triple bond outside it. */
  | { kind: 'bond-out' }
  /** An unbroken chain that leaves out a carbon the group the name ends on is on. */
  | { kind: 'group-out' }
  /** Carbons marked on the far side of the oxygen that joins an ester's two parts. */
  | { kind: 'across-oxygen' }
  /** A chain as long as the right one that the name is still not built on. */
  | { kind: 'other' };

/** What the carbons a student marked are, measured against the parents the engine found. */
export function traceParent(
  mol: Molecule,
  parents: readonly Parent[],
  marked: ReadonlySet<number>
): ParentTrace {
  const right = parents.find((parent) => sameSet(parent.atoms, marked));
  if (right) return { kind: 'right', parent: right };

  const within = (id: number) =>
    neighbours(mol, id)
      .map((next) => next.atom)
      .filter((atom) => marked.has(atom));
  if (marked.size === 0) return { kind: 'other' };
  const alkyl = esterAlkylOf(mol);
  if (alkyl && alkyl.atoms.some((id) => marked.has(id))) return { kind: 'across-oxygen' };
  const [start] = marked;
  const seen = new Set<number>([start]);
  const queue = [start];
  while (queue.length > 0) {
    for (const next of within(queue.pop() as number)) {
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  if (seen.size < marked.size) return { kind: 'apart' };

  const target = parents[0];
  if (target.kind === 'ring') {
    const whole = target.atoms.every((id) => marked.has(id));
    return whole ? { kind: 'ring-extra' } : { kind: 'ring-wanted' };
  }
  const ring = mol.rings.find((atoms) => sameSet(atoms, marked));
  if (ring) return { kind: 'chain-wanted', ring: ring.length };
  if ([...marked].some((id) => within(id).length > 2)) return { kind: 'forked' };
  // Connected, no fork, not a ring: an unbroken chain, unless it closes on itself.
  const ends = [...marked].filter((id) => within(id).length <= 1).length;
  if (marked.size > 1 && ends === 0) return { kind: 'forked' };
  // The group the name ends on decides before length does.
  if (marked.size > 1 && readOxygen(mol).carriers.some((id) => !marked.has(id))) {
    return { kind: 'group-out' };
  }
  if (marked.size < target.atoms.length) return { kind: 'short', length: marked.size };
  const held = mol.bonds.filter(
    (bond) => !bond.aromatic && bond.order > 1 && marked.has(bond.a) && marked.has(bond.b)
  ).length;
  const wanted = unsaturation(mol, target);
  if (held < wanted.double + wanted.triple) return { kind: 'bond-out' };
  return { kind: 'other' };
}

const SIZE_RULE =
  'Berðu saman fjölda kolefna í hringnum og í lengstu keðjunni: nafnið er byggt á því sem hefur fleiri kolefni.';

const MAIN_RULE = 'Nafnið er byggt á keðjunni eða hringnum sem aðalhópurinn er á.';

/**
 * Why the marked carbons are not what the name is built on. `tries` counts this check,
 * `bonds` is the target's double and triple bonds, where it has any, and `main` the family
 * of the group the name ends on, where the molecule has one.
 */
export function parentHint(
  trace: ParentTrace,
  target: Parent,
  tries: number,
  bonds: BondCount = NO_BONDS,
  main: Family | null = null
): string {
  const size = target.atoms.length;
  const words = bondWords(bonds);
  const inIt = main
    ? ' sem aðalhópurinn er á'
    : words
      ? ` sem ${words.nom} ${words.plural ? 'eru' : 'er'} í`
      : '';
  const told =
    tries < 2
      ? ''
      : target.kind === 'ring'
        ? ` Hringurinn hefur ${size} kolefni og nafnið er byggt á honum.`
        : ` Lengsta keðjan${inIt} hefur ${size} kolefni.`;
  if (main) {
    switch (trace.kind) {
      case 'group-out': {
        // In an alcohol or a ketone the oxygen sits on a carbon; the other groups hold one.
        const own =
          main === 'alcohol' || main === 'ketone'
            ? ''
            : ' Kolefnið í hópnum sjálfum telst með í keðjunni.';
        return `Keðjan sem þú merktir nær ekki yfir kolefnið sem aðalhópurinn er á. Nafnið er byggt á lengstu keðjunni sem aðalhópurinn er á.${own}${told}`;
      }
      case 'across-oxygen':
        return `Súrefnið á milli kolefnanna slítur keðjuna í tvo hluta. Nafnið er byggt á hlutanum sem C=O er í, og hinn hlutinn er nefndur sér, fremst í nafninu.${told}`;
      case 'short':
        return trace.length === 1
          ? `Þú merktir eitt kolefni. Merktu öll kolefnin í lengstu keðjunni sem aðalhópurinn er á.${told}`
          : `Þetta er keðja með ${trace.length} kolefnum, en aðalhópurinn er á lengri keðju. Keðja má beygja fyrir horn: það skiptir ekki máli hvernig hún er teiknuð.${told}`;
      case 'ring-wanted':
        return `Í sameindinni er hringur og aðalhópurinn er á honum. ${MAIN_RULE}${told}`;
      case 'chain-wanted':
        return `Þú merktir hringinn, en aðalhópurinn er ekki á honum. ${MAIN_RULE}${told}`;
      default:
    }
  }
  switch (trace.kind) {
    case 'bond-out': {
      if (!words) return `Þetta er ekki keðjan sem nafnið er byggt á.${told}`;
      const missing = words.plural
        ? `${capital(words.nom)} eru ekki bæði í keðjunni sem þú merktir.`
        : `${capital(words.nom)} er ekki í keðjunni sem þú merktir.`;
      return `${missing} Nafnið er byggt á lengstu keðjunni${inIt}.${
        tries < 2 ? '' : ` Hún hefur ${size} kolefni.`
      }`;
    }
    case 'apart':
      return `Kolefnin sem þú merktir hanga ekki öll saman. Keðja er óslitin röð kolefna sem eru tengd hvert við annað.${told}`;
    case 'forked':
      return `Eitt merkta kolefnið tengist þremur merktum kolefnum. Keðja greinist ekki: hvert kolefni í henni tengist í mesta lagi tveimur öðrum kolefnum keðjunnar.${told}`;
    case 'short':
      return trace.length === 1
        ? `Þú merktir eitt kolefni. Merktu öll kolefnin í lengstu keðjunni.${told}`
        : `Þetta er keðja með ${trace.length} kolefnum, en í sameindinni er lengri keðja. Keðja má beygja fyrir horn: það skiptir ekki máli hvernig hún er teiknuð.${told}`;
    case 'ring-wanted':
      return `Í sameindinni er hringur. ${SIZE_RULE}${told}`;
    case 'ring-extra':
      return `Þú merktir hringinn og meira til. Það sem er tengt við hring er hliðarhópur og er ekki merkt með.${told}`;
    case 'chain-wanted':
      return `Þú merktir hringinn. ${SIZE_RULE}${
        tries < 2 ? '' : ` Hringurinn hefur ${trace.ring} kolefni en lengsta keðjan ${size}.`
      }`;
    case 'other':
      return `Þetta er ekki keðjan sem nafnið er byggt á.${told}`;
    default:
      return '';
  }
}

/* ------------------------------------------------------------------------------------ */
/* Step 2: numbering                                                                      */
/* ------------------------------------------------------------------------------------ */

/** The carbons a numbering may start on: a chain's two ends, any carbon of a ring. */
export const startsOf = (parent: Parent): number[] =>
  parent.kind === 'ring'
    ? [...parent.atoms]
    : [parent.atoms[0], parent.atoms[parent.atoms.length - 1]];

/** The two ring carbons beside `first`: which one is carbon 2 settles the direction. */
export function secondsOf(parent: Parent, first: number): number[] {
  if (parent.kind !== 'ring') return [];
  const size = parent.atoms.length;
  const at = parent.atoms.indexOf(first);
  if (at < 0) return [];
  return [parent.atoms[(at + 1) % size], parent.atoms[(at - 1 + size) % size]];
}

/**
 * The parent's carbons from carbon 1 on, for a chain numbered from the end `first` or a
 * ring numbered from `first` towards `second`. Null while a choice is missing or impossible.
 */
export function orderFrom(parent: Parent, first: number, second?: number): number[] | null {
  const { atoms } = parent;
  if (parent.kind === 'chain') {
    if (first === atoms[0]) return [...atoms];
    if (first === atoms[atoms.length - 1]) return [...atoms].reverse();
    return null;
  }
  const size = atoms.length;
  const at = atoms.indexOf(first);
  if (at < 0 || second === undefined) return null;
  if (second === atoms[(at + 1) % size]) return atoms.map((_, k) => atoms[(at + k) % size]);
  if (second === atoms[(at - 1 + size) % size])
    return atoms.map((_, k) => atoms[(at - k + size * 2) % size]);
  return null;
}

/** The numbers the side groups get under a numbering, in rising order. */
export function locantsUnder(groups: readonly SideGroup[], order: readonly number[]): number[] {
  return groups.map((group) => order.indexOf(group.at) + 1).sort((a, b) => a - b);
}

/** The numbers one kind of side group gets under a numbering. */
const locantsOfKind = (
  groups: readonly SideGroup[],
  name: string,
  order: readonly number[]
): number[] =>
  locantsUnder(
    groups.filter((group) => group.name === name),
    order
  );

export function isRightOrder(mol: Molecule, parent: Parent, order: readonly number[]): boolean {
  return numberingsOf(mol, parent).some(
    (right) => right.length === order.length && right.every((id, k) => id === order[k])
  );
}

/** Where the side groups sit under a numbering, as a sentence beside the drawing. */
export function orderStatus(parent: Parent, locants: readonly number[]): string {
  if (locants.length === 0) return '';
  const from = parent.kind === 'ring' ? 'Með þessari númeringu' : 'Talið frá þessum enda';
  return locants.length === 1
    ? `${from} er hliðarhópurinn tengdur við kolefni ${locants[0]}.`
    : `${from} eru hliðarhóparnir tengdir við kolefni ${listed(locants)}.`;
}

/** The numbers of the carbons the group the name ends on is on, under a numbering. */
const mainUnder = (mol: Molecule, order: readonly number[]): number[] =>
  readOxygen(mol)
    .carriers.map((id) => order.indexOf(id) + 1)
    .filter((n) => n > 0)
    .sort((a, b) => a - b);

/**
 * Where the group the name ends on, the bonds and the side groups land under a numbering,
 * beside the drawing, in the order the numbering looks at them.
 */
export function numberingStatus(mol: Molecule, parent: Parent, order: readonly number[]): string {
  const bonds = bondStatus(parent, bondsUnder(mol, parent, order));
  const locants = locantsUnder(sideGroupsOf(mol, parent), order);
  const groups =
    locants.length === 1
      ? `hliðarhópurinn er tengdur við kolefni ${locants[0]}`
      : `hliðarhóparnir eru tengdir við kolefni ${listed(locants)}`;
  const main = mainUnder(mol, order);
  if (main.length > 0) {
    const from = parent.kind === 'ring' ? 'Með þessari númeringu' : 'Talið frá þessum enda';
    const lead =
      main.length === 1
        ? `${from} er aðalhópurinn á kolefni ${main[0]}`
        : `${from} eru aðalhóparnir á kolefnum ${listed(main)}`;
    const first = locants.length === 0 ? `${lead}.` : `${lead} og ${groups}.`;
    return bonds === '' ? first : `${first} ${bonds}`;
  }
  if (bonds === '') return orderStatus(parent, locants);
  if (locants.length === 0) return bonds;
  return `${bonds.slice(0, -1)}, og ${groups}.`;
}

const sameNumbers = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((n, k) => n === b[k]);

/** Why a numbering is not the one the name uses. */
export function orderHint(mol: Molecule, parent: Parent, order: readonly number[]): string {
  const groups = sideGroupsOf(mol, parent);
  const picked = locantsUnder(groups, order);
  const rightOrder = numberingsOf(mol, parent)[0];
  const right = locantsUnder(groups, rightOrder);
  const ring = parent.kind === 'ring';
  const words = bondWords(unsaturation(mol, parent));
  const what = ring ? 'Hringurinn er númeraður' : 'Keðjan er númeruð';

  // The group the name ends on decides before anything else.
  const pickedMain = mainUnder(mol, order);
  let mainFirst = '';
  if (pickedMain.length > 0) {
    const one = pickedMain.length === 1;
    if (!sameNumbers(pickedMain, mainUnder(mol, rightOrder))) {
      const where = one
        ? `Með þessari númeringu er aðalhópurinn á kolefni ${pickedMain[0]}.`
        : `Með þessari númeringu eru aðalhóparnir á kolefnum ${listed(pickedMain)}.`;
      if (ring && one) return `${where} Í hring er númerað frá kolefninu sem aðalhópurinn er á.`;
      return `${where} ${what} þannig að ${
        one ? 'aðalhópurinn fái lægstu mögulegu tölu' : 'aðalhóparnir fái lægstu mögulegu tölur'
      }.`;
    }
    mainFirst = !one
      ? 'Aðalhóparnir fá sömu tölur á báða vegu, svo að hliðarhóparnir ráða. '
      : ring
        ? 'Aðalhópurinn er á kolefni 1 á báða vegu, svo að hliðarhóparnir ráða. '
        : 'Aðalhópurinn fær sömu tölu frá báðum endum, svo að hliðarhóparnir ráða. ';
  }

  // With the group's number right and nothing else to number by, there is nothing more to say.
  if (mainFirst && groups.length === 0 && !words) return numberingStatus(mol, parent, order);

  // Double and triple bonds decide next; the side groups only where the bonds do not.
  let bondsFirst = '';
  if (words) {
    const pickedBonds = bondsUnder(mol, parent, order);
    const rightBonds = bondsUnder(mol, parent, rightOrder);
    const lows = (bonds: BondAt[], of?: 2 | 3) =>
      bonds.filter((bond) => of === undefined || bond.order === of).map((bond) => bond.low);
    const status = bondStatus(parent, pickedBonds);
    // A ring's one double bond joins carbons 1 and 2, and no numbering jumps over a bond.
    const offTheBond = (bond: BondAt) =>
      bond.high - bond.low > 1 || (rightBonds.length === 1 && bond.low !== 1);
    if (ring && pickedBonds.some(offTheBond)) {
      return `${status} Í hring með tvítengi er talið yfir tvítengið: kolefnin tvö við það eru númer 1 og 2.`;
    }
    if (!sameNumbers(lows(pickedBonds), lows(rightBonds))) {
      const numbers = rightBonds.length === 1 ? 'lægstu mögulegu tölu' : 'lægstu mögulegu tölur';
      return `${status} ${what} þannig að ${words.nom} fái ${numbers}.`;
    }
    if (!sameNumbers(lows(pickedBonds, 2), lows(rightBonds, 2))) {
      return `${status} Hin leiðin gefur sömu tölur. Þá fær tvítengið lægri töluna.`;
    }
    if (groups.length === 0) return status;
    bondsFirst = ring
      ? 'Kolefnin við tvítengið eru númer 1 og 2 á báða vegu, svo að hliðarhóparnir ráða. '
      : `${capital(words.nom)} ${words.plural ? 'fá sömu tölur' : 'fær sömu tölu'} frá báðum endum, svo að hliðarhóparnir ráða. `;
  }

  const lead = bondsFirst || mainFirst;
  if (ring && !words && pickedMain.length === 0 && picked[0] !== 1) {
    return 'Kolefni 1 í hring er alltaf kolefni sem hliðarhópur er tengdur við.';
  }
  if (picked.every((n, k) => n === right[k])) {
    return `${lead}${orderStatus(parent, picked)} Hin leiðin gefur sömu tölur. Þá fær hliðarhópurinn sem er framar í stafrófinu lægri töluna.`;
  }
  const rule = `${what} þannig að hliðarhóparnir fái lægstu mögulegu tölur.`;
  const tie =
    picked[0] === right[0] ? ' Þegar fyrsta talan er sú sama á báða vegu ræður sú næsta.' : '';
  return `${lead}${orderStatus(parent, picked)} ${rule}${tie}`;
}

/* ------------------------------------------------------------------------------------ */
/* Step 3: the name, slot by slot                                                         */
/* ------------------------------------------------------------------------------------ */

export type SlotKind = 'locants' | 'group' | 'stem' | 'ending' | 'suffix' | 'alkyl';

export interface Slot {
  kind: SlotKind;
  /** What belongs here, as its chip spells it. `NO_NUMBER`: nothing is written here. */
  right: string;
  /**
   * A second pick that is right too. In a ring the double bond, or the group the name ends
   * on, is always at 1: the booklet writes no number there, IUPAC's own names write the 1
   * (`3-bromocyclohex-1-ene`, P-31), and both count (Siggi, 2026-12-25).
   */
  also?: string;
  /** A number slot that holds a double or triple bond's number, not a side group's. */
  bond?: boolean;
  /** A number slot that holds the number of the group the name ends on. */
  suffix?: boolean;
}

/** The pick that says no number is written in front of a side group or an ending. */
export const NO_NUMBER = '';

/** What the chip for `NO_NUMBER` says. */
export const NO_NUMBER_LABEL = 'engin tala';

/** The number a ring's double bond or main group has, where the name leaves it out. */
const RING_FIRST = '1';

/** One pick per slot, null while a slot is empty. */
export type Picks = readonly (string | null)[];

/**
 * The slots of a name, from the engine's parts. Every side group has a slot for its
 * numbers in front of it, also where the name writes none (one side group on a ring): that
 * a number is left out is something the student decides, not something the tray shows.
 * The same holds for the number of a double or triple bond, in front of its ending, and
 * for the number of the group the name ends on, in front of what that group adds. An
 * ester's first part has a slot and no number.
 * `hring` goes into one slot with the stem after it, and `bensen` is a stem by itself.
 */
export function slotsOf(parts: readonly NamePart[]): Slot[] {
  const slots: Slot[] = [];
  // The ring part stands before the stem, so what follows it is on a ring.
  const also = parts.some((part) => part.kind === 'ring') ? { also: RING_FIRST } : {};
  parts.forEach((part, index) => {
    const before = parts[index - 1];
    switch (part.kind) {
      case 'ring':
        return;
      case 'locants':
        slots.push(
          parts[index + 1]?.kind === 'ending'
            ? { kind: 'locants', right: part.text, bond: true }
            : parts[index + 1]?.kind === 'suffix'
              ? { kind: 'locants', right: part.text, suffix: true }
              : { kind: 'locants', right: part.text }
        );
        return;
      case 'suffix':
        if (before?.kind !== 'locants') {
          slots.push({ kind: 'locants', right: NO_NUMBER, suffix: true, ...also });
        }
        slots.push({ kind: 'suffix', right: part.text });
        return;
      case 'group':
        if (before?.kind !== 'locants') slots.push({ kind: 'locants', right: NO_NUMBER });
        slots.push({ kind: 'group', right: part.text });
        return;
      case 'ending':
        // A double or triple bond has a slot for its number too, also where none is written.
        if (part.text !== BOND_ENDINGS.single && before?.kind !== 'locants') {
          slots.push({ kind: 'locants', right: NO_NUMBER, bond: true, ...also });
        }
        slots.push({ kind: 'ending', right: part.text });
        return;
      case 'stem':
        slots.push({
          kind: 'stem',
          right: (before?.kind === 'ring' ? before.text : '') + part.text,
        });
        return;
      case 'whole':
        slots.push({ kind: 'stem', right: part.text });
        return;
      default:
        slots.push({ kind: part.kind, right: part.text });
    }
  });
  return slots;
}

export const emptyPicks = (slots: readonly Slot[]): (string | null)[] => slots.map(() => null);

export const isComplete = (picks: Picks): boolean => picks.every((pick) => pick !== null);

/** Whether `pick` belongs in the slot: the booklet's form, or the 1 a ring's name may write. */
export const isRightPick = (slot: Slot, pick: string | null): boolean =>
  pick !== null && (pick === slot.right || pick === slot.also);

/** Whether every part of the picked name is right. */
export const isRightName = (slots: readonly Slot[], picks: Picks): boolean =>
  slots.length > 0 && slots.every((slot, index) => isRightPick(slot, picks[index]));

/** The first empty slot, or -1 once the name is whole. */
export const firstEmpty = (picks: Picks): number => picks.indexOf(null);

/** The name as picked so far, joined as the engine joins it; `blank` stands in an empty slot. */
export function pickedName(slots: readonly Slot[], picks: Picks, blank = '…'): string {
  const parts: NamePart[] = [];
  slots.forEach((slot, index) => {
    const text = picks[index] ?? blank;
    if (text === NO_NUMBER) return;
    parts.push({ kind: slot.kind === 'locants' ? 'locants' : 'stem', text });
  });
  return joinParts(parts);
}

/**
 * For each slot, whether a hyphen stands in front of it in the name as picked so far. It
 * follows `joinParts`: a hyphen only where a number meets a letter, and none round a slot
 * whose pick says that no number is written.
 */
export function hyphensBefore(slots: readonly Slot[], picks: Picks): boolean[] {
  let before: SlotKind | null = null;
  return slots.map((slot, index) => {
    if (picks[index] === NO_NUMBER) return false;
    const hyphen = before !== null && (before === 'locants') !== (slot.kind === 'locants');
    before = slot.kind;
    return hyphen;
  });
}

/** A side group's name without `dí`, `trí` or `tetra` in front. */
export function baseOf(group: string): string {
  const multiplier = Object.values(BRANCH_MULTIPLIERS).find(
    (prefix) => prefix !== '' && group.startsWith(prefix)
  );
  return multiplier ? group.slice(multiplier.length) : group;
}

const ALKYLS = ['metýl', 'etýl', 'própýl', 'bútýl', 'pentýl', 'hexýl'];
/** A benzene ring as a side group. */
export const PHENYL = 'fenýl';
/** What a name built on a benzene ring ends on. */
const BENZENE = 'bensen';

/** Side groups in the order of their size, a ring after the chain of its size. */
const groupRank = (group: string): number => {
  const base = baseOf(group);
  const ring = base.startsWith('hring');
  const size = ALKYLS.indexOf(ring ? base.slice('hring'.length) : base);
  const multiplier = Object.values(BRANCH_MULTIPLIERS).indexOf(group.slice(0, -base.length));
  return (size < 0 ? 50 : size) * 100 + (ring ? 50 : 0) + multiplier;
};

/**
 * Every numbering a student might read the numbers off: a chain from either end, a ring
 * counted across its double bond either way, and from each carbon that carries a side
 * group or the group the name ends on, both ways round.
 */
function numberingsToWeigh(
  mol: Molecule,
  parent: Parent,
  groups: readonly SideGroup[]
): number[][] {
  if (parent.kind === 'chain') return [[...parent.atoms], [...parent.atoms].reverse()];
  const orders: number[][] = [];
  const from = (first: number, seconds: number[]) => {
    for (const second of seconds) {
      const order = orderFrom(parent, first, second);
      if (order) orders.push(order);
    }
  };
  for (const first of parent.atoms) {
    const across = secondsOf(parent, first).filter((second) => {
      const bond = bondBetween(mol, first, second);
      return bond !== undefined && !bond.aromatic && bond.order > 1;
    });
    from(first, across);
  }
  const carriers = readOxygen(mol).carriers.filter((id) => parent.atoms.includes(id));
  for (const first of new Set([...carriers, ...groups.map((group) => group.at)])) {
    from(first, secondsOf(parent, first));
  }
  return orders;
}

const numeric = (a: string, b: string): number => a.localeCompare(b, 'is', { numeric: true });

/** The number chips for the side group named `group` (with its multiplier). */
function locantChips(
  mol: Molecule,
  parent: Parent,
  groups: readonly SideGroup[],
  group: string,
  right: string
): string[] {
  const kind = baseOf(group);
  const options = new Set<string>([right]);
  const add = (numbers: number[]) => {
    if (options.size < 4 && numbers.length > 0 && numbers.every((n) => n >= 1)) {
      options.add(numbers.join(','));
    }
  };
  if (right !== NO_NUMBER) {
    const numbers = right.split(',').map(Number);
    // A number written once for two side groups on one carbon: the slip in "2-dímetýl".
    add([...new Set(numbers)]);
  }
  for (const order of numberingsToWeigh(mol, parent, groups)) {
    add(locantsOfKind(groups, kind, order));
  }
  const seed = right === NO_NUMBER ? [1] : right.split(',').map(Number);
  for (let shift = 0; options.size < 3 && shift < 4; shift++) {
    add(seed.map((n) => n + shift));
  }
  const chips = [...options].filter((option) => option !== NO_NUMBER).sort(numeric);
  // On a ring leaving the number out is always a choice; on a chain it never is.
  return parent.kind === 'ring' ? [NO_NUMBER, ...chips] : chips;
}

/** Whether an ending is a triple bond's (`ýn`) or a double bond's (`en`, `díen`). */
const bondOrderOf = (ending: string): 2 | 3 => (ending.endsWith(BOND_ENDINGS.triple) ? 3 : 2);

/**
 * The number chips in front of the ending `ending`: the bond's number under each numbering
 * a student might use, the number of the bond's other carbon, one number where there are
 * two bonds, and always the choice of writing none.
 */
function bondChips(mol: Molecule, parent: Parent, ending: string, right: string): string[] {
  const kind = bondOrderOf(ending);
  const options = new Set<string>([right]);
  const add = (numbers: number[]) => {
    if (options.size < 4 && numbers.length > 0 && numbers.every((n) => n >= 1)) {
      options.add(numbers.join(','));
    }
  };
  const of = (order: readonly number[]) =>
    bondsUnder(mol, parent, order).filter((bond) => bond.order === kind);
  const rightBonds = of(numberingsOf(mol, parent)[0]);
  for (const order of numberingsToWeigh(mol, parent, sideGroupsOf(mol, parent))) {
    add(of(order).map((bond) => bond.low));
  }
  // The slip of reading the number at the bond's far end.
  add(rightBonds.map((bond) => bond.high));
  if (rightBonds.length > 1) add([rightBonds[0].low]);
  const seed = rightBonds.map((bond) => bond.low);
  for (let shift = 1; options.size < 3 && shift < 4; shift++) add(seed.map((n) => n + shift));
  const chips = [...options].filter((option) => option !== NO_NUMBER).sort(numeric);
  return [NO_NUMBER, ...chips];
}

/**
 * The number chips in front of what the group the name ends on adds: its number under each
 * numbering a student might use, one number where there are two groups, and always the
 * choice of writing none.
 */
function suffixNumberChips(mol: Molecule, parent: Parent, right: string): string[] {
  const size = parent.atoms.length;
  const options = new Set<string>([right]);
  const add = (numbers: number[]) => {
    if (options.size < 4 && numbers.length > 0 && numbers.every((n) => n >= 1 && n <= size)) {
      options.add(numbers.join(','));
    }
  };
  for (const order of numberingsToWeigh(mol, parent, sideGroupsOf(mol, parent))) {
    add(mainUnder(mol, order));
  }
  const seed = mainUnder(mol, numberingsOf(mol, parent)[0]);
  if (seed.length > 1) add([seed[0]]);
  for (let shift = 0; options.size < 3 && shift < 4; shift++) add(seed.map((n) => n + shift));
  const chips = [...options].filter((option) => option !== NO_NUMBER).sort(numeric);
  return [NO_NUMBER, ...chips];
}

/** What the five families add, in the order the booklet teaches them. */
const FAMILY_ENDS = [
  FAMILY_SUFFIX.alcohol,
  FAMILY_SUFFIX.aldehyde,
  FAMILY_SUFFIX.ketone,
  FAMILY_SUFFIX.acid,
  FAMILY_SUFFIX.ester,
];
const SUFFIX_ORDER = [
  FAMILY_SUFFIX.alcohol,
  `${BRANCH_MULTIPLIERS[2]}${FAMILY_SUFFIX.alcohol}`,
  `${BRANCH_MULTIPLIERS[3]}${FAMILY_SUFFIX.alcohol}`,
  ...FAMILY_ENDS.slice(1),
];

/** The chips for what the group the name ends on adds: the families, and the right count. */
function suffixChips(right: string): string[] {
  const chosen = new Set(FAMILY_ENDS.includes(right) ? FAMILY_ENDS : [right, ...FAMILY_ENDS]);
  // Five chips at most: with two or three OH groups the ester's ending makes room.
  if (chosen.size > 5) chosen.delete(FAMILY_SUFFIX.ester);
  return SUFFIX_ORDER.filter((chip) => chosen.has(chip));
}

/** The chips for an ester's first part: the chains of one to four carbons and the right one. */
function alkylChips(right: string): string[] {
  return [...new Set([...ALKYLS.slice(0, 4), right])].sort((a, b) => groupRank(a) - groupRank(b));
}

/** The side-group chips: the right ones, and their neighbours in size and in count. */
function groupChips(slots: readonly Slot[]): string[] {
  const options = new Set<string>(['metýl', 'dímetýl', 'etýl']);
  for (const slot of slots) {
    if (slot.kind !== 'group') continue;
    const base = baseOf(slot.right);
    const count = Object.values(BRANCH_MULTIPLIERS).indexOf(slot.right.slice(0, -base.length)) + 1;
    for (let n = 1; n <= count; n++) options.add(`${BRANCH_MULTIPLIERS[n]}${base}`);
    // A ring beside the chain of its size: the slip of leaving `hring` out.
    if (base.startsWith('hring')) options.add(base.slice('hring'.length));
    // A benzene ring beside the ring of single bonds of its size.
    if (base === PHENYL) options.add('hringhexýl');
    // An OH or a =O below the group the name ends on: both of their names are offered.
    if (base === HYDROXY || base === OXO) [HYDROXY, OXO].forEach((name) => options.add(name));
  }
  // Five chips at most: a chip nothing asks for makes room.
  const asked = new Set(slots.filter((slot) => slot.kind === 'group').map((slot) => slot.right));
  for (const filler of ['dímetýl', 'etýl', 'metýl']) {
    if (options.size > 5 && !asked.has(filler)) options.delete(filler);
  }
  return [...options].sort((a, b) => groupRank(a) - groupRank(b));
}

/** The chain and ring chips: the right one, its neighbours in size, and ring against chain. */
function stemChips(mol: Molecule, parent: Parent, right: string): string[] {
  if (parent.aromatic) return [...new Set(['hex', 'hringhex', right])];
  const size = parent.atoms.length;
  // Before `díen` the stem takes an `a` (`hexa-1,4-díen`), and then every chip has it:
  // the tray asks how many carbons there are, not how that letter is spelled.
  const a = right.endsWith(`${CHAIN_STEMS[size]}a`) ? 'a' : '';
  const stems = (sizes: number[], prefix = '') =>
    sizes.filter((n) => CHAIN_STEMS[n] !== undefined).map((n) => `${prefix}${CHAIN_STEMS[n]}${a}`);
  if (parent.kind === 'ring') {
    const rings = [size - 1, size, size + 1].filter((n) => n >= 3);
    return [...new Set([...stems([size]), ...stems(rings, 'hring'), right])];
  }
  const rings = mol.rings.map((ring) => ring.length);
  return [...new Set([...stems([size - 1, size, size + 1]), ...stems(rings, 'hring'), right])];
}

const ENDINGS = Object.values(BOND_ENDINGS);
/** The endings offered once the chain or ring holds a double or triple bond. */
const BOND_ENDING_CHIPS = [
  BOND_ENDINGS.single,
  BOND_ENDINGS.double,
  `${BRANCH_MULTIPLIERS[2]}${BOND_ENDINGS.double}`,
  BOND_ENDINGS.triple,
];

export interface Tray {
  slots: Slot[];
  /** The chips of each slot, in the order they are shown. */
  chips: string[][];
}

/** The slots of a name and the chips offered for each. */
export function trayFor(mol: Molecule, parent: Parent, parts: readonly NamePart[]): Tray {
  const slots = slotsOf(parts);
  const groups = sideGroupsOf(mol, parent);
  const everyGroup = groupChips(slots);
  const unsaturated = slots.some((slot) => slot.bond);
  const chips = slots.map((slot, index) => {
    if (slot.kind === 'locants') {
      const after = slots[index + 1];
      // A number stands in front of a side group or, for a bond, in front of its ending.
      if (slot.bond) return bondChips(mol, parent, after.right, slot.right);
      if (slot.suffix) return suffixNumberChips(mol, parent, slot.right);
      return after?.kind === 'group'
        ? locantChips(mol, parent, groups, after.right, slot.right)
        : [slot.right];
    }
    if (slot.kind === 'group') return everyGroup;
    if (slot.kind === 'stem') return stemChips(mol, parent, slot.right);
    if (slot.kind === 'suffix') return suffixChips(slot.right);
    if (slot.kind === 'alkyl') return alkylChips(slot.right);
    return [...new Set([...(unsaturated ? BOND_ENDING_CHIPS : ENDINGS), slot.right])];
  });
  return { slots, chips };
}

/** What a chip says: its own text, or the words for "no number". */
export const chipLabel = (chip: string): string => (chip === NO_NUMBER ? NO_NUMBER_LABEL : chip);

export type Slip =
  /** The name is built on a ring and the pick is a chain, or the other way round. */
  | 'ring-or-chain'
  /** The name is built on a benzene ring and the pick is another ring or a chain. */
  | 'benzene'
  | 'stem'
  | 'ending'
  /** A number in front of an ending where the name writes none. */
  | 'bond-no-number'
  /** No number in front of an ending where the name writes one. */
  | 'bond-number-missing'
  /** Fewer numbers than double bonds. */
  | 'bond-number-each'
  | 'bond-numbers'
  /** The wrong family's ending for the group the name ends on. */
  | 'suffix'
  /** The right family, the wrong count in front (`ól` for `díól`). */
  | 'suffix-count'
  /** A number in front of the group's ending where the name writes none. */
  | 'suffix-no-number'
  /** No number in front of the group's ending where the name writes one. */
  | 'suffix-number-missing'
  /** Fewer numbers than groups. */
  | 'suffix-number-each'
  | 'suffix-numbers'
  /** The wrong first part of an ester's name. */
  | 'alkyl'
  /** The right side groups in the wrong order. */
  | 'order'
  | 'group'
  /** The right kind of side group, the wrong count in front. */
  | 'multiplier'
  /** A number where the name writes none. */
  | 'no-number'
  /** No number where the name writes one. */
  | 'number-missing'
  /** Fewer numbers than side groups. */
  | 'number-each'
  | 'numbers';

const SLIP_ORDER: Slip[] = [
  'ring-or-chain',
  'benzene',
  'stem',
  'ending',
  'bond-no-number',
  'bond-number-missing',
  'bond-number-each',
  'bond-numbers',
  'suffix',
  'suffix-count',
  'suffix-no-number',
  'suffix-number-missing',
  'suffix-number-each',
  'suffix-numbers',
  'alkyl',
  'order',
  'group',
  'multiplier',
  'no-number',
  'number-missing',
  'number-each',
  'numbers',
];

/** What is wrong with a whole picked name, in the order the name is worked out. */
export function slipsOf(slots: readonly Slot[], picks: Picks): Slip[] {
  const slips = new Set<Slip>();
  const groupSlots = slots.flatMap((slot, index) => (slot.kind === 'group' ? [index] : []));
  const rightBases = groupSlots.map((index) => baseOf(slots[index].right));
  const pickedBases = groupSlots.map((index) => baseOf(picks[index] ?? ''));
  const inPlace = rightBases.every((base, k) => base === pickedBases[k]);
  const shuffled =
    !inPlace && [...rightBases].sort().join('|') === [...pickedBases].sort().join('|');

  slots.forEach((slot, index) => {
    const pick = picks[index];
    if (pick === null || isRightPick(slot, pick)) return;
    if (slot.kind === 'stem') {
      const ringWanted = slot.right.startsWith('hring') !== pick.startsWith('hring');
      slips.add(slot.right === BENZENE ? 'benzene' : ringWanted ? 'ring-or-chain' : 'stem');
    } else if (slot.kind === 'ending') {
      slips.add('ending');
    } else if (slot.bond) {
      if (slot.right === NO_NUMBER) slips.add('bond-no-number');
      else if (pick === NO_NUMBER) slips.add('bond-number-missing');
      else if (pick.split(',').length < slot.right.split(',').length) {
        slips.add('bond-number-each');
      } else slips.add('bond-numbers');
    } else if (slot.kind === 'suffix') {
      slips.add(baseOf(pick) === baseOf(slot.right) ? 'suffix-count' : 'suffix');
    } else if (slot.kind === 'alkyl') {
      slips.add('alkyl');
    } else if (slot.suffix) {
      if (slot.right === NO_NUMBER) slips.add('suffix-no-number');
      else if (pick === NO_NUMBER) slips.add('suffix-number-missing');
      else if (pick.split(',').length < slot.right.split(',').length) {
        slips.add('suffix-number-each');
      } else slips.add('suffix-numbers');
    } else if (!inPlace) {
      // The numbers cannot be weighed while the side groups stand in other slots.
      slips.add(shuffled ? 'order' : 'group');
    } else if (slot.kind === 'group') {
      slips.add('multiplier');
    } else if (slot.right === NO_NUMBER) {
      slips.add('no-number');
    } else if (pick === NO_NUMBER) {
      slips.add('number-missing');
    } else if (pick.split(',').length < slot.right.split(',').length) {
      slips.add('number-each');
    } else {
      slips.add('numbers');
    }
  });
  return SLIP_ORDER.filter((slip) => slips.has(slip));
}

/** What to look at again for one slip. Says what the part means, never what it is. */
function lookAgain(slip: Slip, parent: Parent, slots: readonly Slot[]): string {
  const ring = parent.kind === 'ring';
  const unsaturated = slots.some((slot) => slot.bond);
  const rightGroups = slots
    .filter((slot) => slot.kind === 'group')
    .map((slot) => baseOf(slot.right));
  const lower = rightGroups.filter((base) => base === HYDROXY || base === OXO);
  const end = baseOf(slots.find((slot) => slot.kind === 'suffix')?.right ?? '');
  switch (slip) {
    case 'suffix':
      return `Það sem stendur aftast í nafninu ræðst af aðalhópnum: -ól fyrir OH-hóp, -al fyrir C=O á enda keðju, -on fyrir C=O inni í keðju eða hring, -sýra fyrir COOH og -at fyrir ester, þar sem alkýlhópur er kominn í stað vetnisins í COOH.${
        lower.length > 0
          ? ' Þegar virknihóparnir eru ólíkir ræður sá sem er aftar í þessari röð: alkóhól, ketón, aldehýð, ester, karboxýlsýra.'
          : ''
      }`;
    case 'suffix-count':
      return 'Þegar aðalhópurinn kemur fyrir oftar en einu sinni segir forskeyti framan við endinguna hans hve oft: dí- fyrir tvo, trí- fyrir þrjá.';
    case 'suffix-no-number':
      return end === FAMILY_SUFFIX.alcohol || end === FAMILY_SUFFIX.ketone
        ? ring
          ? 'Talan aftast í nafninu segir á hvaða kolefni aðalhópurinn er. Í hring er númerað frá kolefninu sem hann er á.'
          : 'Tala er aðeins skrifuð þegar staðirnir eru ólíkir. Í svona stuttri keðju getur aðalhópurinn aðeins verið á einum stað.'
        : 'Tala er aðeins skrifuð þegar staðirnir eru ólíkir. Hópur sem getur aðeins verið á enda keðju er alltaf á kolefni 1.';
    case 'suffix-number-missing':
      return 'Aðalhópurinn fær tölu kolefnisins sem hann er á. Talan stendur beint framan við það sem hann bætir við nafnið.';
    case 'suffix-number-each':
      return 'Hver OH-hópur fær sína tölu.';
    case 'suffix-numbers':
      return 'Talan aftast í nafninu segir á hvaða kolefni aðalhópurinn er. Lestu hana af tölunum á myndinni.';
    case 'alkyl':
      return 'Fremsti hluti nafnsins er hópurinn hinum megin við súrefnið, sá sem C=O er ekki í. Nafn hans ræðst af fjölda kolefna í honum (metýl eitt, etýl tvö, própýl þrjú, bútýl fjögur) og hann fær enga tölu.';
    case 'benzene':
      return 'Hringurinn sem er teiknaður inni í sexhringnum táknar tvítengi og eintengi til skiptis sem flakka stöðugt um hringinn. Slíkur hringur á sitt eigið nafn.';
    case 'bond-no-number':
      return ring
        ? 'Talan framan við endinguna segir hvar tvítengið er. Í hring er það alltaf á milli kolefna 1 og 2.'
        : 'Tala er aðeins skrifuð þegar staðirnir eru ólíkir. Í svona stuttri keðju getur tengið aðeins verið á einum stað.';
    case 'bond-number-missing':
      return 'Tvítengi eða þrítengi í keðju fær tölu í nafninu: lægri tölu kolefnanna tveggja sem það tengir. Talan stendur beint framan við endinguna.';
    case 'bond-number-each':
      return 'Hvert tvítengi fær sína tölu: lægri tölu kolefnanna tveggja sem það tengir.';
    case 'bond-numbers':
      return 'Talan framan við endinguna segir hvar tvítengið eða þrítengið er: hún er lægri tala kolefnanna tveggja sem það tengir. Lestu hana af tölunum á myndinni.';
    case 'ring-or-chain':
      return 'Nafn sem er byggt á hring byrjar á hring- framan við fjölda kolefnanna, nafn sem er byggt á keðju gerir það ekki. Skoðaðu hvort þú merktir.';
    case 'stem': {
      // Without numbers in the name the drawing shows the chain or ring marked, not numbered.
      const shown = slots.some((slot) => slot.kind === 'locants' && slot.right !== NO_NUMBER)
        ? 'þau sem eru númeruð'
        : 'þau sem eru merkt';
      if (ring) return `Nafn hringsins ræðst af því hve mörg kolefni eru í honum, ${shown}.`;
      return end === ''
        ? `Nafn keðjunnar ræðst af því hve mörg kolefni eru í lengstu keðjunni, ${shown}.`
        : `Nafn keðjunnar ræðst af því hve mörg kolefni eru í keðjunni sem aðalhópurinn er á, ${shown}.`;
    }
    case 'ending': {
      if (!unsaturated) {
        return ring
          ? 'Endingin ræðst af tengjunum milli kolefnanna í hringnum: eintengi, tvítengi eða þrítengi.'
          : 'Endingin ræðst af tengjunum milli kolefnanna í keðjunni: eintengi, tvítengi eða þrítengi.';
      }
      const where = ring ? 'hringnum' : 'keðjunni';
      const both = slots.filter((slot) => slot.kind === 'ending').length > 1;
      return `Endingin ræðst af tengjunum milli kolefnanna í ${where}: -an þegar þau eru öll eintengi, -en fyrir tvítengi og -ýn fyrir þrítengi. Tvö tvítengi fá -díen.${
        both ? ' Þegar bæði tvítengi og þrítengi eru í keðjunni kemur -en á undan -ýn.' : ''
      }`;
    }
    case 'order': {
      const counted = slots.some(
        (slot) => slot.kind === 'group' && baseOf(slot.right) !== slot.right
      );
      return `Ólíkir hliðarhópar eru taldir upp í stafrófsröð.${
        counted ? ' Forskeyti eins og dí- og trí- ráða ekki röðinni.' : ''
      }`;
    }
    case 'group': {
      // A group that gives way to the one the name ends on has a name of its own.
      const below =
        'Virknihópur sem víkur fyrir aðalhópnum er nefndur sem hliðarhópur: OH-hópur heitir þá hýdroxý og =O oxó.';
      if (lower.length > 0 && lower.length === rightGroups.length) return below;
      if (lower.length > 0) {
        return `Nafn hliðarhóps úr kolefnum ræðst af fjölda kolefna í honum (metýl eitt, etýl tvö, própýl þrjú). ${below}`;
      }
      const sizes = rightGroups.includes('bútýl')
        ? 'metýl eitt, etýl tvö, própýl þrjú, bútýl fjögur'
        : 'metýl eitt, etýl tvö, própýl þrjú';
      return `Nafn hliðarhóps ræðst af fjölda kolefna í honum (${sizes}), og hringur sem hliðarhópur byrjar á hring-.${
        rightGroups.includes(PHENYL) ? ' Bensenhringur sem hliðarhópur á sitt eigið nafn.' : ''
      }`;
    }
    case 'multiplier':
      return 'Dí- eða trí- framan við hliðarhóp segir hve margir hliðarhópar eru af þeirri gerð. Teldu þá aftur.';
    case 'no-number':
      return 'Tala er aðeins skrifuð þegar staðirnir eru ólíkir. Á hring með einn hliðarhóp eru allir staðir eins.';
    case 'number-missing':
      return ring && unsaturated
        ? 'Í hring með tvítengi eru staðirnir ekki allir eins, svo að hliðarhópurinn fær tölu. Lestu hana af tölunum á myndinni.'
        : 'Hver hliðarhópur fær tölu kolefnisins sem hann er tengdur við. Lestu hana af tölunum á myndinni.';
    case 'number-each':
      return 'Hver hliðarhópur fær tölu kolefnisins sem hann er tengdur við, líka þegar tveir eru tengdir við sama kolefni.';
    default:
      return 'Talan segir við hvaða kolefni hliðarhópurinn er tengdur. Lestu hana af tölunum á myndinni.';
  }
}

/** The first verdict on a wrong name: at most two things to look at again, never the answer. */
export function nameHint(parent: Parent, slots: readonly Slot[], picks: Picks): string {
  return slipsOf(slots, picks)
    .slice(0, 2)
    .map((slip) => lookAgain(slip, parent, slots))
    .join(' ');
}

/** How a parent's double and triple bonds give the numbers and endings of its name. */
function explainBonds(parent: Parent, bonds: readonly BondAt[], numbered: boolean): string[] {
  if (bonds.length === 0) return [];
  const doubles = bonds.filter((bond) => bond.order === 2);
  const triples = bonds.filter((bond) => bond.order === 3);
  if (!numbered) {
    return [
      parent.kind === 'ring'
        ? 'Í hring er talið yfir tvítengið, svo að það er alltaf á milli kolefna 1 og 2 og talan er óþörf.'
        : 'Í svona stuttri keðju getur tengið aðeins verið á einum stað, svo að talan er ekki skrifuð.',
    ];
  }
  if (doubles.length === 1 && triples.length === 1) {
    return [
      `Tvítengið er á milli ${betweenCarbons(doubles[0])} og þrítengið á milli ${betweenCarbons(triples[0])}. Hvort fær lægri töluna sína, ${doubles[0].low} og ${triples[0].low}, og -en kemur á undan -ýn.`,
    ];
  }
  const [what, ending] =
    triples.length > 0 ? ['Þrítengið', BOND_ENDINGS.triple] : ['Tvítengið', BOND_ENDINGS.double];
  if (bonds.length === 1) {
    return [
      `${what} er á milli ${betweenCarbons(bonds[0])}: það fær lægri töluna, ${bonds[0].low}, og endinguna -${ending}.`,
    ];
  }
  return [
    `Tvítengin eru á milli ${listed(bonds.map(betweenCarbons))}: þau fá lægri tölurnar, ${listed(
      bonds.map((bond) => bond.low)
    )}.`,
    'Tvö tvítengi fá endinguna -díen, og a bætist við nafn keðjunnar.',
  ];
}

/** How the group the name ends on gives the end of the name, and its number or why none. */
function explainMain(parent: Parent, principal: Family, slots: readonly Slot[]): string[] {
  const at = slots.findIndex((slot) => slot.kind === 'suffix');
  if (at < 1) return [];
  const end = slots[at].right;
  const numbers = slots[at - 1].right;
  const where = parent.kind === 'ring' ? 'hringnum' : 'keðjunni';
  const unwritten =
    parent.kind === 'ring'
      ? 'Í hring er númerað frá kolefninu sem hann er á, svo að talan er óþörf.'
      : 'Í svona stuttri keðju getur hann aðeins verið á einum stað, svo að talan er ekki skrifuð.';
  switch (principal) {
    case 'alcohol':
      if (numbers.includes(',')) {
        return [
          `Aðalhóparnir eru OH-hópar á kolefnum ${listed(numbers.split(','))}, svo að nafnið endar á -${end}.`,
        ];
      }
      return [
        `Aðalhópurinn er OH-hópur, svo að nafnið endar á -${end}.`,
        numbers === NO_NUMBER ? unwritten : `Hann er á kolefni ${numbers}.`,
      ];
    case 'ketone':
      return [
        `Aðalhópurinn er C=O inni í ${where}, svo að nafnið endar á -${end}.`,
        numbers === NO_NUMBER ? unwritten : `Hann er á kolefni ${numbers}.`,
      ];
    case 'aldehyde':
      return [
        `Aðalhópurinn er C=O á enda keðjunnar, svo að nafnið endar á -${end}. Kolefnið í honum er alltaf númer 1 og talan er ekki skrifuð.`,
      ];
    case 'acid':
      return [
        `Aðalhópurinn er COOH, svo að nafnið endar á -${end}. Kolefnið í honum er alltaf númer 1 og talan er ekki skrifuð.`,
      ];
    default: {
      const first = slots.find((slot) => slot.kind === 'alkyl')?.right ?? '';
      return [
        `Aðalhópurinn er COOH þar sem alkýlhópur er kominn í stað vetnisins, svo að nafnið endar á -${end}. Kolefnið í C=O er númer 1 og talan er ekki skrifuð.`,
        `Hópurinn hinum megin við súrefnið, ${first}, stendur fremst í nafninu og fær enga tölu.`,
      ];
    }
  }
}

/**
 * For a student who wrote the 1 that the booklet leaves out of a ring's name: that it may
 * stand there, since the verdict prints the booklet's form. Empty for any other name.
 */
export function ringOneNote(slots: readonly Slot[], picks: Picks): string {
  const wrote = slots.some((slot, index) => slot.also !== undefined && picks[index] === slot.also);
  return wrote ? `Líka má skrifa töluna 1, eins og þú gerðir: ${pickedName(slots, picks)}.` : '';
}

/** How the right name is read off the drawing, for the last verdict. */
export function explainName(mol: Molecule, parent: Parent, parts: readonly NamePart[]): string {
  const slots = slotsOf(parts);
  const size = parent.atoms.length;
  // The name without its side groups: from the chain or ring on, with a bond's number, up to
  // what the group the name ends on adds, which has sentences of its own.
  const from = slots.findIndex((slot) => slot.kind === 'stem');
  const upTo = slots.findIndex((slot) => slot.suffix);
  const kept = slots.slice(from, upTo < 0 ? undefined : upTo);
  const core = pickedName(
    kept,
    kept.map((slot) => slot.right)
  );
  const bonds = bondsUnder(mol, parent, numberingsOf(mol, parent)[0]);
  const words = bondWords(unsaturation(mol, parent));
  const { principal } = readOxygen(mol);
  const sentences: string[] = [];
  if (parent.aromatic) {
    sentences.push(`Nafnið er byggt á bensenhringnum: ${core}.`);
  } else if (principal !== null && parent.kind === 'ring') {
    sentences.push(
      `Nafnið er byggt á hringnum, því að aðalhópurinn er á honum. Hann hefur ${size} kolefni: ${core}.`
    );
  } else if (principal !== null) {
    sentences.push(`Lengsta keðjan sem aðalhópurinn er á hefur ${size} kolefni: ${core}.`);
  } else if (parent.kind === 'ring') {
    sentences.push(`Nafnið er byggt á hringnum, sem hefur ${size} kolefni: ${core}.`);
  } else if (mol.rings.length > 0) {
    const ring = Math.max(...mol.rings.map((atoms) => atoms.length));
    sentences.push(
      `Lengsta keðjan hefur ${size} kolefni, fleiri en hringurinn (${ring}): ${core}. Hringurinn er því hliðarhópur.`
    );
  } else if (words) {
    sentences.push(
      `Lengsta keðjan sem ${words.nom} ${words.plural ? 'eru' : 'er'} í hefur ${size} kolefni: ${core}.`
    );
  } else {
    sentences.push(`Lengsta keðjan hefur ${size} kolefni: ${core}.`);
  }
  sentences.push(
    ...explainBonds(
      parent,
      bonds,
      slots.some((slot) => slot.bond && slot.right !== NO_NUMBER)
    )
  );
  if (principal !== null) sentences.push(...explainMain(parent, principal, slots));

  const cited: string[] = [];
  slots.forEach((slot, index) => {
    if (slot.kind !== 'group') return;
    const locants = slots[index - 1].right;
    cited.push(locants === NO_NUMBER ? slot.right : `${locants}-${slot.right}`);
  });
  const bases = slots.filter((slot) => slot.kind === 'group').map((slot) => baseOf(slot.right));
  const counted = slots.some((slot) => slot.kind === 'group' && baseOf(slot.right) !== slot.right);
  if (cited.length === 1) {
    const single = bases[0] === slots.find((slot) => slot.kind === 'group')?.right;
    sentences.push(
      single ? `Hliðarhópurinn er ${cited[0]}.` : `Hliðarhóparnir eru eins: ${cited[0]}.`
    );
    if (counted && !single) sentences.push('Hver þeirra fær sína tölu.');
  } else if (cited.length > 1) {
    const sorted = [...bases].sort(compareIcelandic);
    sentences.push(
      `Hliðarhóparnir eru ${listed(cited)}, taldir upp í stafrófsröð (${listed(
        sorted.map((base) => base[0])
      )}).`
    );
    if (counted) sentences.push('Dí- og trí- ráða ekki röðinni.');
  }
  if (bases.includes(PHENYL)) sentences.push('Bensenhringur sem hliðarhópur heitir fenýl.');
  if (bases.includes(HYDROXY)) {
    sentences.push('OH-hópur sem víkur fyrir aðalhópnum er nefndur sem hliðarhópur: hýdroxý.');
  }
  if (bases.includes(OXO)) {
    sentences.push('C=O sem víkur fyrir aðalhópnum er nefnt sem hliðarhópur: oxó.');
  }
  const bare = (slot: Slot) =>
    slot.kind === 'locants' && !slot.bond && !slot.suffix && slot.right === NO_NUMBER;
  if (slots.some(bare)) {
    sentences.push(
      'Einn hliðarhópur á hring þarf enga tölu, því að allir staðir á hringnum eru eins.'
    );
  }
  return sentences.join(' ');
}

/* ------------------------------------------------------------------------------------ */
/* For a screen reader                                                                    */
/* ------------------------------------------------------------------------------------ */

/** How a benzene ring looks in the drawing, in the words that follow `hringur`. */
const DRAWN_RING = 'sem hringur er teiknaður inni í';

/** One carbon of the drawing in words: which it is and what it is bonded to. */
export function describeCarbon(mol: Molecule, id: number, number?: number): string {
  // Only carbons are counted: an oxygen is said with the carbon it is drawn on.
  const carbons = mol.atoms.filter((atom) => atom.element === 'C').map((atom) => atom.id);
  const nth = (atom: number) => carbons.indexOf(atom) + 1;
  const every = neighbours(mol, id);
  const next = every.filter((other) => mol.atoms[other.atom].element === 'C');
  const bonded = next.map((other) => nth(other.atom)).sort((a, b) => a - b);
  const multiple = next
    .filter((other) => !other.bond.aromatic && other.bond.order > 1)
    .map(
      (other) =>
        ` ${other.bond.order === 2 ? 'Tvítengi' : 'Þrítengi'} við kolefni ${nth(other.atom)}.`
    )
    .join('');
  // Oxygen as it is drawn: which family it makes is what the student is asked for.
  const oxygen = every
    .filter((other) => mol.atoms[other.atom].element === 'O')
    .map((other) => {
      if (other.bond.order === 2) return ' Tvítengt súrefni.';
      const far = neighbours(mol, other.atom).filter((beyond) => beyond.atom !== id);
      return far.length === 0 ? ' OH-hópur.' : ` Súrefni sem tengist kolefni ${nth(far[0].atom)}.`;
    })
    .join('');
  const tied =
    bonded.length === 0
      ? 'Tengist engu öðru kolefni.'
      : `Tengist ${bonded.length === 1 ? 'kolefni' : 'kolefnum'} ${listed(bonded)}.`;
  // The ring is described as it is drawn: its name is what the student is asked for.
  const benzene = mol.atoms[id].aromatic ? ` Í hring ${DRAWN_RING}.` : '';
  const numbered = number === undefined ? '' : ` Númer ${number}.`;
  return `Kolefni ${nth(id)} af ${carbons.length}. ${tied}${multiple}${oxygen}${benzene}${numbered}`;
}

const COUNT_WORDS = ['', 'eitt', 'tvö', 'þrjú'];

/** What kind of side group the drawing shows and how large it is, without its name. */
const sideKind = (group: SideGroup): string => {
  if (group.name === HYDROXY) return 'OH-hópur';
  if (group.name === OXO) return 'Tvítengt súrefni';
  const size = `með ${withCarbons(group.atoms.length)}`;
  if (group.name === PHENYL) return `Hringur ${size}, ${DRAWN_RING},`;
  return `${group.name.startsWith('hring') ? 'Hringur' : 'Hliðarhópur'} ${size}`;
};

/** `Hliðarhópur með 2 kolefnum er tengdur`: the side group with its verb, which follows it. */
const sideTied = (group: SideGroup): string =>
  `${sideKind(group)} ${group.name === OXO ? 'er tengt' : 'er tengdur'}`;

/**
 * The oxygen of the group the name ends on, as it is drawn and tied to `where(carbon)`:
 * what a sighted student sees, never the family it makes.
 */
function mainDrawn(mol: Molecule, where: (carbon: number) => string): string[] {
  const { groups, principal } = readOxygen(mol);
  const alkyl = esterAlkylOf(mol);
  return groups
    .filter((group) => group.family === principal)
    .map((group) => {
      const at = where(group.carbon);
      switch (group.family) {
        case 'alcohol':
          return `OH-hópur er tengdur við ${at}.`;
        case 'acid':
          return `Tvítengt súrefni og OH-hópur eru tengd við ${at}.`;
        case 'ester':
          return `Tvítengt súrefni er tengt við ${at}, og annað súrefni tengir það kolefni við hóp með ${withCarbons(
            alkyl?.atoms.length ?? 0
          )}.`;
        default:
          return `Tvítengt súrefni er tengt við ${at}.`;
      }
    });
}

/** `Í keðjunni er eitt tvítengi.` Empty where every bond is single. */
function bondsMarked(mol: Molecule, parent: Parent): string {
  const { double, triple } = unsaturation(mol, parent);
  if (double + triple === 0) return '';
  const said = [
    ...(double > 0 ? [`${COUNT_WORDS[double]} tvítengi`] : []),
    ...(triple > 0 ? [`${COUNT_WORDS[triple]} þrítengi`] : []),
  ];
  const where = parent.kind === 'ring' ? 'hringnum' : 'keðjunni';
  return ` Í ${where} ${double + triple === 1 ? 'er' : 'eru'} ${listed(said)}.`;
}

/**
 * The drawing with its chain or ring marked and no numbers on it, in words: for a ring
 * with one side group, which is named without a number.
 */
export function describeMarked(mol: Molecule, parent: Parent): string {
  // With an oxygen group the marked chain is the one it is on, which need not be the longest.
  const chain = readOxygen(mol).principal === null ? 'Lengsta keðjan er merkt' : 'Keðjan er merkt';
  const what = parent.kind === 'ring' ? 'Hringurinn er merktur' : chain;
  const drawn = parent.aromatic ? ' Inni í honum er teiknaður hringur.' : '';
  const on = parent.kind === 'ring' ? 'hringinn' : 'keðjuna';
  const each = [
    ...sideGroupsOf(mol, parent).map((group) => `${sideTied(group)} við ${on}.`),
    ...mainDrawn(mol, () => on),
  ];
  // Unnumbered, two OH groups read alike: say them once, with their count.
  const hydroxyl = `OH-hópur er tengdur við ${on}.`;
  const count = each.filter((sentence) => sentence === hydroxyl).length;
  const many = ['', '', 'Tveir', 'Þrír', 'Fjórir'][count] ?? `${count}`;
  const sides =
    count < 2
      ? each
      : [
          ...each.filter((sentence) => sentence !== hydroxyl),
          `${many} OH-hópar eru tengdir við ${on}.`,
        ];
  return `${what}, ${parent.atoms.length} kolefni.${drawn}${bondsMarked(mol, parent)} ${sides.join(' ')}`.trim();
}

/**
 * The numbered drawing in words: what a sighted student reads off the picture before
 * naming it, and no more. Counts and places, never a part of the name.
 */
export function describeNumbered(mol: Molecule, parent: Parent, order: readonly number[]): string {
  const groups = sideGroupsOf(mol, parent);
  const chain = readOxygen(mol).principal === null ? 'Lengsta keðjan' : 'Keðjan';
  const what = parent.kind === 'ring' ? 'Hringurinn' : chain;
  const drawn = parent.aromatic ? ' Inni í honum er teiknaður hringur.' : '';
  const state = parent.kind === 'ring' ? 'merktur og númeraður' : 'merkt og númeruð';
  const bonds = bondsUnder(mol, parent, order)
    .map(
      (bond) => ` ${bond.order === 2 ? 'Tvítengi' : 'Þrítengi'} er á milli ${betweenCarbons(bond)}.`
    )
    .join('');
  const sides = groups
    .map((group) => ({ group, at: order.indexOf(group.at) + 1 }))
    .sort((a, b) => a.at - b.at)
    .map(({ group, at }) => `${sideTied(group)} við kolefni ${at}.`)
    .concat(mainDrawn(mol, (carbon) => `kolefni ${order.indexOf(carbon) + 1}`));
  return `${what} er ${state}, ${parent.atoms.length} kolefni.${drawn}${bonds} ${sides.join(' ')}`.trim();
}
