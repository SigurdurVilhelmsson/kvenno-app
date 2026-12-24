import { Fragment, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  ActionButton,
  FeedbackPanel,
  PracticeActions,
  PredictionStep,
  ResultScreen,
  SectionBar,
} from '@shared/components';
import {
  focusTarget,
  revealSpan,
  useArmedAfter,
  useArmedSince,
  useIsWide,
  useItemTop,
  useRevealAfterCommit,
  useScreenTop,
} from '@shared/utils';

import {
  ACIDS_PRACTICE,
  ALCOHOLS_PRACTICE,
  BENZENE_PRACTICE,
  BONDS_PRACTICE,
  GROUPS_PRACTICE,
  RINGS_PRACTICE,
  type Practice,
  type PracticeId,
} from '../data/naming-practice';
import {
  esterAlkylOf,
  FAMILY_SUFFIX,
  joinParts,
  nameMolecule,
  numberingsOf,
  partsWith,
  sideGroupsOf,
  type NamePart,
  type Parent,
} from '../utils/iupac';
import type { Molecule } from '../utils/molecule';
import {
  bondCount,
  bondWords,
  chipLabel,
  describeMarked,
  describeNumbered,
  emptyPicks,
  explainName,
  firstEmpty,
  hyphensBefore,
  isComplete,
  isRightOrder,
  listed,
  nameHint,
  NO_NUMBER,
  numberingStatus,
  orderFrom,
  orderHint,
  parentHint,
  PHENYL,
  pickedName,
  secondsOf,
  startsOf,
  traceParent,
  trayFor,
  type Slot,
  type SlotKind,
} from '../utils/nameSlots';
import { BOND_ENDINGS, CHAIN_STEMS } from '../utils/naming';
import { readOxygen } from '../utils/oxygen';
import { LineView } from './LineView';

/**
 * A practice on naming from a drawing, for what the class's naming booklet teaches beyond
 * the unbranched chain: two kinds of side group on one chain, rings, double and triple
 * bonds with side groups, and benzene. One screen serves every such practice; the
 * molecules are its only difference.
 *
 * Each molecule is named in three steps, as in Lengsta keðjan, and each step is checked
 * before the next opens, since a name built on the wrong carbons teaches nothing:
 *
 *  1. mark the carbons the name is built on (the longest chain, or the ring);
 *  2. number them (the end that gets 1; on a ring, carbon 1 and then carbon 2);
 *  3. build the name part by part, from left to right.
 *
 * The first two steps have `Reyna aftur` and no `Næsta`. The name has the two tries every
 * practice has. Every name, chip, hint and explanation is worked out from the structure
 * (`utils/iupac.ts`, `utils/nameSlots.ts`): this file holds no name of a molecule.
 *
 * An item counts when the chain or ring was right within two tries, the numbering on the
 * first try (within two on a ring, where there are more than two ways to number), and the
 * name before it was printed.
 */

const PREDICTIONS = 1;

const SINGLE = BOND_ENDINGS.single;

/** The numbers a numbering puts on a chain or ring. */
const numbersOf = (order: readonly number[]): Map<number, number> =>
  new Map(order.map((id, k) => [id, k + 1]));

// ---------------------------------------------------------------------------------------
// The opening predictions. Every name and number in them is read off the molecule.
// ---------------------------------------------------------------------------------------

function reading(mol: Molecule) {
  const named = nameMolecule(mol);
  const parent = named.parents[0];
  const order = numberingsOf(mol, parent)[0];
  return { named, parent, order, parts: partsWith(mol, parent, order) };
}

const G = reading(GROUPS_PRACTICE.predict);

/** The same side groups with their numbers, cited in the order of the numbers instead. */
function citedByNumber(parts: readonly NamePart[]): string {
  const end = parts.findIndex((part) => part.kind === 'stem' || part.kind === 'ring');
  const groups: NamePart[][] = [];
  parts.slice(0, end).forEach((part) => {
    if (part.kind === 'locants' || groups.length === 0) groups.push([part]);
    else groups[groups.length - 1].push(part);
  });
  const first = (group: NamePart[]) => Number(group[0].text.split(',')[0]);
  return joinParts([...groups.sort((a, b) => first(a) - first(b)).flat(), ...parts.slice(end)]);
}

export const GROUPS_RIGHT_NAME = G.named.name;
export const GROUPS_NUMBER_ORDER_NAME = citedByNumber(G.parts);

const G_GROUPS = sideGroupsOf(GROUPS_PRACTICE.predict, G.parent)
  .map((group) => ({ name: group.name, at: G.order.indexOf(group.at) + 1 }))
  .sort((a, b) => a.at - b.at);

/** The two side groups in the order the name cites them. */
const G_CITED = G.parts.filter((part) => part.kind === 'group').map((part) => part.text);

const R = reading(RINGS_PRACTICE.predict);
const R_RING = R.parent.atoms.length;
const R_SIDE = RINGS_PRACTICE.predict.atoms.length - R_RING;

/** The unbranched chain with as many carbons as the ring. */
const R_CHAIN = `${CHAIN_STEMS[R_RING]}${SINGLE}`;

export const RINGS_RIGHT_NAME = R.named.name;
/** The name that takes the short chain for the parent and the ring for its side group. */
export const RINGS_CHAIN_NAME = `hring${CHAIN_STEMS[R_RING]}ýl${CHAIN_STEMS[R_SIDE]}${SINGLE}`;
/** The name that counts every carbon as one chain. */
export const RINGS_COUNT_NAME = `${CHAIN_STEMS[R_RING + R_SIDE]}${SINGLE}`;

