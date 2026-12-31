import {
  molarMass,
  type PaperSlot,
  type PaperTask,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';
import { atomsOf } from '@shared/utils/labNumbers';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`), the calculations with two
 * or three versions, which come in turn as the student practises again. The numbers are this
 * game's own, and each step is worked out from the numbers printed before it. Never take a task
 * or a number from a class test, which is confidential.
 */

// ----------------------------------------------------- 1. a formula to percents

/** Each element's mass in one mole of a compound, and its share. */
const percentTask = (given: {
  id: string;
  formula: string;
  task: string;
  count: string;
  countCheck: string;
}): PaperTask => {
  const mass = molarMass(given.formula);
  const shares = atomsOf(given.formula).map((element) => {
    const grams = toDecimals(element.count * element.mass, 2);
    return {
      ...element,
      // Hydrogen's 1,008 at two decimals would not give the product printed beside it.
      each: element.symbol === 'H' ? '1,008' : toDecimals(element.mass, 2).text,
      grams,
      percent: toDecimals((grams.value / mass.value) * 100, 1),
    };
  });
  const sum = toDecimals(
    shares.reduce((total, { percent }) => total + percent.value, 0),
    1
  );
  return {
    id: given.id,
    heading: 'Frá formúlu að massaprósentum',
    task: [given.task],
    solution: [
      given.count,
      ...shares.map(
        ({ symbol, count, each, grams, percent }) =>
          `${symbol}: {${count} × ${each} g = ${grams.text} g}, {${grams.text} / ${mass.text} × 100%} {= ${percent.text}%}`
      ),
      `Mólmassinn er summan af grömmunum: {${mass.text} g/mól}.`,
      `Athugun: {${shares.map(({ percent }) => percent.text).join(' + ')}} {= ${sum.text}%}`,
    ],
    checks: [
      { id: 'svigi', text: given.countCheck },
      { id: 'molmassi', text: 'Útreikningurinn á mólmassanum sést.' },
      { id: 'skref', text: 'Deilingin sést fyrir hvert frumefni.' },
      { id: 'summa', text: 'Ég lagði prósenturnar saman og fékk um 100%.' },
    ],
  };
};

const PROSENTUR: readonly PaperTask[] = [
  percentTask({
    id: 'prosentur',
    formula: 'Ca(NO₃)₂',
    task: 'Kalsíumnítrat, Ca(NO₃)₂, er notað í áburð. Reiknaðu massaprósentu hvers frumefnis í því og athugaðu svarið þitt.',
    count: 'Svigatalan 2 gildir um allt í sviganum, svo í formúlunni eru 1 Ca, 2 N og 6 O.',
    countCheck: 'Ég taldi 2 N og 6 O, því talan 2 gildir um allan svigann.',
  }),
  percentTask({
    id: 'prosentur-2',
    formula: 'Al₂(SO₄)₃',
    task: 'Álsúlfat, Al₂(SO₄)₃, er notað við hreinsun á vatni. Reiknaðu massaprósentu hvers frumefnis í því og athugaðu svarið þitt.',
    count: 'Svigatalan 3 gildir um allt í sviganum, svo í formúlunni eru 2 Al, 3 S og 12 O.',
    countCheck: 'Ég taldi 3 S og 12 O, því talan 3 gildir um allan svigann.',
  }),
  percentTask({
    id: 'prosentur-3',
    formula: '(NH₄)₃PO₄',
    task: 'Ammóníumfosfat, (NH₄)₃PO₄, er notað í áburð. Reiknaðu massaprósentu hvers frumefnis í því og athugaðu svarið þitt.',
    count: 'Svigatalan 3 gildir um allt í sviganum, svo í formúlunni eru 3 N, 12 H, 1 P og 4 O.',
    countCheck: 'Ég taldi 3 N og 12 H, því talan 3 gildir um allan svigann.',
  }),
];

// --------------------------------------------- 2. percents to a molecular formula

const PER_MOLE = { C: ['12,01', 12.01], H: ['1,008', 1.008], O: ['16,00', 16] } as const;

/** Measured shares and a measured molar mass, to both formulas. */
const moleculeTask = (given: {
  id: string;
  /** What the task calls it: `Sýra` or `Efni`, with its genitives. */
  name: string;
  the: string;
  percent: Record<'C' | 'H' | 'O', number>;
  /** The molar mass as measured, one decimal. */
  measured: number;
  /** From the ratios to whole numbers. */
  whole: string;
  empirical: string;
  molecular: string;
  wholeCheck: string;
}): PaperTask => {
  const rows = (['C', 'H', 'O'] as const).map((symbol) => {
    const [mass, per] = PER_MOLE[symbol];
    const grams = toDecimals(given.percent[symbol], 1);
    return { symbol, mass, grams, moles: toFigures(grams.value / per) };
  });
  const least = rows.reduce((low, row) => (row.moles.value < low.moles.value ? row : low)).moles;
  const measured = toDecimals(given.measured, 1);
  const empirical = molarMass(given.empirical);
  return {
    id: given.id,
    heading: 'Frá prósentum að sameindaformúlu',
    task: [
      `${given.name} er ${rows.map(({ symbol, grams }) => `{${grams.text}% ${symbol}}`).join(', ')} að massa. Mólmassi ${given.name === 'Efni' ? 'þess' : 'hennar'} mælist ${measured.text} g/mól.`,
    ],
    parts: [
      `Finndu reynsluformúlu ${given.the}.`,
      `Finndu sameindaformúlu ${given.name === 'Efni' ? 'þess' : 'hennar'}.`,
    ],
    solution: [
      `a) Í 100 g af ${given.name === 'Efni' ? 'efninu' : 'sýrunni'} eru jafn mörg grömm og prósenturnar segja.`,
      ...rows.map(
        ({ symbol, grams, mass, moles }) =>
          `${symbol}: {${grams.text} g / ${mass} g/mól} {= ${moles.text} mól}, {${moles.text} / ${least.text}} {= ${toDecimals(moles.value / least.value, 2).text}}`
      ),
      given.whole,
      `b) Mólmassi ${given.empirical} er ${empirical.text} g/mól. {${measured.text} / ${empirical.text}} {= ${toDecimals(measured.value / empirical.value, 2).text}}, svo sameindin er tvöföld reynsluformúlan: ${given.molecular}.`,
    ],
    checks: [
      { id: 'mol', text: 'Ég breytti grömmum í mól fyrir öll frumefnin.' },
      { id: 'minnsta', text: 'Ég deildi með lægstu mólatölunni.' },
      { id: 'halft', text: given.wholeCheck },
      { id: 'margfeldi', text: 'Ég deildi mældum mólmassa með mólmassa reynsluformúlunnar.' },
      { id: 'svar', text: 'Báðar formúlurnar eru á blaðinu og merktar.' },
    ],
  };
};

const SAMEIND: readonly PaperTask[] = [
  moleculeTask({
    id: 'sameind',
    name: 'Sýra',
    the: 'sýrunnar',
    percent: { C: 40.7, H: 5.1, O: 54.2 },
    measured: 118.1,
    whole:
      'Hlutfallið er {1 : 1,5 : 1}. Tölurnar þurfa að vera heilar, svo allar eru margfaldaðar með 2 og verða {2 : 3 : 2}. Reynsluformúlan er C₂H₃O₂.',
    empirical: 'C₂H₃O₂',
    molecular: 'C₄H₆O₄',
    wholeCheck: 'Ég námundaði ekki 1,5. Ég margfaldaði allar tölurnar með 2.',
  }),
  moleculeTask({
    id: 'sameind-2',
    name: 'Sýra',
    the: 'sýrunnar',
    percent: { C: 49.3, H: 6.9, O: 43.8 },
    measured: 146.1,
    whole:
      'Hlutfallið er {1,5 : 2,5 : 1}. Tölurnar þurfa að vera heilar, svo allar eru margfaldaðar með 2 og verða {3 : 5 : 2}. Reynsluformúlan er C₃H₅O₂.',
    empirical: 'C₃H₅O₂',
    molecular: 'C₆H₁₀O₄',
    wholeCheck: 'Ég námundaði ekki 1,5 og 2,5. Ég margfaldaði allar tölurnar með 2.',
  }),
  moleculeTask({
    id: 'sameind-3',
    name: 'Efni',
    the: 'efnisins',
    percent: { C: 55.8, H: 7, O: 37.2 },
    measured: 86.1,
    whole:
      'Tölurnar eru mjög nálægt heilum tölum, svo hlutfallið er {2 : 3 : 1}. Reynsluformúlan er C₂H₃O.',
    empirical: 'C₂H₃O',
    molecular: 'C₄H₆O₂',
    wholeCheck: 'Ég námundaði aðeins tölur sem eru mjög nálægt heilli tölu.',
  }),
];

// ------------------------------------------------------------ 3. find the error

const N = toDecimals(2.8, 2);
const O = toDecimals(8, 2);
const nMoles = toFigures(N.value / 14.01);
const oMoles = toFigures(O.value / 16);
const errorRatio = toDecimals(oMoles.value / nMoles.value, 2);

const VILLA: PaperTask = {
  id: 'villa',
  heading: 'Finndu villuna',
  task: [
    `Í oxíði af nitri eru ${N.text} g af N og ${O.text} g af O. Nemandi reiknar svona:`,
    `{N: ${N.text} / 14,01 = ${nMoles.text} mól}`,
    `{O: ${O.text} / 16,00 = ${oMoles.text} mól}`,
    `{O : N = ${oMoles.text} / ${nMoles.text} = ${errorRatio.text}}, um það bil 3. Formúlan er NO₃.`,
  ],
  parts: [
    'Hvar er villan? Útskýrðu hvers vegna skrefið er rangt.',
    'Hver er rétta reynsluformúlan?',
  ],
  solution: [
    'a) Mólin eru rétt reiknuð. Villan er í síðasta skrefinu, þegar 2,5 er námundað að 3. Talan 2,5 er ekki mæliskekkja frá heilli tölu. Hún þýðir að á móti hverjum 2 N eru 5 O.',
    'b) Báðar tölurnar eru margfaldaðar með 2: {N : O = 2 : 5}. Reynsluformúlan er N₂O₅.',
  ],
  checks: [
    { id: 'stadur', text: 'Ég benti á námundunina, ekki á útreikninginn á mólunum.' },
    { id: 'rok', text: 'Ég útskýrði hvers vegna ekki má námunda 2,5 að heilli tölu.' },
    { id: 'margfalda', text: 'Ég margfaldaði bæði N og O með 2.' },
    { id: 'svar', text: 'Rétta formúlan, N₂O₅, stendur á blaðinu.' },
  ],
};

const Fe = toDecimals(8.38, 2);
const ironO = toDecimals(3.2, 2);
const feMoles = toFigures(Fe.value / 55.85);
const ironOMoles = toFigures(ironO.value / 16);
const ironRatio = toDecimals(ironOMoles.value / feMoles.value, 2);

const VILLA_2: PaperTask = {
  id: 'villa-2',
  heading: VILLA.heading,
  task: [
    `Í oxíði af járni eru ${Fe.text} g af Fe og ${ironO.text} g af O. Nemandi reiknar svona:`,
    `{Fe: ${Fe.text} / 55,85 = ${feMoles.text} mól}`,
    `{O: ${ironO.text} / 16,00 = ${ironOMoles.text} mól}`,
    `{O : Fe = ${ironOMoles.text} / ${feMoles.text} = ${ironRatio.text}}, um það bil 1. Formúlan er FeO.`,
  ],
  parts: VILLA.parts,
  solution: [
    'a) Mólin eru rétt reiknuð. Villan er í síðasta skrefinu, þegar 1,33 er námundað að 1. Talan 1,33 er ekki mæliskekkja frá heilli tölu. Hún er 4/3 og þýðir að á móti hverjum 3 Fe eru 4 O.',
    'b) Báðar tölurnar eru margfaldaðar með 3: {Fe : O = 3 : 4}. Reynsluformúlan er Fe₃O₄.',
  ],
  checks: [
    VILLA.checks[0],
    { id: 'rok', text: 'Ég útskýrði hvers vegna ekki má námunda 1,33 að heilli tölu.' },
    { id: 'margfalda', text: 'Ég margfaldaði bæði Fe og O með 3.' },
    { id: 'svar', text: 'Rétta formúlan, Fe₃O₄, stendur á blaðinu.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [PROSENTUR, SAMEIND, [VILLA, VILLA_2]];
