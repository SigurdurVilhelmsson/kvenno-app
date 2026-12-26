/**
 * Vetnistilraunin: what the bench asks, in the order the class works through the worksheet of
 * "Verkleg æfing 5: Framleiðsla vetnis" (EFNA2MH03).
 *
 * Nothing is measured in this lab, so nothing is typed: the student reads the row of metals,
 * balances the two equations the worksheet asks for and answers its questions on what is seen.
 * The chemistry is worked out in `utils/vetnisbekkur.ts`: which metals release hydrogen, both
 * sets of coefficients, the ions of the salt. A first verdict says what is wrong with the
 * student's own answer and never gives the answer.
 *
 * The bench uses the governed words and names the worksheet's once: virkniröð málma (spennuröð
 * málma) and magnesíum (magníum). The worksheet's word for an ionic compound is a letter short
 * of the glossary's and is a form the glossary guard refuses, so it is not printed here.
 */
import { type BalanceResult, buildUnbalancedDiagnostic } from '../utils/balanceChecker';
import { NOT_REDUCED, TASK } from '../utils/balanceWords';
import {
  ACID_MOLARITY,
  type BalancedEquation,
  BURNING,
  HYDROGEN,
  IN_TUBE_A,
  LAB_GAS,
  LAB_METAL,
  type Metal,
  MOST_OF_AIR,
  SALT,
  SERIES,
  balance,
  ionText,
  releasesHydrogen,
  saltIons,
  timesLighterThanAir,
  written,
} from '../utils/vetnisbekkur';

export const VETNISBEKKUR_TITLE = 'Vetnistilraunin';

// --------------------------------------------------------------------- types

export type ItemId =
  'rodin' | 'jafna' | 'hvarfefni' | 'jonir' | 'malmur' | 'upp' | 'bruni' | 'munur';
export type LabId = 'glasA' | 'safna' | 'eldspyta';
/** The lines of the Mæliblað. */
export type LineId =
  'rodin' | 'jafna' | 'hvarfefni' | 'myndefni' | 'jonir' | 'malmur' | 'glasB' | 'bruni' | 'glasC';

export interface Lab {
  /** The button's words, one per act, in order. */
  actions: string[];
  /** What the group is doing, shown where the question will stand. */
  task: string;
  /** What the bench reports after so many acts; nothing before the first. */
  status: (string | null)[];
}

export interface Option {
  id: string;
  text: string;
  correct: boolean;
  /** What to look at after a first wrong try with this option. */
  look?: string;
}

interface ItemBase {
  id: ItemId;
  prompt: string;
  /** The acts that come before the question. */
  lab?: LabId;
  /** The lines of the Mæliblað the item is about. A line in `SEEN` is written by the lab. */
  lines: LineId[];
}

/** Every option that applies is marked. */
export interface SeveralItem extends ItemBase {
  kind: 'several';
  options: Option[];
  /** The worked answer, shown once the item is settled. */
  answer: string;
}

/** One option is picked. */
export interface ChoiceItem extends ItemBase {
  kind: 'choice';
  options: Option[];
  /** What to look at after a first wrong choice, where the option has no line of its own. */
  look?: string;
  answer: string;
}

/** The student sets the coefficients of an equation. */
export interface BalanceItem extends ItemBase {
  kind: 'balance';
  equation: BalancedEquation;
}

export type BenchItem = SeveralItem | ChoiceItem | BalanceItem;

// ------------------------------------------------------------- the chemistry

const TUBE_A = balance(IN_TUBE_A);
const FLAME = balance(BURNING);

/** The states the worksheet's own equation gives the four substances in tube A. */
const STATES: Record<string, string> = {
  [IN_TUBE_A.reactants[0]]: '(s)',
  [IN_TUBE_A.reactants[1]]: '(aq)',
  [IN_TUBE_A.products[0]]: '(aq)',
  [IN_TUBE_A.products[1]]: '(g)',
};

/** The equation of tube A with its states, as the worksheet writes it. */
const TUBE_A_TEXT = [TUBE_A.reactants, TUBE_A.products]
  .map((side) =>
    side
      .map((m) => `${m.coefficient === 1 ? '' : m.coefficient}${m.formula}${STATES[m.formula]}`)
      .join(' + ')
  )
  .join(' → ');
const FLAME_TEXT = written(FLAME);

const IONS = saltIons();
const CATION = ionText(IONS.cation.symbol, IONS.cation.charge);
const ANION = ionText(IONS.anion.symbol, IONS.anion.charge);

