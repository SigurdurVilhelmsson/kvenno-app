import { molarMass, toDecimals, toFigures, type PaperTask } from '@shared/components/PaperTasks';
import { atomsOf } from '@shared/utils/labNumbers';

/**
 * The three tasks of Leystu á blaði (`@shared/components/PaperTasks`). The numbers are this
 * game's own, and each step is worked out from the numbers printed before it. Never take a task
 * or a number from a class test, which is confidential.
 */

// ----------------------------------------------------- 1. a formula to percents

const NITRATE = molarMass('Ca(NO₃)₂');
/** Each element's mass in one mole, and its share. */
export const SHARES = atomsOf('Ca(NO₃)₂').map(({ symbol, count, mass }) => {
  const grams = toDecimals(count * mass, 2);
  return {
    symbol,
    count,
    mass: toDecimals(mass, 2).text,
    grams,
    percent: toDecimals((grams.value / NITRATE.value) * 100, 1),
  };
});

const PROSENTUR: PaperTask = {
  id: 'prosentur',
  heading: 'Frá formúlu að massaprósentum',
  task: [
    'Kalsíumnítrat, Ca(NO₃)₂, er notað í áburð. Reiknaðu massaprósentu hvers frumefnis í því og athugaðu svarið þitt.',
  ],
  solution: [
    'Svigatalan 2 gildir um allt í sviganum, svo í formúlunni eru 1 Ca, 2 N og 6 O.',
    ...SHARES.map(
      ({ symbol, count, mass, grams, percent }) =>
        `${symbol}: {${count} × ${mass} g = ${grams.text} g}, {${grams.text} / ${NITRATE.text} × 100%} {= ${percent.text}%}`
    ),
    `Mólmassinn er summan af grömmunum: {${NITRATE.text} g/mól}.`,
    `Athugun: {${SHARES.map(({ percent }) => percent.text).join(' + ')}} {= ${
      toDecimals(
        SHARES.reduce((sum, { percent }) => sum + percent.value, 0),
        1
      ).text
    }%}`,
  ],
  checks: [
    { id: 'svigi', text: 'Ég taldi 2 N og 6 O, því talan 2 gildir um allan svigann.' },
    { id: 'molmassi', text: 'Útreikningurinn á mólmassanum sést.' },
    { id: 'skref', text: 'Deilingin sést fyrir hvert frumefni.' },
    { id: 'summa', text: 'Ég lagði prósenturnar saman og fékk um 100%.' },
  ],
};

// --------------------------------------------- 2. percents to a molecular formula

/** Measured shares of a compound of formula C₄H₆O₄, in 100 g. */
const MEASURED = [
  { symbol: 'C', grams: toDecimals(40.7, 1), mass: '12,01', per: 12.01 },
  { symbol: 'H', grams: toDecimals(5.1, 1), mass: '1,008', per: 1.008 },
  { symbol: 'O', grams: toDecimals(54.2, 1), mass: '16,00', per: 16 },
];
const MOLES = MEASURED.map((row) => ({ ...row, moles: toFigures(row.grams.value / row.per) }));
const least = Math.min(...MOLES.map(({ moles }) => moles.value));
export const RATIOS = MOLES.map((row) => ({
  ...row,
  ratio: toDecimals(row.moles.value / least, 2),
}));
const leastText = MOLES.find(({ moles }) => moles.value === least)!.moles.text;
const EMPIRICAL = molarMass('C₂H₃O₂');
const MEASURED_MASS = '118,1';

const SAMEIND: PaperTask = {
  id: 'sameind',
  heading: 'Frá prósentum að sameindaformúlu',
  task: [
    `Sýra er ${MEASURED.map(({ symbol, grams }) => `{${grams.text}% ${symbol}}`).join(', ')} að massa. Mólmassi hennar mælist ${MEASURED_MASS} g/mól.`,
  ],
  parts: ['Finndu reynsluformúlu sýrunnar.', 'Finndu sameindaformúlu hennar.'],
  solution: [
    'a) Í 100 g af sýrunni eru jafn mörg grömm og prósenturnar segja.',
    ...RATIOS.map(
      ({ symbol, grams, mass, moles, ratio }) =>
        `${symbol}: {${grams.text} g / ${mass} g/mól} {= ${moles.text} mól}, {${moles.text} / ${leastText}} {= ${ratio.text}}`
    ),
    'Hlutfallið er {1 : 1,5 : 1}. Tölurnar þurfa að vera heilar, svo allar eru margfaldaðar með 2 og verða {2 : 3 : 2}. Reynsluformúlan er C₂H₃O₂.',
    `b) Mólmassi C₂H₃O₂ er ${EMPIRICAL.text} g/mól. {${MEASURED_MASS} / ${EMPIRICAL.text}} {= ${toDecimals(118.1 / EMPIRICAL.value, 2).text}}, svo sameindin er tvöföld reynsluformúlan: C₄H₆O₄.`,
  ],
  checks: [
    { id: 'mol', text: 'Ég breytti grömmum í mól fyrir öll frumefnin.' },
    { id: 'minnsta', text: 'Ég deildi með lægstu mólatölunni.' },
    { id: 'halft', text: 'Ég námundaði ekki 1,5. Ég margfaldaði allar tölurnar með 2.' },
    { id: 'margfeldi', text: 'Ég deildi mældum mólmassa með mólmassa reynsluformúlunnar.' },
    { id: 'svar', text: 'Báðar formúlurnar eru á blaðinu og merktar.' },
  ],
};

// ------------------------------------------------------------ 3. find the error

const N = toDecimals(2.8, 2);
const O = toDecimals(8, 2);
const nMoles = toFigures(N.value / 14.01);
const oMoles = toFigures(O.value / 16);
export const errorRatio = toDecimals(oMoles.value / nMoles.value, 2);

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

export const PAPER_TASKS: readonly PaperTask[] = [PROSENTUR, SAMEIND, VILLA];
