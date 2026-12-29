import { capitalised, CHAIN_STEMS } from '@shared/engine/organicStems';

import {
  ATOMIC_NUMBER,
  cisTransName,
  cisTransOf,
  comparePriority,
  groupLabel,
  hasTwoForms,
  HYDROGEN,
  letterName,
  letterOf,
  moleculeOf,
  plainName,
  priorityOn,
  ringCisTrans,
  ringHasTwoForms,
  ringName,
  type DoubleBond,
  type Letter,
  type OnCarbon,
  type RingForm,
} from '../utils/spatial';

/**
 * Cis, trans, E og Z: what the naming booklet of EFNA3LÍ05 teaches of rúmhverfur, on alkenes
 * and on rings. A file of molecules and of sentences: every name, answer and reason is worked
 * out from what stands where (`utils/spatial.ts`).
 */

export const FORMS_TITLE = 'Cis, trans, E og Z';

/** A picture of a double bond, or of a ring from the side. */
export type Shape = { bond: DoubleBond; ring?: undefined } | { ring: RingForm; bond?: undefined };

export const nameOf = (shape: Shape): string =>
  shape.bond ? cisTransName(shape.bond) : ringName(shape.ring);
/** The name that leaves the shape out, for a question on whether there are two shapes. */
export const shapelessName = (shape: Shape): string => nameOf(shape).replace(/^(cis|trans)-/, '');
export const twoForms = (shape: Shape): boolean =>
  shape.bond ? hasTwoForms(shape.bond) : ringHasTwoForms(shape.ring);

const bond = (left: OnCarbon, right: OnCarbon): Shape & { bond: DoubleBond } => ({
  bond: { left, right },
});
const ring = (
  size: RingForm['size'],
  ...groups: [at: number, group: RingForm['groups'][number]['group'], up: boolean][]
): Shape & { ring: RingForm } => ({
  ring: { size, groups: groups.map(([at, group, up]) => ({ at, group, up })) },
});

const H = HYDROGEN;

// ---------------------------------------------------------------------------------------
// The items
// ---------------------------------------------------------------------------------------

/** Which of the four molecules have a cis and a trans form: every one that does is ticked. */
export interface WhichItem {
  kind: 'which';
  shapes: readonly Shape[];
}
/** Which drawing shows the molecule named. The first one listed is the one asked for. */
export interface DrawingItem {
  kind: 'drawing';
  shapes: readonly Shape[];
}
/** The group with priority on each carbon, then Z or E. */
export interface LetterItem {
  kind: 'letter';
  bond: DoubleBond;
}
export type FormsItem = WhichItem | DrawingItem | LetterItem;

export const FORMS_ITEMS: readonly FormsItem[] = [
  {
    kind: 'which',
    shapes: [
      bond(['C', H], ['CC', H]),
      bond([H, H], ['C', H]),
      bond(['C', 'C'], ['C', H]),
      bond(['Cl', H], [H, 'C']),
    ],
  },
  {
    kind: 'drawing',
    shapes: [
      bond(['C', H], [H, 'CC']),
      bond(['C', H], ['CC', H]),
      bond(['CC', H], [H, 'CC']),
      bond([H, H], ['CCC', H]),
    ],
  },
  {
    kind: 'which',
    shapes: [
      ring(4, [1, 'C', true], [3, 'C', true]),
      ring(5, [1, 'Cl', true], [1, 'Cl', false]),
      ring(6, [1, 'C', true]),
      ring(5, [1, 'Br', true], [2, 'Cl', false]),
    ],
  },
  {
    kind: 'drawing',
    shapes: [
      ring(5, [1, 'C', true], [3, 'C', true]),
      ring(5, [1, 'C', true], [3, 'C', false]),
      ring(5, [1, 'C', true], [2, 'C', true]),
      ring(5, [1, 'C', true], [2, 'C', false]),
    ],
  },
  { kind: 'letter', bond: { left: ['Cl', H], right: ['Br', 'C'] } },
  // The two metýl groups are on one side, and the letter is still E.
  { kind: 'letter', bond: { left: ['C', H], right: ['C', 'Cl'] } },
  // The first atom is carbon in both: the next ones out decide, not the longer chain.
  { kind: 'letter', bond: { left: [H, 'C'], right: ['CCC', 'C(C)C'] } },
  // One O outweighs two C.
  { kind: 'letter', bond: { left: ['C', H], right: ['C(C)C', 'CO'] } },
];

/** The atomic numbers a student needs here, in the order of the table. */
export const NUMBERS_NEEDED: readonly (keyof typeof ATOMIC_NUMBER)[] = ['H', 'C', 'O', 'Cl', 'Br'];

// ---------------------------------------------------------------------------------------
// What is said
// ---------------------------------------------------------------------------------------

const RING_WITH: Record<RingForm['size'], string> = { 4: 'fjórum', 5: 'fimm', 6: 'sex' };
const upDown = (up: boolean) => (up ? 'upp' : 'niður');
const ringGroupLabel = (group: string) => groupLabel(group);

