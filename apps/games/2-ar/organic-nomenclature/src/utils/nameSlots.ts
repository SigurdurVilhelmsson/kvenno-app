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
  type NamePart,
  type Parent,
  type SideGroup,
} from './iupac';
import { neighbours, type Molecule } from './molecule';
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
  return { kind: 'other' };
}

const SIZE_RULE =
  'Berðu saman fjölda kolefna í hringnum og í lengstu keðjunni: nafnið er byggt á því sem hefur fleiri kolefni.';

/** Why the marked carbons are not what the name is built on. `tries` counts this check. */
export function parentHint(trace: ParentTrace, target: Parent, tries: number): string {
  const size = target.atoms.length;
  const told =
    tries < 2
      ? ''
      : target.kind === 'ring'
        ? ` Hringurinn hefur ${size} kolefni og nafnið er byggt á honum.`
        : ` Lengsta keðjan hefur ${size} kolefni.`;
  switch (trace.kind) {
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

/** Why a numbering is not the one the name uses. */
export function orderHint(mol: Molecule, parent: Parent, order: readonly number[]): string {
  const groups = sideGroupsOf(mol, parent);
  const picked = locantsUnder(groups, order);
  const right = locantsUnder(groups, numberingsOf(mol, parent)[0]);
  const ring = parent.kind === 'ring';
  if (ring && picked[0] !== 1) {
    return 'Kolefni 1 í hring er alltaf kolefni sem hliðarhópur er tengdur við.';
  }
  if (picked.every((n, k) => n === right[k])) {
    return `${orderStatus(parent, picked)} Hin leiðin gefur sömu tölur. Þá fær hliðarhópurinn sem er framar í stafrófinu lægri töluna.`;
  }
  const rule = ring
    ? 'Hringurinn er númeraður þannig að hliðarhóparnir fái lægstu mögulegu tölur.'
    : 'Keðjan er númeruð þannig að hliðarhóparnir fái lægstu mögulegu tölur.';
  const tie =
    picked[0] === right[0] ? ' Þegar fyrsta talan er sú sama á báða vegu ræður sú næsta.' : '';
  return `${orderStatus(parent, picked)} ${rule}${tie}`;
}

/* ------------------------------------------------------------------------------------ */
/* Step 3: the name, slot by slot                                                         */
/* ------------------------------------------------------------------------------------ */

export type SlotKind = 'locants' | 'group' | 'stem' | 'ending';

export interface Slot {
  kind: SlotKind;
  /** What belongs here, as its chip spells it. `NO_NUMBER`: nothing is written here. */
  right: string;
}

/** The pick that says no number is written in front of a side group. */
export const NO_NUMBER = '';

/** What the chip for `NO_NUMBER` says. */
export const NO_NUMBER_LABEL = 'engin tala';

/** One pick per slot, null while a slot is empty. */
export type Picks = readonly (string | null)[];

/**
 * The slots of a name, from the engine's parts. Every side group has a slot for its
 * numbers in front of it, also where the name writes none (one side group on a ring): that
 * a number is left out is something the student decides, not something the tray shows.
 * `hring` goes into one slot with the stem after it, and `bensen` is a stem by itself.
 */
export function slotsOf(parts: readonly NamePart[]): Slot[] {
  const slots: Slot[] = [];
  parts.forEach((part, index) => {
    const before = parts[index - 1];
    switch (part.kind) {
      case 'ring':
        return;
      case 'group':
        if (before?.kind !== 'locants') slots.push({ kind: 'locants', right: NO_NUMBER });
        slots.push({ kind: 'group', right: part.text });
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
 * from each carbon that carries a side group, both ways round.
 */
function numberingsToWeigh(parent: Parent, groups: readonly SideGroup[]): number[][] {
  if (parent.kind === 'chain') return [[...parent.atoms], [...parent.atoms].reverse()];
  const orders: number[][] = [];
  for (const first of new Set(groups.map((group) => group.at))) {
    for (const second of secondsOf(parent, first)) {
      const order = orderFrom(parent, first, second);
      if (order) orders.push(order);
    }
  }
  return orders;
}

const numeric = (a: string, b: string): number => a.localeCompare(b, 'is', { numeric: true });

/** The number chips for the side group named `group` (with its multiplier). */
function locantChips(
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
  for (const order of numberingsToWeigh(parent, groups)) add(locantsOfKind(groups, kind, order));
  const seed = right === NO_NUMBER ? [1] : right.split(',').map(Number);
  for (let shift = 0; options.size < 3 && shift < 4; shift++) {
    add(seed.map((n) => n + shift));
  }
  const chips = [...options].filter((option) => option !== NO_NUMBER).sort(numeric);
  // On a ring leaving the number out is always a choice; on a chain it never is.
  return parent.kind === 'ring' ? [NO_NUMBER, ...chips] : chips;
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
  }
  return [...options].sort((a, b) => groupRank(a) - groupRank(b));
}

/** The chain and ring chips: the right one, its neighbours in size, and ring against chain. */
function stemChips(mol: Molecule, parent: Parent, right: string): string[] {
  if (parent.aromatic) return [...new Set(['hex', 'hringhex', right])];
  const size = parent.atoms.length;
  const stems = (sizes: number[], prefix = '') =>
    sizes.filter((n) => CHAIN_STEMS[n] !== undefined).map((n) => `${prefix}${CHAIN_STEMS[n]}`);
  if (parent.kind === 'ring') {
    const rings = [size - 1, size, size + 1].filter((n) => n >= 3);
    return [...new Set([...stems([size]), ...stems(rings, 'hring'), right])];
  }
  const rings = mol.rings.map((ring) => ring.length);
  return [...new Set([...stems([size - 1, size, size + 1]), ...stems(rings, 'hring'), right])];
}

const ENDINGS = Object.values(BOND_ENDINGS);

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
  const chips = slots.map((slot, index) => {
    if (slot.kind === 'locants') {
      const after = slots[index + 1];
      // A number in front of a side group; any other number stands by itself.
      return after?.kind === 'group'
        ? locantChips(parent, groups, after.right, slot.right)
        : [slot.right];
    }
    if (slot.kind === 'group') return everyGroup;
    if (slot.kind === 'stem') return stemChips(mol, parent, slot.right);
    return [...new Set([...ENDINGS, slot.right])];
  });
  return { slots, chips };
}

/** What a chip says: its own text, or the words for "no number". */
export const chipLabel = (chip: string): string => (chip === NO_NUMBER ? NO_NUMBER_LABEL : chip);

export type Slip =
  /** The name is built on a ring and the pick is a chain, or the other way round. */
  | 'ring-or-chain'
  | 'stem'
  | 'ending'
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
  'stem',
  'ending',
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
      slips.add(ringWanted ? 'ring-or-chain' : 'stem');
    } else if (slot.kind === 'ending') {
      slips.add('ending');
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
  switch (slip) {
    case 'ring-or-chain':
      return 'Nafn sem er byggt á hring byrjar á hring- framan við fjölda kolefnanna, nafn sem er byggt á keðju gerir það ekki. Skoðaðu hvort þú merktir.';
    case 'stem':
      return ring
        ? 'Nafn hringsins ræðst af því hve mörg kolefni eru í honum, þau sem eru númeruð.'
        : 'Nafn keðjunnar ræðst af því hve mörg kolefni eru í lengstu keðjunni, þau sem eru númeruð.';
    case 'ending':
      return ring
        ? 'Endingin ræðst af tengjunum milli kolefnanna í hringnum: eintengi, tvítengi eða þrítengi.'
        : 'Endingin ræðst af tengjunum milli kolefnanna í keðjunni: eintengi, tvítengi eða þrítengi.';
    case 'order': {
      const counted = slots.some(
        (slot) => slot.kind === 'group' && baseOf(slot.right) !== slot.right
      );
      return `Ólíkir hliðarhópar eru taldir upp í stafrófsröð.${
        counted ? ' Forskeyti eins og dí- og trí- ráða ekki röðinni.' : ''
      }`;
    }
    case 'group':
      return 'Nafn hliðarhóps ræðst af fjölda kolefna í honum (metýl eitt, etýl tvö, própýl þrjú), og hringur sem hliðarhópur byrjar á hring-.';
    case 'multiplier':
      return 'Dí- eða trí- framan við hliðarhóp segir hve margir hliðarhópar eru af þeirri gerð. Teldu þá aftur.';
    case 'no-number':
      return 'Tala er aðeins skrifuð þegar staðirnir eru ólíkir. Á hring með einn hliðarhóp eru allir staðir eins.';
    case 'number-missing':
      return 'Hver hliðarhópur fær tölu kolefnisins sem hann er tengdur við. Lestu hana af tölunum á myndinni.';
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

/** How the right name is read off the drawing, for the last verdict. */
export function explainName(mol: Molecule, parent: Parent, parts: readonly NamePart[]): string {
  const slots = slotsOf(parts);
  const size = parent.atoms.length;
  const core = pickedName(
    slots.filter((slot) => slot.kind === 'stem' || slot.kind === 'ending'),
    slots.filter((slot) => slot.kind === 'stem' || slot.kind === 'ending').map((slot) => slot.right)
  );
  const sentences: string[] = [];
  if (parent.kind === 'ring') {
    sentences.push(`Nafnið er byggt á hringnum, sem hefur ${size} kolefni: ${core}.`);
  } else if (mol.rings.length > 0) {
    const ring = Math.max(...mol.rings.map((atoms) => atoms.length));
    sentences.push(
      `Lengsta keðjan hefur ${size} kolefni, fleiri en hringurinn (${ring}): ${core}. Hringurinn er því hliðarhópur.`
    );
  } else {
    sentences.push(`Lengsta keðjan hefur ${size} kolefni: ${core}.`);
  }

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
  if (slots.some((slot) => slot.kind === 'locants' && slot.right === NO_NUMBER)) {
    sentences.push(
      'Einn hliðarhópur á hring þarf enga tölu, því að allir staðir á hringnum eru eins.'
    );
  }
  return sentences.join(' ');
}

/* ------------------------------------------------------------------------------------ */
/* For a screen reader                                                                    */
/* ------------------------------------------------------------------------------------ */

/** One carbon of the drawing in words: which it is and what it is bonded to. */
export function describeCarbon(mol: Molecule, id: number, number?: number): string {
  const bonded = neighbours(mol, id)
    .map((next) => next.atom + 1)
    .sort((a, b) => a - b);
  const numbered = number === undefined ? '' : ` Númer ${number}.`;
  return `Kolefni ${id + 1} af ${mol.atoms.length}. Tengist ${
    bonded.length === 1 ? 'kolefni' : 'kolefnum'
  } ${listed(bonded)}.${numbered}`;
}

/**
 * The drawing with its chain or ring marked and no numbers on it, in words: for a ring
 * with one side group, which is named without a number.
 */
export function describeMarked(mol: Molecule, parent: Parent): string {
  const what = parent.kind === 'ring' ? 'Hringurinn er merktur' : 'Lengsta keðjan er merkt';
  const on = parent.kind === 'ring' ? 'hringinn' : 'keðjuna';
  const sides = sideGroupsOf(mol, parent).map((group) => {
    const kind = group.name.startsWith('hring') ? 'Hringur' : 'Hliðarhópur';
    return `${kind} með ${withCarbons(group.atoms.length)} er tengdur við ${on}.`;
  });
  return `${what}, ${parent.atoms.length} kolefni. ${sides.join(' ')}`.trim();
}

/**
 * The numbered drawing in words: what a sighted student reads off the picture before
 * naming it, and no more. Counts and places, never a part of the name.
 */
export function describeNumbered(mol: Molecule, parent: Parent, order: readonly number[]): string {
  const groups = sideGroupsOf(mol, parent);
  const what = parent.kind === 'ring' ? 'Hringurinn' : 'Lengsta keðjan';
  const state = parent.kind === 'ring' ? 'merktur og númeraður' : 'merkt og númeruð';
  const sides = groups
    .map((group) => ({ group, at: order.indexOf(group.at) + 1 }))
    .sort((a, b) => a.at - b.at)
    .map(({ group, at }) => {
      const kind = group.name.startsWith('hring') ? 'Hringur' : 'Hliðarhópur';
      return `${kind} með ${withCarbons(group.atoms.length)} er tengdur við kolefni ${at}.`;
    });
  return `${what} er ${state}, ${parent.atoms.length} kolefni. ${sides.join(' ')}`.trim();
}
