import {
  molarMass,
  type PaperSlot,
  type PaperTask,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';
import { formatScientific } from '@shared/utils';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`), the calculations with two
 * or three versions, which come in turn as the student practises again. The numbers are this
 * game's own, and each step is worked out from the numbers printed before it. Never take a task
 * or a number from a class test, which is confidential.
 */

const AVOGADRO = 6.022e23;

// ------------------------------------------------------------ 1. grams to atoms

/** Grams of a substance to its molecules, and to the atoms of one element in them. */
const atomTask = (given: {
  id: string;
  formula: string;
  grams: number;
  /** The task's own sentence, around the mass. */
  task: (grams: string) => string;
  /** The substance after `af`, and the element's atoms. */
  of: string;
  atoms: string;
  symbol: string;
  perMolecule: number;
  massSum: string;
  massCheck: string;
}): PaperTask => {
  const mass = molarMass(given.formula);
  const grams = toDecimals(given.grams, 1);
  const moles = toFigures(grams.value / mass.value);
  /** Worked on from what is printed. */
  const molecules = Number((moles.value * AVOGADRO).toPrecision(3));
  const { atoms, perMolecule } = given;
  return {
    id: given.id,
    heading: 'Frá grömmum að fjölda atóma',
    task: [given.task(grams.text)],
    parts: [`Hve margar sameindir af ${given.of} eru þar?`, `Hve mörg ${atoms} eru þar?`],
    solution: [
      `a) {M = ${given.massSum}} {= ${mass.text} g/mól}`,
      `{n = ${grams.text} g / ${mass.text} g/mól} {= ${moles.text} mól}`,
      `{${moles.text} mól} {× 6,022 × 10²³ sameindir/mól} {= ${formatScientific(molecules, 3)} sameindir}`,
      `b) Í hverri sameind eru ${perMolecule} ${atoms}: {${perMolecule} × ${formatScientific(molecules, 3)}} {= ${formatScientific(perMolecule * molecules, 3)} ${atoms}}`,
    ],
    checks: [
      { id: 'molmassi', text: given.massCheck },
      { id: 'mol', text: 'Ég reiknaði mólin áður en ég notaði tölu Avogadrosar.' },
      { id: 'einingar', text: 'Einingar eru við allar tölur og þær styttast rétt út.' },
      {
        id: 'tvo',
        text: `Í b-lið margfaldaði ég með ${perMolecule}, því ${perMolecule} ${given.symbol} eru í hverri sameind.`,
      },
    ],
  };
};

const ATOM: readonly PaperTask[] = [
  atomTask({
    id: 'atom',
    formula: 'CO(NH₂)₂',
    grams: 25,
    task: (grams) => `Þvagefni, CO(NH₂)₂, er notað í áburð. Í poka eru ${grams} g af því.`,
    of: 'þvagefni',
    atoms: 'nituratóm',
    symbol: 'N',
    perMolecule: 2,
    massSum: '12,01 + 16,00 + 2 × 14,01} {+ 4 × 1,008',
    massCheck: 'Útreikningurinn á mólmassanum sést, með 4 H og 2 N.',
  }),
  atomTask({
    id: 'atom-2',
    formula: 'C₃H₈',
    grams: 75,
    task: (grams) => `Própan, C₃H₈, er notað í gasgrill. Í kút eru ${grams} g af því.`,
    of: 'própani',
    atoms: 'kolefnisatóm',
    symbol: 'C',
    perMolecule: 3,
    massSum: '3 × 12,01 + 8 × 1,008',
    massCheck: 'Útreikningurinn á mólmassanum sést, með 3 C og 8 H.',
  }),
  atomTask({
    id: 'atom-3',
    formula: 'CH₃COOH',
    grams: 15,
    task: (grams) => `Ediksýra, CH₃COOH, er í ediki. Í flösku eru ${grams} g af henni.`,
    of: 'ediksýru',
    atoms: 'vetnisatóm',
    symbol: 'H',
    perMolecule: 4,
    massSum: '2 × 12,01 + 4 × 1,008} {+ 2 × 16,00',
    massCheck: 'Útreikningurinn á mólmassanum sést, með 2 C, 4 H og 2 O.',
  }),
];

// ----------------------------------------------------- 2. which sample has more

interface Sample {
  formula: string;
  /** The substance after `af`. */
  of: string;
  grams: number;
  perMolecule: number;
}

/** Two samples; which holds more atoms of one element. */
const compareTask = (given: {
  id: string;
  symbol: string;
  atoms: string;
  a: Sample;
  b: Sample;
  /** The answer in words, after `Í glasi X eru fleiri …atóm`. */
  because: string;
  atomCheck: string;
}): PaperTask => {
  const { symbol, atoms } = given;
  const [a, b] = [given.a, given.b].map((sample) => {
    const grams = toDecimals(sample.grams, 1);
    const moles = toFigures(grams.value / molarMass(sample.formula).value);
    const held = toFigures(sample.perMolecule * moles.value);
    return {
      ...sample,
      grams: grams.text,
      held,
      line:
        `{${grams.text} g / ${molarMass(sample.formula).text} g/mól} {= ${moles.text} mól ${sample.formula}}. ` +
        (sample.perMolecule === 1
          ? `Í hverri sameind er 1 ${symbol}, svo þetta eru ${moles.text} mól ${symbol}.`
          : `Í hverri sameind eru ${sample.perMolecule} ${symbol}, svo þetta eru {${sample.perMolecule} × ${moles.text}} {= ${held.text} mól ${symbol}}.`),
    };
  });
  const more = a.held.value > b.held.value ? 'A' : 'B';
  return {
    id: given.id,
    heading: `Í hvoru sýninu eru fleiri ${atoms}?`,
    task: [
      `Í glasi A eru ${a.grams} g af ${a.of}, ${a.formula}. Í glasi B eru ${b.grams} g af ${b.of}, ${b.formula}.`,
      `Finndu í hvoru glasinu eru fleiri ${atoms}. Sýndu alla útreikninga.`,
    ],
    solution: [
      `A: ${a.line}`,
      `B: ${b.line}`,
      `Í glasi ${more} eru fleiri ${atoms}, ${given.because}. Fjöldi atóma fylgir mólunum, svo ekki þarf að reikna atómin sjálf.`,
    ],
    checks: [
      { id: 'baedi', text: 'Ég breytti grömmum í mól fyrir bæði efnin.' },
      { id: 'atom', text: given.atomCheck },
      { id: 'svar', text: `Svarið er heil setning: í glasi ${more} eru fleiri ${atoms}.` },
      { id: 'rok', text: `Ég bar saman mól af ${atoms.replace(/atóm$/, 'atómum')}, ekki grömm.` },
    ],
  };
};

const SAMANBURDUR: readonly PaperTask[] = [
  compareTask({
    id: 'samanburdur',
    symbol: 'O',
    atoms: 'súrefnisatóm',
    a: { formula: 'H₂O', of: 'vatni', grams: 12, perMolecule: 1 },
    b: { formula: 'CO₂', of: 'koldíoxíði', grams: 14, perMolecule: 2 },
    because: 'þótt minna sé í því í grömmum',
    atomCheck: 'Ég margfaldaði mól CO₂ með 2 til að fá mól súrefnisatóma.',
  }),
  compareTask({
    id: 'samanburdur-2',
    symbol: 'N',
    atoms: 'nituratóm',
    a: { formula: 'NO₂', of: 'niturdíoxíði', grams: 20, perMolecule: 1 },
    b: { formula: 'N₂O', of: 'dínituroxíði', grams: 12, perMolecule: 2 },
    because: 'þótt minna sé í því í grömmum',
    atomCheck: 'Ég margfaldaði mól N₂O með 2 til að fá mól nituratóma.',
  }),
  compareTask({
    id: 'samanburdur-3',
    symbol: 'H',
    atoms: 'vetnisatóm',
    a: { formula: 'CH₄', of: 'metani', grams: 8, perMolecule: 4 },
    b: { formula: 'H₂O', of: 'vatni', grams: 16, perMolecule: 2 },
    because: 'þótt grömmin séu helmingi færri en í glasi B',
    atomCheck: 'Ég margfaldaði mól CH₄ með 4 og mól H₂O með 2.',
  }),
];

// --------------------------------------------------------- 3. a reason in words

const FE = molarMass('Fe');
const AL = molarMass('Al');

const SKYRING: PaperTask = {
  id: 'skyring',
  heading: 'Útskýrðu með orðum',
  task: [
    `Eitt mól af járni vegur ${FE.text} g en eitt mól af áli ${AL.text} g. Svaraðu án þess að reikna.`,
  ],
  parts: [
    'Hvers vegna vegur mólið af járni meira, þótt atómin séu jafn mörg?',
    'Þú átt 10 g af járni og 10 g af áli. Í hvoru sýninu eru fleiri atóm? Rökstyddu svarið.',
  ],
  solution: [
    'a) Eitt mól er alltaf jafn mörg atóm, {6,022 × 10²³}. Hvert járnatóm er þyngra en hvert álatóm. Þess vegna vegur jafn mikill fjöldi af járnatómum meira.',
    'b) Atómin eru fleiri í álinu. Hvert álatóm er léttara, svo það þarf fleiri þeirra í 10 g.',
  ],
  checks: [
    { id: 'fjoldi', text: 'Ég skrifaði að í einu móli er alltaf sami fjöldi atóma.' },
    { id: 'massi', text: 'Ég bar saman massa eins járnatóms og eins álatóms.' },
    { id: 'al', text: 'Í b-lið svaraði ég áli.' },
    { id: 'rok', text: 'Ég skrifaði að fleiri létt atóm þarf til að ná sama massa.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [ATOM, SAMANBURDUR, SKYRING];