const B = reading(BONDS_PRACTICE.predict);
const B_SIDE = sideGroupsOf(BONDS_PRACTICE.predict, B.parent)[0].name;

export const BONDS_RIGHT_NAME = B.named.name;
/** The name counted from the other end, where the side group gets the lower number. */
export const BONDS_OTHER_END_NAME = joinParts(
  partsWith(BONDS_PRACTICE.predict, B.parent, [...B.order].reverse())
);

const Z = reading(BENZENE_PRACTICE.predict);
const Z_RING = Z.parent.atoms.length;
const Z_SIDE = BENZENE_PRACTICE.predict.atoms.length - Z_RING;
/** The ring with as many carbons and single bonds only. */
const Z_PLAIN_RING = `hring${CHAIN_STEMS[Z_RING]}${SINGLE}`;

export const BENZENE_RIGHT_NAME = Z.named.name;
/** The name that reads the ring as one with single bonds only. */
export const BENZENE_PLAIN_RING_NAME = `${CHAIN_STEMS[Z_SIDE]}ýl${Z_PLAIN_RING}`;
/** The name that takes the one carbon for the parent and the ring for its side group. */
export const BENZENE_SIDE_NAME = `${PHENYL}${CHAIN_STEMS[Z_SIDE]}${SINGLE}`;

const A = reading(ALCOHOLS_PRACTICE.predict);
const A_SIDE = sideGroupsOf(ALCOHOLS_PRACTICE.predict, A.parent)[0].name;
const A_ENDING = FAMILY_SUFFIX.alcohol;

export const ALCOHOLS_RIGHT_NAME = A.named.name;
/** The name counted from the other end, where the side group gets the lower number. */
export const ALCOHOLS_OTHER_END_NAME = joinParts(
  partsWith(ALCOHOLS_PRACTICE.predict, A.parent, [...A.order].reverse())
);

const E = reading(ACIDS_PRACTICE.predict);
/** The carbons of the part the C=O is in, and of the group on the far side of the oxygen. */
const E_NEAR = E.parent.atoms.length;
const E_GROUP = esterAlkylOf(ACIDS_PRACTICE.predict);
const E_FAR = E_GROUP?.atoms.length ?? 0;
const E_FAR_NAME = E_GROUP?.name ?? '';
/** The acid with as many carbons as the near part, and what its name becomes in an ester's. */
const E_ACID = `${CHAIN_STEMS[E_NEAR]}${SINGLE}${FAMILY_SUFFIX.acid}`;
const E_ACID_PART = `${CHAIN_STEMS[E_NEAR]}${SINGLE}${FAMILY_SUFFIX.ester}`;

export const ACIDS_RIGHT_NAME = E.named.name;
/** The two parts read the wrong way round, which is the name of another ester. */
export const ACIDS_SWAPPED_NAME = `${CHAIN_STEMS[E_NEAR]}ýl${CHAIN_STEMS[E_FAR]}${SINGLE}${FAMILY_SUFFIX.ester}`;
/** The name that counts every carbon as one chain. */
export const ACIDS_COUNT_NAME = `${CHAIN_STEMS[E_NEAR + E_FAR]}${SINGLE}${FAMILY_SUFFIX.ester}`;

const DRAWING_RULE =
  'Þetta er beinagrindarmynd: hvert horn og hver endi á striki er kolefni, og vetnisatómin eru ekki teiknuð.';

/** The same for a drawing with oxygen in it, where a letter stands and an OH shows its H. */
const DRAWING_RULE_OXYGEN =
  'Þetta er beinagrindarmynd: hvert horn og hver endi á striki er kolefni, O er súrefni og vetni er aðeins teiknað í OH-hópi.';

/** How many carbons, in the dative: `einu kolefni`, `þremur kolefnum`. */
const withCarbons = (count: number) =>
  count === 1
    ? 'einu kolefni'
    : `${['', '', 'tveimur', 'þremur', 'fjórum'][count] ?? count} kolefnum`;

/** A name that opens a sentence takes a capital, as elsewhere in the game. */
const capitalised = (name: string) => `${name[0].toUpperCase()}${name.slice(1)}`;

/** A name in running text stays on one line: at 360 px it would break at a hyphen. */
function Name({ children }: { children: string }) {
  return <span className="whitespace-nowrap">{children}</span>;
}

interface Opening {
  setup: ReactNode;
  question: string;
  options: { id: string; label: string }[];
  outcome: string;
  explanation: ReactNode;
  shown: ReactNode;
}

const shownName = (name: string, note: string) => (
  <figure className="text-center">
    <p className="text-lg font-semibold text-warm-900">{name}</p>
    <figcaption className="mt-1 text-sm text-warm-700">{note}</figcaption>
  </figure>
);