/** What a drawing shows, for a screen reader: what stands where, and no name. */
export function describe(shape: Shape): string {
  if (shape.bond) {
    const on = ([top, bottom]: OnCarbon) =>
      `${groupLabel(top)} fyrir ofan og ${groupLabel(bottom)} fyrir neðan`;
    return `Tvítengi milli tveggja kolefna. Vinstra megin er ${on(shape.bond.left)}. Hægra megin er ${on(shape.bond.right)}.`;
  }
  const { size, groups } = shape.ring;
  return `Hringur með ${RING_WITH[size]} kolefnum, séður frá hlið. ${groups
    .map(({ at, group, up }) => `${ringGroupLabel(group)} vísar ${upDown(up)} frá kolefni ${at}.`)
    .join(' ')}`;
}

export const WHICH_QUESTION = 'Hver þessara efna eiga sér bæði cis- og trans-hverfu?';
export const WHICH_NOTE = 'Merktu við öll sem eiga við.';
export const drawingQuestion = (item: DrawingItem) =>
  `Hvaða teikning sýnir ${nameOf(item.shapes[0])}?`;
export const LETTER_QUESTION = 'Er þetta Z eða E?';
export const LETTER_NOTE =
  'Ýttu á hópinn sem hefur forgang á hvoru kolefni og veldu svo hvort forgangshóparnir eru sömu megin eða hvor sínum megin.';

export const LETTER_OPTIONS: readonly { id: Letter; label: string }[] = [
  { id: 'Z', label: 'Z: sömu megin' },
  { id: 'E', label: 'E: hvor sínum megin' },
];

/** The rule behind each kind of item, as `Vísbending` says it. It costs nothing. */
export function hintFor(item: FormsItem): string {
  if (item.kind === 'letter')
    return 'Berðu fyrst saman atómin tvö sem eru tengd beint við kolefnið: það sem hefur hærri sætistölu hefur forgang. Séu þau eins er litið á næstu atóm utar og fyrsti munurinn ræður.';
  if (item.shapes[0].bond)
    return item.kind === 'which'
      ? 'Skoðaðu kolefnin tvö í tvítenginu hvort fyrir sig. Séu tveir eins hópar á öðru þeirra breytir engu þótt þeim sé víxlað.'
      : 'Lestu nafnið frá hægri: tvítengið, hvar það byrjar og hve löng keðjan er. Cis- er sömu megin og trans- hvor sínum megin.';
  return item.kind === 'which'
    ? 'Tveir hópar geta verið sömu megin við hringinn eða hvor sínum megin, ef þeir eru á tveimur kolefnum hans.'
    : 'Tölurnar segja á hvaða kolefnum hringsins hóparnir eru. Cis- er sömu megin við hringinn og trans- hvor sínum megin.';
}

const COUNTED: Record<string, string> = { [HYDROGEN]: 'tvö H' };

/** Why a molecule has only one form. */
export function whyOneForm(shape: Shape): string {
  const name = capitalised(shapelessName(shape));
  if (shape.ring) {
    return shape.ring.groups.length < 2
      ? `${name}: aðeins einn hópur er á hringnum.`
      : `${name}: báðir hóparnir eru á sama kolefni.`;
  }
  const twice = [shape.bond.left, shape.bond.right].find((on) => priorityOn(on) === null)!;
  return `${name}: ${COUNTED[twice[0]] ?? `tveir ${groupLabel(twice[0])}-hópar`} á sama kolefni.`;
}

/** The reason under the last verdict on which molecules have two forms. */
export function whyWhich(item: WhichItem): string {
  const only = item.shapes.filter((shape) => !twoForms(shape)).map(whyOneForm);
  const rule = item.shapes[0].bond
    ? 'Hverfurnar eru tvær þegar á hvoru kolefni tvítengisins eru tveir ólíkir hópar.'
    : 'Hverfurnar eru tvær þegar hópar eru á tveimur kolefnum hringsins.';
  return `${rule} ${only.join(' ')}`;
}

export const whichAnswer = (item: WhichItem): string =>
  item.shapes.filter(twoForms).map(shapelessName).join(' og ');

/** A first wrong set of ticks: which way it is wrong, and not where. */
export function whichSlip(item: WhichItem, ticked: ReadonlySet<number>): string {
  const extra = item.shapes.some((shape, index) => ticked.has(index) && !twoForms(shape));
  const isBond = item.shapes[0].bond !== undefined;
  if (extra)
    return isBond
      ? 'Í einhverju efnanna sem þú merktir við eru tveir eins hópar á sama kolefni tvítengisins. Þótt þeim sé víxlað verður til sama sameind.'
      : 'Í einhverju efnanna sem þú merktir við er ekki hægt að færa hóp upp eða niður þannig að önnur sameind verði til.';
  return isBond
    ? 'Það sem þú merktir við er rétt, en fleiri efni eiga við. Skoðaðu hvort kolefni tvítengisins fyrir sig: eru hóparnir á því ólíkir?'
    : 'Það sem þú merktir við er rétt, en fleiri efni eiga við. Skoðaðu hvort hóparnir eru á tveimur kolefnum hringsins.';
}