/** "A og B", "A, B og C". */
const list = (words: readonly string[]): string =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} og ${words.at(-1)}`;
const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// ------------------------------------------------------------ the four metals

/** The four metals the first item asks about, in the order they are listed. */
export const ASKED: { metal: Metal; name: string }[] = [
  { metal: 'Cu', name: 'kopar' },
  { metal: 'Zn', name: 'sink' },
  { metal: 'Ag', name: 'silfur' },
  { metal: 'Fe', name: 'járn' },
];
const RELEASING = ASKED.filter(({ metal }) => releasesHydrogen(metal));
const NOT_RELEASING = ASKED.filter(({ metal }) => !releasesHydrogen(metal));

export const ROW_CAPTION = 'Virkniröð málma (á verkseðlinum: spennuröð málma)';
export const ROW_RULE =
  'Málmar sem standa á undan vetni, [H], hvarfast við saltsýru og vetnisgas myndast. Þeir kallast vetnislosandi málmar.';

// ---------------------------------------------------------------------- labs

export const LABS: Record<LabId, Lab> = {
  glasA: {
    task: 'Settu tækin upp og komdu efnahvarfinu af stað.',
    actions: [
      'Fylla glas B af vatni og hvolfa því í bikarglasið',
      'Setja magnesíumstrimilinn í glas A',
      `Hella ${ACID_MOLARITY} M saltsýru yfir og setja tappann í`,
    ],
    status: [
      null,
      'Glas B stendur á hvolfi í bikarglasinu, fullt af vatni, og slangan liggur upp í það.',
      'Magnesíumstrimillinn liggur í glasi A.',
      'Það freyðir í glasi A. Loftbólur koma úr slöngunni og stíga upp í glas B.',
    ],
  },
  safna: {
    task: 'Fylgstu með glasi B meðan efnahvarfið gengur.',
    actions: ['Bíða þar til glas B er fullt af gasi'],
    status: [
      null,
      'Gasið safnast efst í glasi B og vatnið í því sígur, þar til glasið er fullt af gasi.',
    ],
  },
  eldspyta: {
    task: 'Prófaðu gasið í glasi B.',
    // The last act writes what was heard on the Mæliblað, so the picture of the flame stays on
    // the screen until the student has taken it in: the equation that follows needs the room.
    actions: [
      'Lyfta glasi B upp úr vatninu með opið niður',
      'Bera logandi eldspýtu að opinu',
      'Skrá hvellinn á mæliblaðið',
    ],
    status: [
      null,
      'Glasi B er haldið með opið niður.',
      'Hvellur heyrist: vetnið brennur.',
      'Hvellur heyrðist þegar vetnið brann.',
    ],
  },
};

// --------------------------------------------------------------------- items

const sides = (reactants: readonly string[], products: readonly string[]): string =>
  `Hvarfefni: ${list(reactants)}. Myndefni: ${list(products)}.`;

export const items: BenchItem[] = [
  {
    id: 'rodin',
    kind: 'several',
    prompt: 'Hverjir þessara málma eru vetnislosandi? Merktu við alla sem eiga við.',
    options: ASKED.map(({ metal, name }) => ({
      id: metal,
      text: `${capital(name)} (${metal})`,
      correct: releasesHydrogen(metal),
    })),
    answer: `${capital(list(RELEASING.map((m) => m.name)))} standa á undan vetni í röðinni og eru vetnislosandi. ${capital(list(NOT_RELEASING.map((m) => m.name)))} standa á eftir vetni og hvarfast ekki við saltsýru.`,
    lines: ['rodin'],
  },
  {
    id: 'jafna',
    kind: 'balance',
    prompt: `Í glasi A hvarfast magnesíum (á verkseðlinum: magníum) við saltsýru. Magnesíumklóríð og vetnisgas myndast. ${TASK}`,
    equation: TUBE_A,
    lines: ['jafna'],
  },
  {
    id: 'hvarfefni',
    kind: 'choice',
    lab: 'glasA',
    prompt: 'Hver eru hvarfefnin og hver eru myndefnin í glasi A?',
    options: [
      {
        id: 'vixlad',
        text: sides(IN_TUBE_A.products, IN_TUBE_A.reactants),
        correct: false,
      },
      {
        id: 'rett',
        text: sides(IN_TUBE_A.reactants, IN_TUBE_A.products),
        correct: true,
      },
      {
        id: 'blandad',
        text: sides(
          [IN_TUBE_A.reactants[0], IN_TUBE_A.products[0]],
          [IN_TUBE_A.reactants[1], IN_TUBE_A.products[1]]
        ),
        correct: false,
      },
    ],
    look: 'Hvarfefnin eyðast í efnahvarfinu. Hvoru megin við örina standa þau í jöfnunni?',
    answer:
      'Hvarfefnin standa vinstra megin við örina og eyðast: magnesíum og saltsýra. Myndefnin standa hægra megin og verða til: magnesíumklóríð og vetnisgas.',
    lines: ['hvarfefni', 'myndefni'],
  },
  {
    id: 'jonir',
    kind: 'choice',
    prompt: `Magnesíumklóríð, ${SALT}, er jónaefni. Hvaða jónir eru í því?`,
    options: [
      {
        id: 'einn',
        text: `${ionText(IONS.cation.symbol, IONS.cation.charge - 1)} og ${ANION}`,
        correct: false,
      },
      {
        id: 'tveir',
        text: `${CATION} og ${ionText(IONS.anion.symbol, IONS.anion.charge - 1)}`,
        correct: false,
      },
      { id: 'rett', text: `${CATION} og ${ANION}`, correct: true },
    ],
    look: `Jónaefni er óhlaðið í heild. Leggðu saman hleðslurnar í ${SALT}: ein magnesíumjón og tvær klóríðjónir.`,
    answer: `Magnesíum er í flokki 2 og lætur frá sér tvær rafeindir: ${CATION}. Klór er í flokki 17 og tekur við einni: ${ANION}. Tvær klóríðjónir vega upp á móti einni magnesíumjón, svo að formúlan er ${SALT}.`,
    lines: ['jonir'],
  },
  {
    id: 'malmur',
    kind: 'choice',
    prompt:
      'Magnesíumstrimillinn í glasi A minnkar smám saman. Hvar er magnesíumið eftir efnahvarfið?',
    options: [
      {
        id: 'gas',
        text: `Í gasinu í glasi B, sem ${LAB_METAL}-atóm.`,
        correct: false,
        look: `Gasið í glasi B er ${LAB_GAS} og í því eru bara vetnisatóm. Hvar stendur ${LAB_METAL} hægra megin við örina í jöfnunni?`,
      },
      {
        id: 'rett',
        text: `Í lausninni í glasi A, sem ${CATION} jónir.`,
        correct: true,
      },
      {
        id: 'horfid',
        text: 'Hvergi: það eyddist í efnahvarfinu.',
        correct: false,
        look: `Atóm hverfa ekki í efnahvarfi. Hvar stendur ${LAB_METAL} hægra megin við örina í jöfnunni?`,
      },
    ],
    answer: `Magnesíumatómin láta frá sér rafeindir til H⁺ jóna í saltsýrunni og verða að ${CATION} jónum, sem eru uppleystar í lausninni: ${SALT}(aq). Atómin eru jafnmörg og áður, þótt málmurinn sjáist ekki lengur.`,
    lines: ['malmur'],
  },
  {
    id: 'upp',
    kind: 'choice',
    lab: 'safna',
    prompt: 'Hvers vegna stígur vetnið upp í botninn á glasi B og ryður vatninu burt?',
    options: [
      {
        id: 'heitt',
        text: 'Vetnið er heitt, og heitt gas stígur upp.',
        correct: false,
        look: 'Loftbóla stígur líka upp í köldu vatni. Hvað er ólíkt með gasi og vökva?',
      },
      {
        id: 'rett',
        // Two lines on a phone: with a third the item no longer fits a 375 by 548 screen.
        // That vetni dissolves little in water is in the answer's explanation.
        text: 'Vetnisgas hefur miklu lægri eðlismassa en vatn.',
        correct: true,
      },
      {
        id: 'hvarfast',
        text: 'Vetnið hvarfast við vatnið og eyðir því.',
        correct: false,
        look: 'Vatnið er ekki horfið: það rann niður í bikarglasið, þar sem vatnsborðið hækkaði. Hvað er ólíkt með gasi og vökva?',
      },
    ],
    answer:
      'Gas hefur miklu lægri eðlismassa en vökvi, svo að loftbólurnar stíga upp í gegnum vatnið. Vetnið leysist lítið í vatni og safnast því efst í glasinu, þar sem það ýtir vatninu niður í bikarglasið.',
    // The worksheet has a line to answer on, and the Mæliblað none: nothing is read off a tool.
    lines: [],
  },
  {
    id: 'bruni',
    kind: 'balance',
    lab: 'eldspyta',
    prompt: `Vetnið brennur: það hvarfast við súrefni loftsins og vatn myndast. ${TASK}`,
    equation: FLAME,
    lines: ['bruni'],
  },
  {
    id: 'munur',
    kind: 'choice',
    prompt:
      'Eftir brunann var móða innan á glasi C. Hvaða efni er móðan, og hvers vegna sást hún ekki í glasi B?',
    options: [
      {
        id: 'rett',
        text: 'Vatn sem myndaðist við brunann. Glas B var blautt fyrir, svo að þar sást það ekki.',
        correct: true,
      },
      {
        id: 'bikar',
        text: 'Vatn úr bikarglasinu sem barst með vetninu.',
        correct: false,
        look: 'Glas C kom aldrei í bikarglasið, og það var enn þurrt eftir að vetnið steig upp í það. Hvenær kom móðan?',
      },
      {
        id: 'salt',
        text: 'Magnesíumklóríð sem barst með vetninu.',
        correct: false,
        look: 'Magnesíumklóríðið er uppleyst í glasi A og fer ekki með gasinu. Hvenær kom móðan?',
      },
    ],
    answer: `Við brunann myndast vatn: ${FLAME_TEXT}. Það er gufa í heitum loganum og þéttist á köldu glerinu sem móða. Glas C var þurrt fyrir, svo að þar sést vatnið sem varð til. Glas B var blautt að innan eftir vatnið í bikarglasinu.`,
    lines: ['glasC'],
  },
];

/** Where each item stands in the run. */
export const AT = Object.fromEntries(items.map((item, i) => [item.id, i])) as Record<
  ItemId,
  number
>;

// ------------------------------------------------------------- the prediction

export interface Prediction {
  /** The item it stands before. */
  before: number;
  setup: string;
  question: string;
  options: { id: string; label: string }[];
  outcome: string;
  /** What is seen once the prediction is in. */
  seen: string;
  explanation: string;
}

export const PREDICTION: Prediction = {
  before: AT.munur,
  setup:
    'Glas B er fyllt aftur af vetni og tekið upp með opið niður. Þurrt glas C er borið að því svo að opin mætast, og svo er glösunum snúið snöggt við, þannig að glas C verður fyrir ofan.',
  question: 'Hvar er vetnið eftir nokkrar sekúndur?',
  options: [
    { id: 'nedra', label: 'Í neðra glasinu, B' },
    { id: 'efra', label: 'Í efra glasinu, C' },
    { id: 'jafnt', label: 'Jafnt í báðum glösum' },
  ],
  outcome: 'efra',
  seen: 'Neðra glasið er tekið frá og logandi eldspýta borin að glasi C. Hvellur heyrist, og móða sest innan á glerið.',
  explanation: `Sameind vetnis, ${LAB_GAS}, er um ${Math.round(timesLighterThanAir())} sinnum léttari en sameind niturs, ${MOST_OF_AIR}, sem mest er af í lofti. Vetnisgas hefur því miklu lægri eðlismassa en loft og stígur upp í efra glasið.`,
};

/** The steps of the screen: the items and the one prediction. */
export const STEPS = items.length + 1;

// ------------------------------------------------------------------ pictures

/** How far the lab has come, which is what the picture shows. */
export type Stage =
  | 'row'
  | 'empty'
  | 'ready'
  | 'strip'
  | 'fizz'
  | 'less'
  | 'full'
  | 'lifted'
  | 'burnt'
  | 'pair'
  | 'fog';

/** What each picture shows, read out in its place. */
export const PICTURE: Record<Stage, string> = {
  row: `Virkniröð málma: ${SERIES.map((entry) => (entry === HYDROGEN ? 'vetni' : entry)).join(', ')}.`,
  empty: 'Tilraunaglas A með tappa og slöngu, bikarglas með vatni og tilraunaglas B.',
  ready:
    'Glas B stendur á hvolfi í bikarglasinu, fullt af vatni. Slangan úr glasi A liggur upp í það.',
  strip:
    'Magnesíumstrimill liggur í glasi A. Glas B stendur á hvolfi í bikarglasinu, fullt af vatni.',
  fizz: 'Það freyðir um magnesíumstrimilinn í saltsýrunni í glasi A. Loftbólur stíga upp í glas B og gas hefur safnast efst í því.',
  less: 'Magnesíumstrimillinn í glasi A hefur minnkað. Glas B er hálffullt af gasi.',
  full: 'Glas B er fullt af gasi og vatnsborðið í bikarglasinu hefur hækkað.',
  lifted: 'Glasi B er haldið með opið niður.',
  burnt: 'Logandi eldspýta við opið á glasi B. Vetnið brennur.',
  pair: 'Glas C stendur á hvolfi ofan á glasi B, og opin mætast.',
  fog: 'Logandi eldspýta við opið á glasi C. Móða er innan á glerinu.',
};

/**
 * What stands in the drawing, in words under it: a tube of thin lines holds nothing a student
 * can name by sight. It never says what the question beside it asks.
 */
export const CAPTION: Partial<Record<Stage, string>> = {
  empty: 'Glas A með tappa og slöngu, bikarglas með vatni og glas B.',
  ready: 'Glas A: tómt. Glas B: fullt af vatni.',
  strip: 'Glas A: magnesíum. Glas B: fullt af vatni.',
  fizz: 'Glas A: magnesíum í saltsýru. Glas B: gas efst, vatn neðst.',
  less: 'Glas A: magnesíum í saltsýru. Glas B: gas efst, vatn neðst.',
  full: 'Glas A: magnesíum í saltsýru. Glas B: gas.',
  lifted: 'Glas B er fullt af vetni. Droparnir á glerinu eru vatn.',
  burnt: 'Droparnir á glerinu eru vatn.',
  pair: 'Glas C er þurrt. Glas B er fullt af vetni og með vatnsdropa á glerinu.',
  fog: 'Móða er innan á glasi C.',
};

// ------------------------------------------------------------------ Mæliblað

export interface RecordLine {
  key: LineId;
  label: string;
  value: string;
}

export const RECORD: RecordLine[] = [
  {
    key: 'rodin',
    label: 'Vetnislosandi af málmunum fjórum',
    value: capital(list(RELEASING.map((m) => m.name))),
  },
  { key: 'jafna', label: 'Efnajafnan í glasi A', value: TUBE_A_TEXT },
  { key: 'hvarfefni', label: 'Hvarfefni', value: list(IN_TUBE_A.reactants) },
  { key: 'myndefni', label: 'Myndefni', value: list(IN_TUBE_A.products) },
  { key: 'jonir', label: 'Jónir í magnesíumklóríði', value: `${CATION} og ${ANION}` },
  { key: 'malmur', label: 'Magnesíumið eftir hvarfið', value: `${CATION}(aq)` },
  { key: 'glasB', label: 'Eldspýta við glas B', value: 'Hvellur' },
  { key: 'bruni', label: 'Efnajafna brunans', value: FLAME_TEXT },
  { key: 'glasC', label: 'Eldspýta við glas C', value: 'Hvellur og móða á glerinu' },
];

/** The lines the lab itself writes: what is seen, not what is answered. */
export const SEEN: { line: LineId; after: 'eldspyta' | 'spa' }[] = [
  { line: 'glasB', after: 'eldspyta' },
  { line: 'glasC', after: 'spa' },
];

// ------------------------------------------------------------------ verdicts

export const TOO_MANY = 'Þú merktir við málm sem stendur á eftir vetni í röðinni.';
export const TOO_FEW = 'Þig vantar málm sem stendur á undan vetni í röðinni.';

/** Whether every option that applies, and no other, is marked. */
export function severalRight(item: SeveralItem, picked: ReadonlySet<string>): boolean {
  return item.options.every((option) => option.correct === picked.has(option.id));
}

/**
 * What stands under the verdict of the first item. A first wrong try is told which way the
 * marks are off, never which metal: the row is on the screen to read.
 */
export function severalReason(
  item: SeveralItem,
  picked: ReadonlySet<string>,
  showAnswer: boolean
): string {
  if (showAnswer || severalRight(item, picked)) return item.answer;
  const tooMany = item.options.some((option) => !option.correct && picked.has(option.id));
  const tooFew = item.options.some((option) => option.correct && !picked.has(option.id));
  return [tooMany ? TOO_MANY : '', tooFew ? TOO_FEW : ''].filter(Boolean).join(' ');
}

/** What stands under the verdict of a choice: the worked answer, or where to look. */
export function choiceReason(item: ChoiceItem, picked: string | null, showAnswer: boolean): string {
  const option = item.options.find((o) => o.id === picked);
  if (!option) return '';
  return option.correct || showAnswer ? item.answer : (option.look ?? item.look ?? '');
}

export const BALANCED = 'Efnajafnan er stillt.';

/**
 * What stands under the verdict of an equation: which atoms do not add up in the student's own
 * coefficients. The screen prints the balanced equation after it once the second try is spent.
 */
export function balanceReason(result: BalanceResult): string {
  if (result.isBalanced) return result.isReduced ? BALANCED : NOT_REDUCED;
  return buildUnbalancedDiagnostic(result.elements);
}

// -------------------------------------------------------------------- result

export const RESULT_NOTE = 'Spáin telst ekki með.';
export const RESULT_LINE =
  'Magnesíum í saltsýru gaf vetnisgas, og þegar vetnið brann varð til vatn.';