const OPENINGS: Record<PracticeId, Opening> = {
  groups: {
    setup: (
      <>
        <p className="mb-3 text-sm text-warm-700">
          {DRAWING_RULE} Lengsta keðjan hefur {G.parent.atoms.length} kolefni og á henni eru tveir
          ólíkir hliðarhópar:{' '}
          {listed(G_GROUPS.map((group) => `${group.name} á kolefni ${group.at}`))}.
        </p>
        <LineView
          mol={GROUPS_PRACTICE.predict}
          parent={G.parent.atoms}
          numbers={numbersOf(G.order)}
          label={describeNumbered(GROUPS_PRACTICE.predict, G.parent, G.order)}
        />
      </>
    ),
    question: 'Hvað heitir sameindin?',
    options: [
      { id: 'numbers', label: GROUPS_NUMBER_ORDER_NAME },
      { id: 'alphabet', label: GROUPS_RIGHT_NAME },
      { id: 'both', label: 'Bæði nöfnin eru rétt' },
    ],
    outcome: 'alphabet',
    explanation: (
      <>
        Hver sameind á eitt nafn. Ólíkir hliðarhópar (í heftinu: aukahópar) eru taldir upp í
        stafrófsröð, ekki í röð talnanna, og hvor hópur heldur sinni tölu. Sameindin heitir því{' '}
        <Name>{GROUPS_RIGHT_NAME}</Name>.
      </>
    ),
    shown: shownName(GROUPS_RIGHT_NAME, `Í stafrófinu kemur ${G_CITED.join(' á undan ')}.`),
  },
  rings: {
    setup: (
      <>
        <p className="mb-3 text-sm text-warm-700">
          {DRAWING_RULE} Hér mynda {R_RING} kolefni hring, og við hringinn er tengd keðja með{' '}
          {R_SIDE} kolefnum.
        </p>
        <LineView
          mol={RINGS_PRACTICE.predict}
          label={`Beinagrindarmynd: hringur með ${R_RING} kolefnum. Við eitt kolefni hans er tengd keðja með ${R_SIDE} kolefnum.`}
        />
      </>
    ),
    question: 'Hvað heitir sameindin?',
    options: [
      { id: 'chain', label: RINGS_CHAIN_NAME },
      { id: 'ring', label: RINGS_RIGHT_NAME },
      { id: 'count', label: RINGS_COUNT_NAME },
    ],
    outcome: 'ring',
    explanation:
      `Nafnið er byggt á því sem hefur fleiri kolefni. Hringurinn hefur ${R_RING} og keðjan ` +
      `${R_SIDE}, svo að hringurinn ræður nafninu og keðjan verður hliðarhópur. Hringur heitir ` +
      `eins og keðja með jafnmörg kolefni, með hring- fyrir framan: ${R_CHAIN} verður ` +
      `hring${R_CHAIN}. Einn hliðarhópur á hring þarf enga tölu.`,
    shown: (
      <figure className="text-center">
        <LineView
          compact
          mol={RINGS_PRACTICE.predict}
          parent={R.parent.atoms}
          label={describeMarked(RINGS_PRACTICE.predict, R.parent)}
        />
        <figcaption className="mt-1 text-lg font-semibold text-warm-900">
          {RINGS_RIGHT_NAME}
        </figcaption>
      </figure>
    ),
  },
  bonds: {
    setup: (
      <>
        <p className="mb-3 text-sm text-warm-700">
          {DRAWING_RULE} Tvöfalt strik er tvítengi. Lengsta keðjan hefur {B.parent.atoms.length}{' '}
          kolefni: tvítengið er við annan enda hennar og hliðarhópurinn, {B_SIDE}, er nær hinum.
        </p>
        <LineView
          mol={BONDS_PRACTICE.predict}
          parent={B.parent.atoms}
          label={describeMarked(BONDS_PRACTICE.predict, B.parent)}
        />
      </>
    ),
    question: 'Hvað heitir sameindin?',
    options: [
      { id: 'group', label: BONDS_OTHER_END_NAME },
      { id: 'bond', label: BONDS_RIGHT_NAME },
      { id: 'both', label: 'Bæði nöfnin eru rétt' },
    ],
    outcome: 'bond',
    explanation: (
      <>
        Tvítengið ræður númeringunni: keðjan er númeruð frá þeim enda sem gefur tvítenginu lægri
        tölu, líka þegar hliðarhópurinn fær þá hærri tölu. Talan framan við endinguna er lægri tala
        kolefnanna tveggja sem tvítengið tengir. Sameindin heitir því{' '}
        <Name>{BONDS_RIGHT_NAME}</Name>.
      </>
    ),
    shown: (
      <figure className="text-center">
        <LineView
          compact
          mol={BONDS_PRACTICE.predict}
          parent={B.parent.atoms}
          numbers={numbersOf(B.order)}
          label={describeNumbered(BONDS_PRACTICE.predict, B.parent, B.order)}
        />
        <figcaption className="mt-1 text-lg font-semibold text-warm-900">
          {BONDS_RIGHT_NAME}
        </figcaption>
      </figure>
    ),
  },
  benzene: {
    setup: (
      <>
        <p className="mb-3 text-sm text-warm-700">
          {DRAWING_RULE} Hér mynda {Z_RING} kolefni hring og inni í honum er teiknaður hringur. Við
          eitt kolefni hans er tengdur hliðarhópur með {Z_SIDE} kolefni.
        </p>
        <LineView
          mol={BENZENE_PRACTICE.predict}
          label={`Beinagrindarmynd: hringur með ${Z_RING} kolefnum og hring teiknuðum inni í honum. Við eitt kolefni hans er tengdur hliðarhópur með ${Z_SIDE} kolefni.`}
        />
      </>
    ),
    question: 'Hvað heitir sameindin?',
    options: [
      { id: 'plain', label: BENZENE_PLAIN_RING_NAME },
      { id: 'benzene', label: BENZENE_RIGHT_NAME },
      { id: 'side', label: BENZENE_SIDE_NAME },
    ],
    outcome: 'benzene',
    explanation: (
      <>
        Hringurinn sem er teiknaður inni í sexhringnum táknar tvítengi og eintengi til skiptis sem
        flakka stöðugt um hringinn. Slíkur hringur er bensenhringur og heitir bensen, en{' '}
        {Z_PLAIN_RING} hefur aðeins eintengi. Hringurinn hefur fleiri kolefni en hliðarhópurinn, svo
        að nafnið er byggt á honum: <Name>{BENZENE_RIGHT_NAME}</Name>. Bensenhringur heitir {PHENYL}{' '}
        þegar hann er sjálfur hliðarhópur á lengri keðju.
      </>
    ),
    shown: (
      <figure className="text-center">
        <LineView
          compact
          mol={BENZENE_PRACTICE.predict}
          parent={Z.parent.atoms}
          label={describeMarked(BENZENE_PRACTICE.predict, Z.parent)}
        />
        <figcaption className="mt-1 text-lg font-semibold text-warm-900">
          {BENZENE_RIGHT_NAME}
        </figcaption>
      </figure>
    ),
  },
  alcohols: {
    setup: (
      <>
        <p className="mb-3 text-sm text-warm-700">
          {DRAWING_RULE_OXYGEN} Sameind með OH-hópi er alkóhól. Hér er OH-hópurinn nær öðrum enda
          keðjunnar og hliðarhópurinn, {A_SIDE}, nær hinum.
        </p>
        <LineView
          mol={ALCOHOLS_PRACTICE.predict}
          parent={A.parent.atoms}
          label={describeMarked(ALCOHOLS_PRACTICE.predict, A.parent)}
        />
      </>
    ),
    question: 'Hvað heitir sameindin?',
    options: [
      { id: 'group', label: ALCOHOLS_OTHER_END_NAME },
      { id: 'main', label: ALCOHOLS_RIGHT_NAME },
      { id: 'both', label: 'Bæði nöfnin eru rétt' },
    ],
    outcome: 'main',
    explanation: (
      <>
        OH-hópurinn er virknihópur (í heftinu: virki hópurinn). Virknihópurinn sem nafnið endar á er
        hér kallaður aðalhópur, og hann ræður númeringunni: keðjan er númeruð frá þeim enda sem
        gefur honum lægri tölu, líka þegar hliðarhópurinn fær þá hærri tölu. Nafn alkóhóls endar á -
        {A_ENDING} og talan framan við -{A_ENDING} segir á hvaða kolefni OH-hópurinn er. Sameindin
        heitir því <Name>{ALCOHOLS_RIGHT_NAME}</Name>. Tvítengt súrefni, C=O, er annar virknihópur:
        á enda keðju gefur það endinguna -{FAMILY_SUFFIX.aldehyde} (aldehýð) og inni í keðju eða
        hring endinguna -{FAMILY_SUFFIX.ketone} (ketón).
      </>
    ),
    shown: (
      <figure className="text-center">
        <LineView
          compact
          mol={ALCOHOLS_PRACTICE.predict}
          parent={A.parent.atoms}
          numbers={numbersOf(A.order)}
          label={describeNumbered(ALCOHOLS_PRACTICE.predict, A.parent, A.order)}
        />
        <figcaption className="mt-1 text-lg font-semibold text-warm-900">
          {ALCOHOLS_RIGHT_NAME}
        </figcaption>
      </figure>
    ),
  },
  acids: {
    setup: (
      <>
        <p className="mb-3 text-sm text-warm-700">
          {DRAWING_RULE_OXYGEN} Hér tengir súrefni tvo hluta: keðju með {withCarbons(E_NEAR)}, sem
          C=O er í, og hóp með {withCarbons(E_FAR)}. Slík sameind er ester.
        </p>
        <LineView
          mol={ACIDS_PRACTICE.predict}
          label={`Beinagrindarmynd: keðja með ${withCarbons(E_NEAR)}. Við endakolefni hennar er tvítengt súrefni, og annað súrefni tengir það kolefni við hóp með ${withCarbons(E_FAR)}.`}
        />
      </>
    ),
    question: 'Hvað heitir sameindin?',
    options: [
      { id: 'swapped', label: ACIDS_SWAPPED_NAME },
      { id: 'ester', label: ACIDS_RIGHT_NAME },
      { id: 'count', label: ACIDS_COUNT_NAME },
    ],
    outcome: 'ester',
    explanation: (
      <>
        Karboxýlsýra endar á COOH: kolefni með tvítengt súrefni og OH-hóp. Kolefnið í COOH telst með
        í keðjunni og er númer 1, og nafnið endar á -{FAMILY_SUFFIX.acid}: {E_ACID}. Í ester er
        kolefni komið í stað vetnisins í OH-hópnum. Nafn esters er í tveimur hlutum. Seinni hlutinn
        er keðjan sem C=O er í: nafn sýrunnar, {E_ACID}, verður {E_ACID_PART}. Fremst stendur
        hópurinn hinum megin við súrefnið, {E_FAR_NAME}, án tölu. Sameindin heitir því{' '}
        <Name>{ACIDS_RIGHT_NAME}</Name>. <Name>{capitalised(ACIDS_SWAPPED_NAME)}</Name> er önnur
        sameind, þar sem C=O er í hlutanum með {withCarbons(E_FAR)}.
      </>
    ),
    shown: (
      <figure className="text-center">
        <LineView
          compact
          mol={ACIDS_PRACTICE.predict}
          parent={E.parent.atoms}
          numbers={numbersOf(E.order)}
          label={describeNumbered(ACIDS_PRACTICE.predict, E.parent, E.order)}
        />
        <figcaption className="mt-1 text-lg font-semibold text-warm-900">
          {ACIDS_RIGHT_NAME}
        </figcaption>
      </figure>
    ),
  },
};

