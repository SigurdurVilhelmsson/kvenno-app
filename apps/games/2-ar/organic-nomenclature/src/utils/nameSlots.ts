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
  joinParts,
  numberingsOf,
  sideGroupsOf,
  unsaturation,
  type NamePart,
  type Parent,
  type SideGroup,
} from './iupac';
import { bondBetween, neighbours, type Molecule } from './molecule';
import { BOND_ENDINGS, BRANCH_MULTIPLIERS, CHAIN_STEMS } from './naming';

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

const withCarbons = (count: number): string => WITH_CARBONS[count] ?? `${count} kolefnum`;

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
  const plain = mol.bonds.filter((bond) => !bond.aromatic);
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

/**
 * Why the marked carbons are not what the name is built on. `tries` counts this check, and
 * `bonds` is the target's double and triple bonds, where it has any.
 */
export function parentHint(
  trace: ParentTrace,
  target: Parent,
  tries: number,
  bonds: BondCount = NO_BONDS
): string {
  const size = target.atoms.length;
  const words = bondWords(bonds);
  const inIt = words ? ` sem ${words.nom} ${words.plural ? 'eru' : 'er'} í` : '';
  const told =
    tries < 2
      ? ''
      : target.kind === 'ring'
        ? ` Hringurinn hefur ${size} kolefni og nafnið er byggt á honum.`
        : ` Lengsta keðjan${inIt} hefur ${size} kolefni.`;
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

/**
 * Where the bonds and the side groups land under a numbering, beside the drawing: one
 * sentence, the bonds first, since they are what the numbering looks at first.
 */
export function numberingStatus(mol: Molecule, parent: Parent, order: readonly number[]): string {
  const bonds = bondStatus(parent, bondsUnder(mol, parent, order));
  const locants = locantsUnder(sideGroupsOf(mol, parent), order);
  if (bonds === '') return orderStatus(parent, locants);
  if (locants.length === 0) return bonds;
  const groups =
    locants.length === 1
      ? `hliðarhópurinn er tengdur við kolefni ${locants[0]}`
      : `hliðarhóparnir eru tengdir við kolefni ${listed(locants)}`;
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

  // Double and triple bonds decide first; the side groups only where the bonds do not.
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

  if (ring && !words && picked[0] !== 1) {
    return 'Kolefni 1 í hring er alltaf kolefni sem hliðarhópur er tengdur við.';
  }
  if (picked.every((n, k) => n === right[k])) {
    return `${bondsFirst}${orderStatus(parent, picked)} Hin leiðin gefur sömu tölur. Þá fær hliðarhópurinn sem er framar í stafrófinu lægri töluna.`;
  }
  const rule = `${what} þannig að hliðarhóparnir fái lægstu mögulegu tölur.`;
  const tie =
    picked[0] === right[0] ? ' Þegar fyrsta talan er sú sama á báða vegu ræður sú næsta.' : '';
  return `${bondsFirst}${orderStatus(parent, picked)} ${rule}${tie}`;
}

/* ------------------------------------------------------------------------------------ */
/* Step 3: the name, slot by slot                                                         */
/* ------------------------------------------------------------------------------------ */

export type SlotKind = 'locants' | 'group' | 'stem' | 'ending';

export interface Slot {
  kind: SlotKind;
  /** What belongs here, as its chip spells it. `NO_NUMBER`: nothing is written here. */
  right: string;
  /** A number slot that holds a double or triple bond's number, not a side group's. */
  bond?: boolean;
}

/** The pick that says no number is written in front of a side group or an ending. */
export const NO_NUMBER = '';

/** What the chip for `NO_NUMBER` says. */
export const NO_NUMBER_LABEL = 'engin tala';

/** One pick per slot, null while a slot is empty. */
export type Picks = readonly (string | null)[];

/**
 * The slots of a name, from the engine's parts. Every side group has a slot for its
 * numbers in front of it, also where the name writes none (one side group on a ring): that
 * a number is left out is something the student decides, not something the tray shows.
 * The same holds for the number of a double or triple bond, in front of its ending.
 * `hring` goes into one slot with the stem after it, and `bensen` is a stem by itself.
 */
export function slotsOf(parts: readonly NamePart[]): Slot[] {
  const slots: Slot[] = [];
  parts.forEach((part, index) => {
    const before = parts[index - 1];
    switch (part.kind) {
      case 'ring':
        return;
      case 'locants':
        slots.push(
          parts[index + 1]?.kind === 'ending'
            ? { kind: 'locants', right: part.text, bond: true }
            : { kind: 'locants', right: part.text }
        );
        return;
      case 'group':
        if (before?.kind !== 'locants') slots.push({ kind: 'locants', right: NO_NUMBER });
        slots.push({ kind: 'group', right: part.text });
        return;
      case 'ending':
        // A double or triple bond has a slot for its number too, also where none is written.
        if (part.text !== BOND_ENDINGS.single && before?.kind !== 'locants') {
          slots.push({ kind: 'locants', right: NO_NUMBER, bond: true });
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
 * group, both ways round.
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
  for (const first of new Set(groups.map((group) => group.at))) {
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
      return after?.kind === 'group'
        ? locantChips(mol, parent, groups, after.right, slot.right)
        : [slot.right];
    }
    if (slot.kind === 'group') return everyGroup;
    if (slot.kind === 'stem') return stemChips(mol, parent, slot.right);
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
    if (pick === slot.right || pick === null) return;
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
  switch (slip) {
    case 'benzene':
      return 'Hringurinn sem er teiknaður inni í sexhringnum táknar tvítengi og eintengi til skiptis sem flakka stöðugt um hringinn. Slíkur hringur á sitt eigið nafn.';
    case 'bond-no-number':
      return ring
        ? 'Tala er aðeins skrifuð þegar staðirnir eru ólíkir. Tvítengi í hring er alltaf á milli kolefna 1 og 2.'
        : 'Tala er aðeins skrifuð þegar staðirnir eru ólíkir. Í svona stuttri keðju getur tengið aðeins verið á einum stað.';
    case 'bond-number-missing':
      return 'Tvítengi eða þrítengi í keðju fær tölu í nafninu: lægri tölu kolefnanna tveggja sem það tengir. Talan stendur beint framan við endinguna.';
    case 'bond-number-each':
      return 'Hvert tvítengi fær sína tölu: lægri tölu kolefnanna tveggja sem það tengir.';
    case 'bond-numbers':
      return 'Talan framan við endinguna segir hvar tvítengið eða þrítengið er: hún er lægri tala kolefnanna tveggja sem það tengir. Lestu hana af tölunum á myndinni.';
    case 'ring-or-chain':
      return 'Nafn sem er byggt á hring byrjar á hring- framan við fjölda kolefnanna, nafn sem er byggt á keðju gerir það ekki. Skoðaðu hvort þú merktir.';
    case 'stem':
      return ring
        ? 'Nafn hringsins ræðst af því hve mörg kolefni eru í honum, þau sem eru númeruð.'
        : 'Nafn keðjunnar ræðst af því hve mörg kolefni eru í lengstu keðjunni, þau sem eru númeruð.';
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
        ? 'Í hring er talið yfir tvítengið, svo að það er alltaf á milli kolefna 1 og 2 og talan er ekki skrifuð.'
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

/** How the right name is read off the drawing, for the last verdict. */
export function explainName(mol: Molecule, parent: Parent, parts: readonly NamePart[]): string {
  const slots = slotsOf(parts);
  const size = parent.atoms.length;
  // The name without its side groups: from the chain or ring on, with a bond's number.
  const from = slots.findIndex((slot) => slot.kind === 'stem');
  const core = pickedName(
    slots.slice(from),
    slots.slice(from).map((slot) => slot.right)
  );
  const bonds = bondsUnder(mol, parent, numberingsOf(mol, parent)[0]);
  const words = bondWords(unsaturation(mol, parent));
  const sentences: string[] = [];
  if (parent.aromatic) {
    sentences.push(`Nafnið er byggt á bensenhringnum: ${core}.`);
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
  if (slots.some((slot) => slot.kind === 'locants' && !slot.bond && slot.right === NO_NUMBER)) {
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
  const next = neighbours(mol, id);
  const bonded = next.map((other) => other.atom + 1).sort((a, b) => a - b);
  const multiple = next
    .filter((other) => !other.bond.aromatic && other.bond.order > 1)
    .map(
      (other) =>
        ` ${other.bond.order === 2 ? 'Tvítengi' : 'Þrítengi'} við kolefni ${other.atom + 1}.`
    )
    .join('');
  // The ring is described as it is drawn: its name is what the student is asked for.
  const benzene = mol.atoms[id].aromatic ? ` Í hring ${DRAWN_RING}.` : '';
  const numbered = number === undefined ? '' : ` Númer ${number}.`;
  return `Kolefni ${id + 1} af ${mol.atoms.length}. Tengist ${
    bonded.length === 1 ? 'kolefni' : 'kolefnum'
  } ${listed(bonded)}.${multiple}${benzene}${numbered}`;
}

const COUNT_WORDS = ['', 'eitt', 'tvö', 'þrjú'];

/** What kind of side group the drawing shows and how large it is, without its name. */
const sideKind = (group: SideGroup): string => {
  const size = `með ${withCarbons(group.atoms.length)}`;
  if (group.name === PHENYL) return `Hringur ${size}, ${DRAWN_RING},`;
  return `${group.name.startsWith('hring') ? 'Hringur' : 'Hliðarhópur'} ${size}`;
};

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
  const what = parent.kind === 'ring' ? 'Hringurinn er merktur' : 'Lengsta keðjan er merkt';
  const drawn = parent.aromatic ? ' Inni í honum er teiknaður hringur.' : '';
  const on = parent.kind === 'ring' ? 'hringinn' : 'keðjuna';
  const sides = sideGroupsOf(mol, parent).map(
    (group) => `${sideKind(group)} er tengdur við ${on}.`
  );
  return `${what}, ${parent.atoms.length} kolefni.${drawn}${bondsMarked(mol, parent)} ${sides.join(' ')}`.trim();
}

/**
 * The numbered drawing in words: what a sighted student reads off the picture before
 * naming it, and no more. Counts and places, never a part of the name.
 */
export function describeNumbered(mol: Molecule, parent: Parent, order: readonly number[]): string {
  const groups = sideGroupsOf(mol, parent);
  const what = parent.kind === 'ring' ? 'Hringurinn' : 'Lengsta keðjan';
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
    .map(({ group, at }) => `${sideKind(group)} er tengdur við kolefni ${at}.`);
  return `${what} er ${state}, ${parent.atoms.length} kolefni.${drawn}${bonds} ${sides.join(' ')}`.trim();
}
