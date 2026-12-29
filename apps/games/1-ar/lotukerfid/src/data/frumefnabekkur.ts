import { ELEMENTS, getClassification, nameInSentence, type Element } from './elements';

/**
 * Frumefnatilraunin: the class lab _Frumefnin og lotukerfið_ of EFNA2AT02, as a
 * screen a student can work through before the lesson.
 *
 * The worksheet has three parts. In B the class is handed nine numbered glasses
 * and names what is in each, then fills a table (heiti, tákn, sætistala,
 * flokkur, lota, málmur or málmleysingi) and writes the nine into an empty
 * periodic table. In C five of them are sorted by lustre into boxes A to D and
 * by heft into boxes 1 to 4, which places them in a small table of four by four
 * to set beside the real one. Part A is six questions answered in the student's
 * own words, which nothing here can mark, so it is left to the paper.
 *
 * Every word a student reads is in this file. Where an element stands (its
 * sætistala, lota and flokkur) and whether it is a metal come from the game's
 * own `ELEMENTS`, never from a second list. What is seen in each glass is
 * invented from how the elements look as a school keeps them, and waits on the
 * teacher (`docs/REVIEW-QUEUE.md` C62).
 */

export const FRUMEFNABEKKUR_TITLE = 'Frumefnatilraunin';

export const CARD = {
  subtitle: 'Verkleg æfing: Frumefnin og lotukerfið',
  description:
    'Æfðu þig fyrir tilraunina: þekktu frumefnin í glösunum níu, finndu þau í lotukerfinu og raðaðu fimm þeirra eftir gljáa og eðlismassa.',
};

function element(symbol: string): Element {
  const found = ELEMENTS.find((e) => e.symbol === symbol);
  if (!found) throw new Error(`Frumefnatilraunin: no element with the symbol ${symbol}`);
  return found;
}