// ---------------------------------------------------------------------------------------
// One molecule: its three steps
// ---------------------------------------------------------------------------------------

type Step = 'parent' | 'number' | 'name';

const CHIP =
  'min-h-[44px] rounded-lg border-2 px-1 py-2 text-sm font-semibold transition-colors sm:text-base';

const SLOT_WORD: Record<SlotKind, string> = {
  locants: 'Tölur',
  group: 'Hliðarhópur',
  stem: 'Keðja',
  ending: 'Ending',
  suffix: 'Aðalhópur',
  alkyl: 'Hópur við súrefnið',
};

interface ItemProps {
  mol: Molecule;
  isLast: boolean;
  wide: boolean;
  onNext: (counted: boolean) => void;
}

function NameItem({ mol, isLast, wide, onNext }: ItemProps) {
  const named = useMemo(() => nameMolecule(mol), [mol]);
  const hasRing = mol.rings.length > 0;
  // The double and triple bonds the drawing shows, as the texts of the steps speak of them.
  const bonds = useMemo(() => bondCount(mol), [mol]);
  const bondWord = bondWords(bonds);
  const bondsIn = bondWord ? ` sem ${bondWord.nom} ${bondWord.plural ? 'eru' : 'er'} í` : '';
  // The group the name ends on, where an oxygen makes one: it decides the chain and the numbers.
  const oxygen = useMemo(() => readOxygen(mol), [mol]);
  const main = oxygen.principal;
  // One side group alone on a ring is named without a number: there is nothing to number.
  const numbered = named.parts.some((part) => part.kind === 'locants');
  const steps: { id: Step; label: string }[] = [
    { id: 'parent', label: hasRing ? 'Hringur eða keðja' : 'Keðja' },
    ...(numbered ? [{ id: 'number' as const, label: 'Númer' }] : []),
    { id: 'name', label: 'Nafn' },
  ];

  const [step, setStep] = useState<Step>('parent');
  /** What the last check of step 1 or 2 found wrong, until `Reyna aftur`. */
  const [message, setMessage] = useState<string | null>(null);
  const [marked, setMarked] = useState<ReadonlySet<number>>(new Set());
  const [parent, setParent] = useState<Parent | null>(null);
  const [parentTries, setParentTries] = useState(0);
  const [first, setFirst] = useState<number | null>(null);
  const [second, setSecond] = useState<number | null>(null);
  const [numberTries, setNumberTries] = useState(0);
  /** The numbering, once it is right. */
  const [order, setOrder] = useState<number[] | null>(null);
  const [picks, setPicks] = useState<(string | null)[]>([]);
  /** A slot the student opened again; otherwise the first empty one is open. */
  const [opened, setOpened] = useState<number | null>(null);
  const [nameTries, setNameTries] = useState(0);
  const [answered, setAnswered] = useState(false);

  /** The numbering as picked in step 2, while it is being picked. */
  const trial = parent && first !== null ? orderFrom(parent, first, second ?? undefined) : null;
  const parts = useMemo(
    () => (parent && order ? partsWith(mol, parent, order) : null),
    [mol, parent, order]
  );
  const tray = useMemo(
    () => (parent && parts ? trayFor(mol, parent, parts) : null),
    [mol, parent, parts]
  );
  const slots = tray?.slots ?? [];
  const active = answered ? -1 : (opened ?? firstEmpty(picks));
  const nameRight = slots.length > 0 && slots.every((slot, index) => picks[index] === slot.right);
  const canRetryName = answered && !nameRight && nameTries === 1;
  const namePrinted = answered && !nameRight && nameTries >= 2;
  const counted = nameRight && parentTries <= 2 && numberTries <= (parent?.kind === 'ring' ? 2 : 1);

  const promptRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const chipsId = useId();

  // A verdict: the least scroll that shows it with its action row, and focus on it.
  useRevealAfterCommit(answered || message !== null, () => ({
    bottom: actionsRef.current,
    tops: [promptRef.current, drawingRef.current, feedbackRef.current],
    focus: feedbackRef.current,
  }));

  // A step passed: the next one's prompt says so, and focus moves to it.
  const [moves, setMoves] = useState(0);
  const shownMoves = useRef(moves);
  useLayoutEffect(() => {
    if (shownMoves.current === moves) return;
    shownMoves.current = moves;
    revealSpan(actionsRef.current, [promptRef.current]);
    focusTarget(promptRef.current);
  }, [moves]);

  // "Reyna aftur": focus goes back to the control, not to <body>.
  const [retries, setRetries] = useState(0);
  const shownRetries = useRef(retries);
  useLayoutEffect(() => {
    if (shownRetries.current === retries) return;
    shownRetries.current = retries;
    const control = trayRef.current ?? drawingRef.current;
    revealSpan(actionsRef.current, [control]);
    focusTarget(control);
  }, [retries]);

  // A chip picked: its chips give way to the next slot's, so focus moves to that slot's
  // chips, whose label says which part of the name they are. Once the name is whole there
  // are no chips, and focus moves to the name itself instead of falling away.
  const [chosen, setChosen] = useState(0);
  const shownChosen = useRef(chosen);
  useLayoutEffect(() => {
    if (shownChosen.current === chosen) return;
    shownChosen.current = chosen;
    focusTarget(chipsRef.current ?? trayRef.current);
  }, [chosen]);

  const armKey = `${step}:${parentTries}:${numberTries}:${nameTries}:${answered}:${message !== null}`;
  const armed = useArmedAfter(400, armKey);
  // Athuga comes back where "Reyna aftur" was: a double tap must not check the same
  // marks again.
  const afterRetry = useArmedSince(400);

  const toggleMark = (id: number) =>
    setMarked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const openName = (on: Parent, numbering: number[]) => {
    setOrder(numbering);
    setPicks(emptyPicks(trayFor(mol, on, partsWith(mol, on, numbering)).slots));
    setStep('name');
  };

  const checkParent = () => {
    if (marked.size === 0) return;
    const trace = traceParent(mol, named.parents, marked);
    const tries = parentTries + 1;
    setParentTries(tries);
    if (trace.kind === 'right') {
      setParent(trace.parent);
      if (numbered) setStep('number');
      else openName(trace.parent, numberingsOf(mol, trace.parent)[0]);
      setMoves((n) => n + 1);
      return;
    }
    setMessage(parentHint(trace, named.parents[0], tries, bonds, main));
  };

  const tapNumber = (id: number) => {
    if (!parent) return;
    if (parent.kind === 'chain' || first === null) {
      setFirst(id);
      setSecond(null);
    } else if (id === first) {
      // Carbon 1 pressed again: start over.
      setFirst(null);
      setSecond(null);
    } else {
      setSecond(id);
    }
  };

  const checkNumber = () => {
    if (!parent || !trial) return;
    setNumberTries((n) => n + 1);
    if (isRightOrder(mol, parent, trial)) {
      openName(parent, trial);
      setMoves((n) => n + 1);
      return;
    }
    setMessage(orderHint(mol, parent, trial));
  };

  const retryStep = () => {
    afterRetry.mark();
    setMessage(null);
    // The wrong numbering is cleared, so the student picks before checking again.
    if (step === 'number') {
      setFirst(null);
      setSecond(null);
    }
    setRetries((n) => n + 1);
  };

  const pick = (chip: string) => {
    if (active < 0) return;
    const next = picks.map((old, index) => (index === active ? chip : old));
    setPicks(next);
    setOpened(null);
    setChosen((n) => n + 1);
  };

  const checkName = () => {
    setOpened(null);
    setAnswered(true);
    setNameTries((n) => n + 1);
  };
  const retryName = () => {
    setAnswered(false);
    setRetries((n) => n + 1);
  };

  // ------------------------------------------------------------------------------------
  // The parts of the screen
  // ------------------------------------------------------------------------------------

  const ring = parent?.kind === 'ring';
  const size = parent?.atoms.length ?? 0;
  const stepNumber = steps.findIndex((s) => s.id === step) + 1;
  const found = ring
    ? `Rétt: nafnið er byggt á hringnum, sem hefur ${size} kolefni.`
    : main
      ? `Rétt: lengsta keðjan sem aðalhópurinn er á hefur ${size} kolefni.`
      : hasRing
        ? `Rétt: lengsta keðjan hefur ${size} kolefni, fleiri en hringurinn.`
        : `Rétt: lengsta keðjan${bondsIn} hefur ${size} kolefni.`;
  const passed =
    step === 'parent'
      ? null
      : step === 'number' || !numbered
        ? found
        : ring
          ? 'Rétt: svona er hringurinn númeraður.'
          : 'Rétt: svona er keðjan númeruð.';
  const question =
    step === 'parent'
      ? main
        ? hasRing
          ? 'Merktu kolefnin sem nafnið er byggt á: hringinn eða keðjuna sem aðalhópurinn er á.'
          : 'Merktu öll kolefnin í lengstu keðjunni sem aðalhópurinn er á.'
        : hasRing
          ? 'Merktu kolefnin sem nafnið er byggt á: hringinn eða lengstu keðjuna.'
          : `Merktu öll kolefnin í lengstu keðjunni${bondsIn}.`
      : step === 'number'
        ? ring
          ? 'Hvernig er hringurinn númeraður?'
          : 'Frá hvorum enda er keðjan númeruð?'
        : 'Hvað heitir sameindin?';
  const help =
    step === 'parent'
      ? 'Ýttu á kolefni til að merkja það. Ýttu aftur til að taka merkið af.'
      : step === 'number'
        ? ring
          ? 'Ýttu á kolefnið sem fær töluna 1 og svo á kolefnið við hliðina sem fær töluna 2.'
          : 'Ýttu á endann sem á að fá töluna 1.'
        : 'Veldu hvern hluta nafnsins, frá vinstri til hægri.';

  const prompt = (
    <div
      ref={promptRef}
      data-item-start
      className="rounded-xl bg-white p-4 shadow-lg outline-none phone:p-3"
    >
      <ol aria-hidden="true" className="mb-2 flex flex-wrap gap-2 text-xs font-semibold">
        {steps.map((s, i) => (
          <li
            key={s.id}
            className={`rounded-full px-2 py-0.5 ${
              s.id === step
                ? 'bg-teal-700 text-white'
                : i + 1 < stepNumber
                  ? 'bg-teal-50 text-teal-800'
                  : 'bg-warm-100 text-warm-600'
            }`}
          >
            {i + 1}. {s.label}
          </li>
        ))}
      </ol>
      <p className="sr-only">
        Skref {stepNumber} af {steps.length}.
      </p>
      {passed && <p className="mb-1 text-sm font-semibold text-green-700">{passed}</p>}
      <p className="text-lg font-medium text-warm-800">{question}</p>
      <p className="mt-1 text-sm text-warm-600">{help}</p>
    </div>
  );

  const locked = message !== null;
  // With an oxygen group the chain is the one the group is on, which need not be the longest.
  const chainWord = main ? 'Keðjan' : 'Lengsta keðjan';
  const status =
    step === 'parent'
      ? marked.size === 0
        ? 'Ekkert kolefni merkt.'
        : `${marked.size} kolefni merkt.`
      : step === 'number' && parent
        ? trial
          ? numberingStatus(mol, parent, trial)
          : first !== null
            ? 'Ýttu nú á kolefnið við hliðina sem fær töluna 2.'
            : ''
        : '';

  const drawing = (
    <div className="rounded-xl bg-white p-4 shadow-lg phone:p-3">
      {step === 'parent' && (
        <LineView
          rootRef={drawingRef}
          mol={mol}
          label={
            locked
              ? 'Beinagrindarmynd sameindarinnar með merkingum þínum.'
              : 'Beinagrindarmynd sameindarinnar. Hvert kolefni er hnappur.'
          }
          marked={marked}
          onTap={locked ? undefined : toggleMark}
        />
      )}
      {step === 'number' && parent && (
        <LineView
          rootRef={drawingRef}
          mol={mol}
          label={
            locked
              ? ring
                ? 'Hringurinn, númeraður eins og þú valdir.'
                : `${chainWord}, númeruð frá endanum sem þú valdir.`
              : ring
                ? 'Hringurinn er merktur. Kolefni hans eru hnappar.'
                : `${chainWord} er merkt. Endar hennar eru hnappar.`
          }
          parent={parent.atoms}
          numbers={trial ? numbersOf(trial) : first !== null ? new Map([[first, 1]]) : undefined}
          choose={ring && first !== null ? [first, ...secondsOf(parent, first)] : startsOf(parent)}
          chosen={[first, second].filter((id): id is number => id !== null)}
          onTap={locked ? undefined : tapNumber}
        />
      )}
      {step === 'name' && parent && order && (
        <LineView
          rootRef={drawingRef}
          mol={mol}
          label={numbered ? describeNumbered(mol, parent, order) : describeMarked(mol, parent)}
          parent={parent.atoms}
          numbers={numbered ? numbersOf(order) : undefined}
          compact={!wide}
        />
      )}
      {step !== 'name' && (
        <p role="status" className="mt-2 min-h-5 text-center text-sm text-warm-700">
          {status}
        </p>
      )}
    </div>
  );

  // A bond's number has its own word, so that it is not read as a side group's. How many
  // bonds there are is in the drawing, so the word may say it.
  const slotWord = (slot: Slot) =>
    slot.bond
      ? bonds.double > 1 || bonds.triple > 1
        ? 'Tölur tengja'
        : 'Tala tengis'
      : slot.suffix
        ? oxygen.carriers.length > 1
          ? 'Tölur aðalhópa'
          : 'Tala aðalhóps'
        : slot.kind === 'stem' && hasRing
          ? 'Keðja eða hringur'
          : SLOT_WORD[slot.kind];
  const hyphens = hyphensBefore(slots, picks);

  // The name as picked so far, one slot for each part, and the chips of the slot that is
  // open. Once the name is checked the chips go, so the verdict and the action row stand
  // where they were: at 1366 by 768 and at 360 by 640 both are then on screen.
  const trayBox = step === 'name' && tray && (
    <div
      ref={trayRef}
      role="group"
      tabIndex={-1}
      aria-label="Hlutar nafnsins"
      className="rounded-xl bg-white p-4 shadow-lg outline-none phone:p-3"
    >
      <div className="flex flex-wrap items-center justify-center gap-y-1 text-lg font-semibold phone:text-base">
        {slots.map((slot, index) => {
          const value = picks[index];
          const text = value === null ? '…' : chipLabel(value);
          const open = index === active;
          const look = open
            ? 'border-dashed border-teal-700 bg-teal-50 text-warm-900'
            : value === null
              ? 'border-warm-300 text-warm-400'
              : 'border-teal-700 text-warm-900';
          const shape = `inline-flex min-h-11 min-w-10 items-center justify-center rounded border-2 px-1 phone:min-w-8 ${
            value === NO_NUMBER ? 'text-xs font-medium' : ''
          } ${look}`;
          return (
            <Fragment key={index}>
              {hyphens[index] && (
                <span aria-hidden="true" className="mx-0.5 text-warm-500 phone:mx-px">
                  -
                </span>
              )}
              {answered ? (
                <span aria-hidden="true" className={shape}>
                  {text}
                </span>
              ) : (
                <button
                  type="button"
                  data-slot={index}
                  aria-current={open ? 'true' : undefined}
                  aria-label={`Hluti ${index + 1} af ${slots.length}, ${slotWord(
                    slot
                  ).toLowerCase()}: ${value === null ? 'auður' : chipLabel(value)}`}
                  onClick={() => setOpened(index)}
                  className={`${shape} transition-colors`}
                >
                  {text}
                </button>
              )}
            </Fragment>
          );
        })}
      </div>
      <p role="status" className="sr-only">
        Nafnið núna: {pickedName(slots, picks, 'eyða')}
      </p>
      {!answered &&
        (active >= 0 ? (
          <div className="mt-3 phone:mt-2">
            <div id={chipsId} className="mb-1 text-xs text-warm-600">
              Hluti {active + 1} af {slots.length}: {slotWord(slots[active])}
            </div>
            <div
              ref={chipsRef}
              role="group"
              aria-labelledby={chipsId}
              className="grid grid-cols-3 gap-2"
            >
              {tray.chips[active].map((chip) => {
                const on = picks[active] === chip;
                return (
                  <button
                    key={chip}
                    type="button"
                    data-chip={chipLabel(chip)}
                    aria-pressed={on}
                    onClick={() => pick(chip)}
                    className={`${CHIP} ${
                      on
                        ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                        : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400'
                    }`}
                  >
                    {chipLabel(chip)}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="mt-2 text-center text-sm text-warm-600">
            Ýttu á hluta nafnsins til að breyta honum.
          </p>
        ))}
    </div>
  );

  let verdict: ReactNode = null;
  if (message !== null) {
    verdict = (
      <FeedbackPanel
        feedback={{ isCorrect: false, explanation: message }}
        config={{ showExplanation: true }}
      />
    );
  } else if (answered && parent && parts) {
    verdict = (
      <FeedbackPanel
        feedback={{
          isCorrect: nameRight,
          explanation: nameRight ? (
            <>
              <Name>{capitalised(named.name)}</Name>. {explainName(mol, parent, parts)}
            </>
          ) : namePrinted ? (
            <>
              Rétt nafn er <Name>{named.name}</Name>. {explainName(mol, parent, parts)}
            </>
          ) : (
            <>
              Nafnið <Name>{pickedName(slots, picks)}</Name> á ekki við þessa sameind.{' '}
              {nameHint(parent, slots, picks)}
            </>
          ),
        }}
        config={{ showExplanation: true }}
      />
    );
  }
  const feedback = verdict && (
    <div ref={feedbackRef} role="group" tabIndex={-1} aria-label="Niðurstaða">
      {verdict}
    </div>
  );

  const actions = (
    <div ref={actionsRef}>
      {step === 'name' ? (
        <PracticeActions
          run={{ answered, canRetry: canRetryName, isLast, armKey }}
          onCheck={checkName}
          onRetry={retryName}
          onNext={() => onNext(counted)}
          canCheck={slots.length > 0 && isComplete(picks)}
        />
      ) : (
        // The chain or ring and its numbering must be right before the name opens, so
        // these two steps have no Næsta: a wrong answer is tried again.
        <div className="flex gap-3 phone:gap-2">
          {message !== null ? (
            <ActionButton key="retry" kind="help" onClick={armed(retryStep)}>
              Reyna aftur
            </ActionButton>
          ) : (
            <ActionButton
              key="check"
              onClick={afterRetry.guard(step === 'parent' ? checkParent : checkNumber)}
              disabled={step === 'parent' ? marked.size === 0 : trial === null}
            >
              Athuga
            </ActionButton>
          )}
        </div>
      )}
    </div>
  );

  // On a laptop the question and the drawing sit on the left and the answer on the right,
  // in the order they are read on a phone. A hint here runs to several lines, and with the
  // question above it the verdict pushed the action row off a 1366 by 768 screen.
  if (wide) {
    return (
      <div className="grid grid-cols-2 items-start gap-4">
        <div className="space-y-3">
          {prompt}
          {drawing}
        </div>
        <div className="space-y-3">
          {trayBox}
          {feedback}
          {actions}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-3 phone:space-y-2">
      {prompt}
      {drawing}
      {trayBox}
      {feedback}
      {actions}
    </div>
  );
}

// ---------------------------------------------------------------------------------------
// The section
// ---------------------------------------------------------------------------------------

interface Props {
  practice: Practice;
  /** Called once per run, as the result opens. */
  onComplete: (correct: number, total: number) => void;
  onBack: () => void;
}

export function NamePracticeScreen({ practice, onComplete, onBack }: Props) {
  const wide = useIsWide();
  // Where the student is: the prediction, then the molecules.
  const [place, setPlace] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const items = practice.molecules;
  const total = items.length;

  const cardRef = useItemTop<HTMLDivElement>(place, { anyWidth: true, gap: 0 });
  useScreenTop(done ? 'done' : 'play', { anyWidth: true });

  const index = place - PREDICTIONS;

  const next = (counted: boolean) => {
    const sum = correct + (counted ? 1 : 0);
    setCorrect(sum);
    if (index + 1 >= total) {
      // The result is recorded as its screen opens.
      onComplete(sum, total);
      setDone(true);
      return;
    }
    setPlace(place + 1);
  };

  const again = () => {
    // The prediction is a once-only opening: a second run starts at the first molecule.
    setPlace(PREDICTIONS);
    setCorrect(0);
    setDone(false);
  };

  if (done) {
    return (
      <div className="mx-auto max-w-2xl">
        <ResultScreen
          title={practice.title}
          correct={correct}
          total={total}
          onMenu={onBack}
          onAgain={again}
        />
      </div>
    );
  }

  const opening = OPENINGS[practice.id];

  return (
    <div className={`mx-auto ${wide ? 'max-w-4xl' : 'max-w-2xl'}`}>
      <SectionBar
        title={practice.title}
        onBack={onBack}
        position={{ current: place + 1, total: PREDICTIONS + total }}
      />
      <div ref={cardRef}>
        {place === 0 ? (
          <PredictionStep
            key="opening"
            setup={opening.setup}
            question={opening.question}
            options={opening.options}
            outcome={opening.outcome}
            explanation={opening.explanation}
            onDone={() => setPlace(PREDICTIONS)}
          >
            {opening.shown}
          </PredictionStep>
        ) : (
          <NameItem
            key={`${place}`}
            mol={items[index]}
            isLast={index + 1 >= total}
            wide={wide}
            onNext={next}
          />
        )}
      </div>
    </div>
  );
}