const SIDES = { cis: 'sömu megin við', trans: 'hvor sínum megin við' } as const;

/** Why a drawing has the name asked for, or what the drawing picked is called. */
export function whyDrawing(item: DrawingItem): string {
  const [shape] = item.shapes;
  const form = nameOf(shape).startsWith('cis') ? 'cis' : 'trans';
  if (shape.ring) {
    const [a, b] = shape.ring.groups;
    return `Hóparnir eru á kolefnum ${a.at} og ${b.at} og ${SIDES[form]} hringinn: ${form}.`;
  }
  const carbons = moleculeOf(shape.bond).atoms.filter(({ element }) => element === 'C').length;
  const [left, right] = [shape.bond.left, shape.bond.right].map((on) =>
    groupLabel(on.find((group) => group !== HYDROGEN)!)
  );
  return `Kolefnin eru ${carbons} (${CHAIN_STEMS[carbons]}-) og tvítengið byrjar á kolefni ${
    plainName(shape.bond)!.match(/-(\d)-en/)![1]
  }. Hóparnir ${left} og ${right} eru ${SIDES[form]} tvítengið: ${form}.`;
}
export const drawingSlip = (picked: Shape): string => `Þessi teikning sýnir ${nameOf(picked)}.`;

const and = (items: readonly string[]) =>
  `${items.slice(0, -1).join(', ')} og ${items[items.length - 1]}`;

/** Which group has priority on one carbon, and why. */
export function whyPriority(on: OnCarbon, side: 'left' | 'right'): string {
  const where = side === 'left' ? 'Vinstra megin' : 'Hægra megin';
  const compared = comparePriority(on[0], on[1]);
  if (!compared) throw new Error('two like groups have no priority');
  const winner = compared.winner;
  const loser = winner === 0 ? 1 : 0;
  const [a, b] = [groupLabel(on[winner]), groupLabel(on[loser])];
  if (compared.step === 1) {
    const [x, y] = [compared.sets[winner][0], compared.sets[loser][0]];
    return `${where} hefur ${a} forgang yfir ${b} (${x} ${ATOMIC_NUMBER[x]}, ${y} ${ATOMIC_NUMBER[y]}).`;
  }
  return `${where} byrja báðir hóparnir á C. Næst utar eru ${and(compared.sets[winner])} í ${a} en ${and(compared.sets[loser])} í ${b}, svo að ${a} hefur forgang.`;
}

/** The reason under a letter item once the answer is out. */
export function whyLetter({ bond: { left, right } }: LetterItem): string {
  const letter = letterOf({ left, right });
  const name = letterName({ left, right });
  return `${whyPriority(left, 'left')} ${whyPriority(right, 'right')} Forgangshóparnir eru ${
    letter === 'Z' ? 'sömu megin' : 'hvor sínum megin'
  }: ${letter}.${name ? ` Nafnið er ${name}.` : ''}`;
}

/** The marks a student sets on a letter item: a place on each carbon, then the letter. */
export interface LetterPicks {
  left: 0 | 1 | null;
  right: 0 | 1 | null;
  letter: Letter | null;
}
export const NO_PICKS: LetterPicks = { left: null, right: null, letter: null };

export type LetterVerdict = 'right' | 'priority' | 'letter';

/** The first thing wrong, in the order the rule is used. */
export function judgeLetter({ bond: on }: LetterItem, picks: LetterPicks): LetterVerdict {
  if (picks.left !== priorityOn(on.left) || picks.right !== priorityOn(on.right)) return 'priority';
  return picks.letter === letterOf(on) ? 'right' : 'letter';
}

export function prioritySlip({ bond: on }: LetterItem, picks: LetterPicks): string {
  const both = picks.left !== priorityOn(on.left) && picks.right !== priorityOn(on.right);
  return `${
    both
      ? 'Forgangurinn er á hvorugu kolefninu réttur.'
      : 'Forgangurinn er réttur á öðru kolefninu en ekki á hinu.'
  } Berðu saman atómin tvö sem eru tengd beint við kolefnið. Séu þau eins er litið á næstu atóm utar.`;
}

// ---------------------------------------------------------------------------------------
// The predictions, and the pictures in them
// ---------------------------------------------------------------------------------------

export const TURN = [bond(['C', H], [H, 'C']), bond(['C', H], ['C', H])] as const;
export const RING_PAIR = [
  ring(4, [1, 'C', true], [2, 'C', true]),
  ring(4, [1, 'C', true], [2, 'C', false]),
] as const;
export const NEITHER = bond(['Br', 'Cl'], ['C', H]);
export const TIED = bond([H, 'C'], ['C', 'CC']);

/** Held by a test, since the predictions' texts speak of them. */
export const formOf = (shape: Shape) =>
  shape.bond ? cisTransOf(shape.bond) : ringCisTrans(shape.ring);