/** Icelandic list: `a`, `a og b`, `a, b og c`. */
export function listed(words: readonly string[]): string {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} og ${words[words.length - 1]}`;
}

/** The names as a sentence opens with them: the first capitalised, the rest as common nouns. */
function sentenceList(elements: readonly Element[]): string {
  return listed(elements.map((e, i) => (i === 0 ? e.name : nameInSentence(e))));
}

// ---------------------------------------------------------------- the glasses

/** How the drawing fills a glass. */
export type SampleShape =
  'bitar' | 'duft' | 'thynna' | 'molar' | 'naglar' | 'kristallar' | 'strimill' | 'korn';

export interface Sample {
  /** The number on the glass. */
  glass: number;
  element: Element;
  /** What is seen through the glass. */
  look: string;
  /** What is felt when the glass is lifted, or a piece handled. */
  heft: string;
  /** The one thing that settles it, said once the answer is out. */
  tell: string;
  /** Costs nothing: it names a use or a property, never the element. */
  hint: string;
  /** Said once with the answer, where the worksheet writes a word another way. */
  note?: string;
  shape: SampleShape;
  colour: string;
  /** A metal's lustre: the drawing gets highlights. */
  shiny: boolean;
}

export const LOOK_LABEL = 'Útlit';
export const HEFT_LABEL = 'Í hendi';

/** In the order of the numbers on the glasses, which is not the worksheet's alphabetical list. */
export const SAMPLES: readonly Sample[] = [
  {
    glass: 1,
    element: element('Cu'),
    look: 'Rauðbrúnir, gljáandi bútar.',
    heft: 'Þungir í sér.',
    tell: 'Rauðbrúni liturinn segir til um kopar.',
    hint: 'Aðeins eitt frumefnanna níu er rauðbrúnt. Úr því eru rafmagnsvírar.',
    shape: 'bitar',
    colour: '#b4622d',
    shiny: true,
  },
  {
    glass: 2,
    element: element('S'),
    look: 'Gult, matt duft.',
    heft: 'Létt í sér.',
    tell: 'Guli liturinn segir til um brennistein.',
    hint: 'Duftið gljáir ekki, svo þetta er málmleysingi. Þetta frumefni finnst við hveri.',
    shape: 'duft',
    colour: '#e3c421',
    shiny: false,
  },
  {
    glass: 3,
    element: element('Al'),
    look: 'Krumpuð, silfurgljáandi þynna.',
    heft: 'Létt í sér.',
    tell: 'Léttur, silfurgljáandi málmur í þynnu er ál.',
    hint: 'Úr þessum málmi er þynnan sem er notuð utan um mat.',
    shape: 'thynna',
    colour: '#c3c9cf',
    shiny: true,
  },
  {
    glass: 4,
    element: element('Pb'),
    look: 'Dökkgráir bútar með daufum gljáa.',
    heft: 'Mjög þungir í sér og mjúkir.',
    tell: 'Svona þungur og mjúkur málmur er blý.',
    hint: 'Þessi málmur er svo þungur í sér að hann er notaður í sökkur á veiðarfæri.',
    shape: 'bitar',
    colour: '#5d646b',
    shiny: false,
  },
  {
    glass: 5,
    element: element('C'),
    look: 'Svartir, mattir molar.',
    heft: 'Mjög léttir í sér og lita fingurna svarta.',
    tell: 'Svartir og mattir molar sem lita frá sér eru kol og kol eru kolefni. Þau eru svona létt af því að í þeim er fjöldi örsmárra hola.',
    hint: 'Viðarkol eru nær eingöngu úr þessu frumefni.',
    shape: 'molar',
    colour: '#26262a',
    shiny: false,
  },
  {
    glass: 6,
    element: element('Fe'),
    look: 'Gráir, gljáandi naglar með ryðblettum.',
    heft: 'Þungir í sér. Segull dregur þá að sér.',
    tell: 'Af frumefnunum níu dregst aðeins járn að segli.',
    hint: 'Aðeins eitt frumefnanna níu dregst að segli og það ryðgar líka.',
    shape: 'naglar',
    colour: '#8b9198',
    shiny: true,
  },
  {
    glass: 7,
    element: element('I'),
    look: 'Dökkir kristallar sem glitrar á og dauf, fjólublá gufa.',
    heft: 'Glasið er lokað: þetta efni á ekki að snerta.',
    tell: 'Fjólubláa gufan segir til um joð.',
    hint: 'Fjólublá gufa er einkenni þessa frumefnis. Það er eitt af halógenunum.',
    shape: 'kristallar',
    colour: '#2d2536',
    shiny: true,
  },
  {
    glass: 8,
    element: element('Mg'),
    look: 'Þunnur, silfurgrár og gljáandi strimill.',
    heft: 'Mjög léttur í sér og auðvelt að beygja hann.',
    tell: 'Léttur málmur í þunnum strimli er magnesíum.',
    hint: 'Þessi létti málmur brennur með skjannahvítum loga.',
    note: 'Á vinnuseðlinum er það skrifað magníum.',
    shape: 'strimill',
    colour: '#aeb4ba',
    shiny: true,
  },
  {
    glass: 9,
    element: element('Zn'),
    look: 'Blágrá, gljáandi korn.',
    heft: 'Þung í sér og hörð.',
    tell: 'Blágrár og harður málmur í kornum er sink.',
    hint: 'Þessi málmur er notaður til að húða járn svo að það ryðgi ekki.',
    shape: 'korn',
    colour: '#8a97a6',
    shiny: true,
  },
];

/**
 * The nine as a handbook describes them. A student who picks the wrong one of
 * the nine is shown the line of the element picked, to set beside the glass:
 * what is wrong with the pick, and not what the answer is.
 */
export const HANDBOOK: Readonly<Record<string, string>> = {
  Al: 'Ál er silfurgrár og gljáandi málmur, léttur í sér.',
  Pb: 'Blý er grár málmur sem dökknar í lofti, mjúkur og mjög þungur í sér.',
  S: 'Brennisteinn er gult, matt og stökkt fast efni.',
  Fe: 'Járn er grár og gljáandi málmur, þungur í sér. Það ryðgar og segull dregur það að sér.',
  I: 'Joð myndar dökka kristalla sem glitrar á og gufan af því er fjólublá.',
  C: 'Kolefni er svart fast efni. Sem kol er það matt og mjög létt í sér.',
  Cu: 'Kopar er rauðbrúnn og gljáandi málmur, þungur í sér.',
  Mg: 'Magnesíum er silfurgrár og gljáandi málmur, mjög léttur í sér.',
  Zn: 'Sink er blágrár og gljáandi málmur, harður og þungur í sér.',
};

/** The nine in the order the worksheet lists them, which is the alphabet's. */
export const NINE: readonly Element[] = [...SAMPLES]
  .map((sample) => sample.element)
  .sort((a, b) => a.name.localeCompare(b.name, 'is'));

export const NINE_TITLE = 'Frumefnin níu';

export const glassQuestion = (sample: Sample) => `Hvaða frumefni er í glasi ${sample.glass}?`;
export const CELL_ASK = 'Veldu reit þess í lotukerfinu.';
export const COMPARE = 'Berðu það saman við það sem er í glasinu.';

const position = (e: Element) =>
  `hefur sætistöluna ${e.atomicNumber} og er í lotu ${e.period}, flokki ${e.group}`;

/** Under the verdict once the answer is out: after a right pick, or a second wrong one. */
export function glassSettledText(sample: Sample, right: boolean): string {
  const e = sample.element;
  const head = right
    ? `${e.name} (${e.symbol}) ${position(e)}.`
    : `Rétt svar: ${nameInSentence(e)} (${e.symbol}), sem ${position(e)}.`;
  return [head, sample.tell, sample.note].filter(Boolean).join(' ');
}

/**
 * Under a first wrong verdict: what the student picked and why it does not fit,
 * never what is in the glass. `placed` holds the glasses already on the
 * Mæliblað, by symbol.
 */
export function glassFirstTryText(picked: string, placed: ReadonlyMap<string, number>): string {
  const cell = ELEMENTS.find((e) => e.symbol === picked);
  if (!cell) return '';
  const chose = `Þú valdir ${cell.symbol}.`;
  const glass = placed.get(cell.symbol);
  if (glass !== undefined) return `${chose} ${cell.name} er í glasi ${glass}.`;
  const line = HANDBOOK[cell.symbol];
  if (!line) return `${chose} ${cell.name} er ekki eitt af frumefnunum níu.`;
  return `${chose} ${line} ${COMPARE}`;
}

// ---------------------------------------------------------------- the record

export const RECORD = {
  rowHeading: 'Glas',
  columns: [
    { key: 'heiti', label: 'Heiti efnis' },
    { key: 'takn', label: 'Tákn' },
    { key: 'saetistala', label: 'Sætistala' },
    { key: 'flokkur', label: 'Flokkur' },
    { key: 'lota', label: 'Lota' },
    { key: 'gerd', label: 'Málmur eða málmleysingi' },
  ],
} as const;

/** `Málmur` or `Málmleysingi`, as the worksheet's last column asks. */
export function kindOf(e: Element): string {
  const kind = getClassification(e.category);
  return kind.charAt(0).toUpperCase() + kind.slice(1);
}

/** A glass's row on the Mæliblað: empty until it is named, and its last cell until item 10. */
export function recordCells(
  sample: Sample,
  named: boolean,
  kindKnown: boolean
): Record<string, string | null> {
  const e = sample.element;
  return {
    heiti: named ? e.name : null,
    takn: named ? e.symbol : null,
    saetistala: named ? String(e.atomicNumber) : null,
    flokkur: named ? String(e.group) : null,
    lota: named ? String(e.period) : null,
    gerd: named && kindKnown ? kindOf(e) : null,
  };
}

// ------------------------------------------------- metal or málmleysingi

const nonmetals = NINE.filter((e) => getClassification(e.category) === 'málmleysingi');

export const NONMETALS = {
  question: 'Hvaða frumefni af þessum níu eru málmleysingjar?',
  ask: 'Merktu við öll sem eiga við.',
  options: NINE.map((e) => ({
    id: e.symbol,
    label: e.name,
    correct: getClassification(e.category) === 'málmleysingi',
  })),
  tooMany: 'Þú merktir við að minnsta kosti einn málm.',
  tooFew: 'Það vantar að minnsta kosti einn málmleysingja.',
  look: 'Málmar gljá, leiða rafmagn og þá má móta. Málmleysingjar í föstu formi eru oftast mattir og stökkir.',
  answer: `${sentenceList(nonmetals)} eru málmleysingjar, í flokkum ${listed(
    [...new Set(nonmetals.map((e) => e.group))].sort((a, b) => a - b).map(String)
  )}, hægra megin í lotukerfinu. Hin ${NINE.length - nonmetals.length} eru málmar. Joðkristallar glitra, en joð er samt málmleysingi.`,
};

export function nonmetalsRight(marked: ReadonlySet<string>): boolean {
  return NONMETALS.options.every((option) => option.correct === marked.has(option.id));
}

/**
 * A first wrong try is told which way the marks are off, never which element. What to look
 * for (`look`) is the item's hint, one press away and free, so the verdict does not repeat it:
 * with it the verdict was too tall for a phone on its side to show whole.
 */
export function nonmetalsReason(marked: ReadonlySet<string>, showAnswer: boolean): string {
  if (showAnswer || nonmetalsRight(marked)) return NONMETALS.answer;
  const tooMany = NONMETALS.options.some((o) => !o.correct && marked.has(o.id));
  const tooFew = NONMETALS.options.some((o) => o.correct && !marked.has(o.id));
  return [tooMany ? NONMETALS.tooMany : '', tooFew ? NONMETALS.tooFew : '']
    .filter(Boolean)
    .join(' ');
}

// ------------------------------------------------------- the same flokkur

/** The two of the nine that share a flokkur. Throws unless there is exactly one such pair. */
function sharedGroup(): { anchor: Element; answer: Element } {
  const pairs: [Element, Element][] = [];
  NINE.forEach((a, i) =>
    NINE.slice(i + 1).forEach((b) => {
      if (a.group === b.group) pairs.push([a, b]);
    })
  );
  if (pairs.length !== 1) {
    throw new Error(`Frumefnatilraunin: ${pairs.length} pairs of the nine share a flokkur, not 1`);
  }
  const [a, b] = pairs[0];
  // The question starts from the lower of the two, so the answer is found by looking up.
  return a.period > b.period ? { anchor: a, answer: b } : { anchor: b, answer: a };
}

const shared = sharedGroup();

export const SAME_GROUP = {
  anchor: shared.anchor,
  answer: shared.answer,
  question: `${shared.anchor.name} er í flokki ${shared.anchor.group}. Hvaða annað frumefni af þessum níu er í sama flokki?`,
  ask: CELL_ASK,
  hint: 'Flokkur er lóðréttur dálkur í lotukerfinu. Númer flokkanna standa efst.',
};

export function sameGroupSettledText(right: boolean): string {
  const { anchor, answer } = SAME_GROUP;
  const both = `${answer.name} og ${nameInSentence(anchor)} eru í sama lóðrétta dálki lotukerfisins, flokki ${answer.group}: ${nameInSentence(answer)} í lotu ${answer.period} og ${nameInSentence(anchor)} í lotu ${anchor.period}.`;
  return right ? both : `Rétt svar: ${nameInSentence(answer)} (${answer.symbol}). ${both}`;
}

export function sameGroupFirstTryText(picked: string): string {
  const cell = ELEMENTS.find((e) => e.symbol === picked);
  if (!cell) return '';
  const { anchor } = SAME_GROUP;
  const chose = `Þú valdir ${cell.symbol}.`;
  if (cell.symbol === anchor.symbol) {
    return `${chose} Það er frumefnið sem spurt er út frá. Finndu annað frumefni í sama flokki.`;
  }
  if (cell.group === anchor.group) {
    return `${chose} ${cell.name} er í flokki ${cell.group}, en er ekki eitt af frumefnunum níu.`;
  }
  return `${chose} ${cell.name} er í flokki ${cell.group}.`;
}

// ------------------------------------------------- part C: lustre and heft

/** The five of part C, in the worksheet's order. */
export const FIVE = ['Al', 'Pb', 'S', 'C', 'Cu'] as const;
export type Five = (typeof FIVE)[number];

/** The box each of the five stands in: `A` to `D`, or `1` to `4`. */
export type Placement = Partial<Record<Five, string>>;

export const sampleOf = (symbol: string): Sample => {
  const found = SAMPLES.find((sample) => sample.element.symbol === symbol);
  if (!found) throw new Error(`Frumefnatilraunin: no glass holds ${symbol}`);
  return found;
};

interface Rule {
  /** Holds for a placement that is right in this respect. `at` gives a box's place, from 0. */
  holds: (at: (symbol: Five) => number) => boolean;
  /** What is wrong with the student's own row where it does not hold. Never the row itself. */
  say: string;
}

export interface RowItem {
  id: 'aferd' | 'edlismassi';
  /** The worksheet's heading for the property. */
  title: string;
  question: string;
  ask: string;
  boxes: readonly string[];
  /** Which of a glass's two lines stands in its row. */
  observe: 'look' | 'heft';
  /** Checked in order: the first that does not hold is the one a first verdict names. */
  rules: readonly Rule[];
  /** One row that is right, printed after a second wrong try. Several are. */
  model: Readonly<Record<Five, string>>;
  /** Under the verdict of a right row. */
  answer: string;
}

const SHARE = 'Tvö efni eða fleiri mega lenda í sama reit.';

/**
 * By lustre. The two metals that shine stand left of the two that are matt, and
 * lead, whose shine is dull, stands nowhere outside them. Whether copper
 * outshines aluminium is not asked: the worksheet lets two share a box.
 */
export const LUSTRE: RowItem = {
  id: 'aferd',
  title: 'Áferð',
  question: 'Raðaðu efnunum fimm eftir gljáa.',
  ask: `Efnið með mestan gljáa fer í reit A og það mattasta í reit D. ${SHARE}`,
  boxes: ['A', 'B', 'C', 'D'],
  observe: 'look',
  rules: [
    { holds: (at) => at('Cu') < at('C'), say: 'Hjá þér er kolefni ekki mattara en kopar.' },
    { holds: (at) => at('Cu') < at('S'), say: 'Hjá þér er brennisteinn ekki mattari en kopar.' },
    { holds: (at) => at('Al') < at('C'), say: 'Hjá þér er kolefni ekki mattara en ál.' },
    { holds: (at) => at('Al') < at('S'), say: 'Hjá þér er brennisteinn ekki mattari en ál.' },
    { holds: (at) => at('Cu') <= at('Pb'), say: 'Hjá þér gljáir blý meira en kopar.' },
    { holds: (at) => at('Al') <= at('Pb'), say: 'Hjá þér gljáir blý meira en ál.' },
    { holds: (at) => at('Pb') <= at('C'), say: 'Hjá þér gljáir kolefni meira en blý.' },
    { holds: (at) => at('Pb') <= at('S'), say: 'Hjá þér gljáir brennisteinn meira en blý.' },
    {
      holds: (at) => FIVE.some((s) => at(s) === 0),
      say: 'Hjá þér er reitur A tómur, en efnið með mestan gljáa á að fara þangað.',
    },
    {
      holds: (at) => FIVE.some((s) => at(s) === 3),
      say: 'Hjá þér er reitur D tómur, en mattasta efnið á að fara þangað.',
    },
  ],
  model: { Cu: 'A', Al: 'A', Pb: 'B', C: 'D', S: 'D' },
  answer:
    'Málmarnir kopar og ál gljá mest, blý hefur daufari gljáa og kolefni og brennisteinn eru mött.',
};

/**
 * By heft. Carbon, sulfur and aluminium are light, copper is heavy and lead is
 * heaviest. The order among the three light ones is not asked.
 */
export const HEFT: RowItem = {
  id: 'edlismassi',
  title: 'Eðlismassi',
  question: 'Raðaðu efnunum fimm eftir eðlismassa.',
  ask: `Það sem er léttast í sér fer í reit 1 og það þyngsta í reit 4. ${SHARE}`,
  boxes: ['1', '2', '3', '4'],
  observe: 'heft',
  rules: [
    { holds: (at) => at('C') < at('Cu'), say: 'Hjá þér er kolefni ekki léttara í sér en kopar.' },
    {
      holds: (at) => at('S') < at('Cu'),
      say: 'Hjá þér er brennisteinn ekki léttari í sér en kopar.',
    },
    { holds: (at) => at('Al') < at('Cu'), say: 'Hjá þér er ál ekki léttara í sér en kopar.' },
    { holds: (at) => at('Cu') <= at('Pb'), say: 'Hjá þér er blý léttara í sér en kopar.' },
    {
      holds: (at) => at('Pb') === 3,
      say: 'Hjá þér er reitur 4 tómur, en það sem er þyngst í sér á að fara þangað.',
    },
    {
      holds: (at) => FIVE.some((s) => at(s) === 0),
      say: 'Hjá þér er reitur 1 tómur, en það sem er léttast í sér á að fara þangað.',
    },
  ],
  model: { C: '1', S: '2', Al: '2', Cu: '3', Pb: '4' },
  answer: 'Kolefni, brennisteinn og ál eru létt í sér, kopar er þungur í sér og blý þyngst.',
};

/** Every one of the five has a box. */
export const rowFilled = (placement: Placement): placement is Record<Five, string> =>
  FIVE.every((symbol) => placement[symbol] !== undefined);

/** The first rule a row breaks, or null where it is right. An unfilled row is not judged. */
export function brokenRule(item: RowItem, placement: Record<Five, string>): Rule | null {
  const at = (symbol: Five) => item.boxes.indexOf(placement[symbol]);
  return item.rules.find((rule) => !rule.holds(at)) ?? null;
}

export const rowRight = (item: RowItem, placement: Record<Five, string>): boolean =>
  brokenRule(item, placement) === null;

/** `kopar og ál í reit A, blý í reit B og kolefni og brennisteinn í reit D` */
export function rowInWords(item: RowItem, placement: Readonly<Record<Five, string>>): string {
  const groups = item.boxes
    .map((box) => ({ box, names: FIVE.filter((s) => placement[s] === box) }))
    .filter((group) => group.names.length > 0)
    .map(
      ({ box, names }) =>
        `${listed(names.map((s) => nameInSentence(sampleOf(s).element)))} í reit ${box}`
    );
  return listed(groups);
}

/** Under the verdict of a row: its reason, the first slip, or one right row after two tries. */
export function rowReason(
  item: RowItem,
  placement: Record<Five, string>,
  showAnswer: boolean
): string {
  const broken = brokenRule(item, placement);
  if (!broken) return item.answer;
  if (!showAnswer) return broken.say;
  return `${broken.say} Rétt er til dæmis: ${rowInWords(item, item.model)}. ${item.answer}`;
}

// ----------------------------------------------------------- the small table

/**
 * The small table of the worksheet: the box by lustre is the column and the
 * box by heft the row, so a shiny and light element stands in A1.
 */
export function smallTable(
  lustre: Readonly<Record<Five, string>>,
  heft: Readonly<Record<Five, string>>
): { row: string; cells: { column: string; symbols: Five[] }[] }[] {
  return HEFT.boxes.map((row) => ({
    row,
    cells: LUSTRE.boxes.map((column) => ({
      column,
      symbols: FIVE.filter((s) => lustre[s] === column && heft[s] === row),
    })),
  }));
}

export const SMALL_TABLE = {
  caption: 'Litla taflan þín',
  /** What the letters and the numbers are, from one end to the other. */
  key: ['A til D: frá mesta gljáa til minnsta.', '1 til 4: frá minnsta eðlismassa til mesta.'],
  /** Where a row was left wrong, the table is built from the row that is right. */
  fromModel: 'Þar sem röðun þín var ekki rétt er rétt röðun notuð í töflunni.',
  /** The button that opens both tables on a phone, at the last question. */
  both: 'Töflurnar tvær',
};

// ------------------------------------------------------------ the prediction

const c = element('C');
const s = element('S');
const cu = element('Cu');
const pb = element('Pb');

/**
 * What every right pair of rows has in common, whichever of the right rows the
 * student made: carbon and sulfur stand above copper and to its right. The
 * unit test holds the rules to that, and the real table to the same.
 */
export const PREDICTION = {
  /** Said over the small table until the outcome shows. */
  setup: 'Í litlu töflunni eru kolefni og brennisteinn ofar og lengra til hægri en kopar.',
  question: 'Hvar eru kolefni og brennisteinn í lotukerfinu, miðað við kopar?',
  options: [
    { id: 'eins', label: 'Ofar og lengra til hægri' },
    { id: 'ofugt', label: 'Neðar og lengra til vinstri' },
    { id: 'sama', label: 'Í sömu lotu og kopar' },
  ],
  outcome: 'eins',
  seen: 'Frumefnin fimm, merkt í lotukerfinu.',
  explanation: `Kolefni er í lotu ${c.period} og flokki ${c.group} og brennisteinn í lotu ${s.period} og flokki ${s.group}. Kopar er í lotu ${cu.period} og flokki ${cu.group}, svo bæði eru ofar og lengra til hægri. Blý er neðst í báðum töflunum.`,
};

// ------------------------------------------------------------ the conclusion

export const CONCLUSION = {
  question: 'Hvað sýnir samanburðurinn á litlu töflunni og lotukerfinu?',
  options: [
    {
      id: 'rodun',
      text: 'Frumefnum er raðað í lotukerfið eftir gljáa og eðlismassa.',
      correct: false,
      explanation:
        'Frumefnum er raðað í lotukerfið eftir sætistölu. Gljái og eðlismassi fylgja mynstri í því en ráða ekki röðinni.',
    },
    {
      id: 'mynstur',
      text: 'Málmleysingjar aðrir en vetni eru ofarlega til hægri í lotukerfinu og flest önnur frumefni eru málmar. Neðar í flokki eru frumefni oftast þyngri í sér.',
      correct: true,
      explanation: `Kolefni og brennisteinn eru ofarlega til hægri. Blý er í sama flokki og kolefni, ${pb.period - c.period} lotum neðar: það er málmur og miklu þyngra í sér.`,
    },
    {
      id: 'eins',
      text: 'Frumefni í sama flokki líta eins út.',
      correct: false,
      explanation: `Kolefni og blý eru í sama flokki, ${c.group}, en kolefni er svartur og mattur málmleysingi og blý þungur, grár málmur.`,
    },
  ],
} as const;

// ------------------------------------------------------------------ the run

/** The counted items, in order. The prediction stands before the last and is not one of them. */
export const ITEMS = [
  ...SAMPLES.map((sample) => ({ kind: 'glass' as const, sample })),
  { kind: 'nonmetals' as const },
  { kind: 'sameGroup' as const },
  { kind: 'row' as const, row: LUSTRE },
  { kind: 'row' as const, row: HEFT },
  { kind: 'conclusion' as const },
];

export type LabItem = (typeof ITEMS)[number];

/** The item the prediction stands before. */
export const PREDICT_BEFORE = ITEMS.length - 1;

/** The steps of the screen: the items and the one prediction. */
export const STEPS = ITEMS.length + 1;

export const RESULT_NOTE = 'Spáin telst ekki með.';
export const RESULT_LINE =
  'Á vinnuseðlinum svarar þú líka sex spurningum í A-hluta og segir hvort blý, kolefni og brennisteinn eru á svipuðum slóðum í töflunum tveimur. Það gerir þú með eigin orðum.';
