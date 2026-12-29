/**
 * Ediksýrutilraunin: what the screen asks, in the order of the class's worksheet "Títrun
 * ediksýru með NaOH" (Tilraun 4 of EFNA3JL05). The group makes its own NaOH solution,
 * titrates 25,00 mL of an ediksýrulausn of unknown strength with a litvísir, titrates a
 * second sample with a pH-mælir, and reads the jafngildispunktur and pKₐ off its curve.
 *
 * Every number on the screen is worked out in `utils/ediksyrubekkur.ts`, and every pH there
 * is the game's own `calculateWeakStrongPH`. A first verdict says what is wrong with the
 * student's own answer and never prints the answer; an entry the screen cannot read, or one
 * rounded too far to mark, is asked again without spending a try. How flat the curve stays
 * is predicted before it is seen, and the prediction is not counted.
 *
 * The screen uses the governed words and names the worksheet's once: strikið (að marki),
 * fenólþalín (fenólþalein), stuðpúði (buffersvæði) and samoka basi (tilsvarandi basi).
 *
 * Two answers are read off the curve, so each is right anywhere between the two readings
 * that bracket it. The Mæliblað then records the middle of the steepest stretch, and the
 * steps after it say so and work from that number.
 */
import { WATER } from '@shared/components/Shaded';
import { PKW } from '@shared/data/appendix-d';
import { formatDecimal, formatScientific, parseStudentNumber } from '@shared/utils';
import {
  COARSE,
  COMMA,
  RIGHT,
  SLIP_TOLERANCE,
  UNREADABLE,
  ask,
  fixed,
  judgeTarget,
  near,
  same,
  share,
  shifted,
  wrong,
  type FactSheet,
  type Lab,
  type Prediction,
  type Printed,
  type RunItem,
  type Target,
  type Typed,
  type Verdict,
} from '@shared/utils/labRun';

import {
  ACID,
  BASE,
  DECIMALS,
  HYDROGEN_DECIMALS,
  MOLE_DECIMALS,
  READINGS,
  WORKSHEET,
  acidByIndicator,
  acidByIndicatorRaw,
  acidByMeter,
  acidByMeterRaw,
  allSplitPH,
  aroundHalf,
  baseMolar,
  baseMolarMass,
  baseMolarRaw,
  baseMolesIn,
  buretteEndMl,
  curveKa,
  curvePKa,
  deviation,
  deviationOverIndicator,
  deviationRaw,
  equationText,
  equivalenceMl,
  equivalenceMlRaw,
  halfMl,
  jumpMiddlePH,
  lastCoarseMl,
  meterTable,
  neededGrams,
  neededGramsRaw,
  neededMoles,
  pastJumpMl,
  reading,
  rounded,
  startHydrogen,
  startShare,
  steepest,
  usedMl,
  weighedMoles,
  type MeterReading,
} from '../utils/ediksyrubekkur';
import { indicators } from './indicators';

export {
  COMMA,
  UNREADABLE,
  type FactSheet,
  type Lab,
  type Prediction,
  type Typed,
  type Verdict,
} from '@shared/utils/labRun';

export const EDIKSYRUBEKKUR_TITLE = 'Ediksýrutilraunin';

// ------------------------------------------------------------------ printing

const d = formatDecimal;
const ML_PER_L = 1000;

/** The decimals a worked answer prints these with. They are not lines of the Mæliblað. */
const WORKED = { neededMoles: 3, weighedMoles: 4, litres: 5, flaskLitres: 3, share: 1 } as const;

/** Everything the screen prints, each worked out once. */
export const SHOWN = {
  molarMass: fixed(baseMolarMass(), DECIMALS.molarMass),
  neededMoles: fixed(neededMoles(), WORKED.neededMoles),
  neededGrams: fixed(neededGrams(), DECIMALS.grams),
  weighedGrams: fixed(READINGS.weighedGrams, DECIMALS.grams),
  weighedMoles: fixed(weighedMoles(), WORKED.weighedMoles),
  baseMolar: fixed(baseMolar(), DECIMALS.baseMolar),
  start: fixed(READINGS.buretteStartMl, DECIMALS.ml),
  end: fixed(buretteEndMl(), DECIMALS.ml),
  used: fixed(usedMl(), DECIMALS.ml),
  usedMoles: fixed(baseMolesIn(usedMl()), MOLE_DECIMALS),
  acidByIndicator: fixed(acidByIndicator(), DECIMALS.acidMolar),
  startPH: fixed(reading(0), DECIMALS.pH),
  equivalence: fixed(equivalenceMl(), DECIMALS.ml),
  meterMoles: fixed(baseMolesIn(equivalenceMl()), MOLE_DECIMALS),
  acidByMeter: fixed(acidByMeter(), DECIMALS.acidMolar),
  deviation: fixed(deviation(), DECIMALS.percent),
  half: fixed(halfMl(), DECIMALS.stepMl),
  pKa: fixed(curvePKa(), DECIMALS.pH),
} as const;

const FLASK_ML = String(WORKSHEET.flaskMl);
const FLASK_L = d(WORKSHEET.flaskMl / ML_PER_L, WORKED.flaskLitres);
const TARGET_M = d(WORKSHEET.targetMolar, DECIMALS.targetMolar);
const SAMPLE_ML = d(WORKSHEET.sampleMl, DECIMALS.ml);
const SAMPLE_L = d(WORKSHEET.sampleMl / ML_PER_L, WORKED.litres);
const USED_L = d(usedMl() / ML_PER_L, WORKED.litres);
const EQUIVALENCE_L = d(equivalenceMl() / ML_PER_L, WORKED.litres);
const COARSE_STEP = d(WORKSHEET.coarseStepMl, DECIMALS.stepMl);
const FINE_STEP = d(WORKSHEET.fineStepMl, DECIMALS.stepMl);
const WINDOW_ML = String(WORKSHEET.windowMl);
const READING_ML = d(WORKSHEET.readingMl, DECIMALS.ml);
const SHELF_M = d(READINGS.acidMolar, DECIMALS.acidMolar);

/** A pH meter reading at a volume, as the screen prints it. */
const pHText = (ml: number): string => d(reading(ml), DECIMALS.pH);
/** A volume of the second titration, as the table prints it. */
export const stopText = (ml: number): string => d(ml, DECIMALS.stepMl);

const INDICATOR = indicators.find((indicator) => indicator.id === WORKSHEET.indicator);
if (!INDICATOR) throw new Error(`The game has no litvísir ${WORKSHEET.indicator}`);
/** The litvísir's name in a sentence. */
const LITVISIR = INDICATOR.name.toLowerCase();

const JUMP = steepest();
const HALF = aroundHalf();
const LAST_COARSE = lastCoarseMl();
const TABLE = meterTable();
const LAST_ML = TABLE[TABLE.length - 1].ml;

// --------------------------------------------------------------------- types

export type ItemId =
  | 'naoh'
  | 'styrkur'
  | 'notad'
  | 'syra1'
  | 'upphaf'
  | 'jafngildi'
  | 'syra2'
  | 'fravik'
  | 'halft'
  | 'pka'
  | 'basisk';
export type LabId = 'lausn' | 'litvisir' | 'byrja' | 'titra';
/** The lines of the Mæliblað. */
export type LineId =
  | 'tharf'
  | 'vigtad'
  | 'styrkur'
  | 'byrjun'
  | 'lok'
  | 'notad'
  | 'syra1'
  | 'upphaf'
  | 'jafngildi'
  | 'syra2'
  | 'fravik'
  | 'pka';
export type PredictionId = 'ferill';

export type LabItem = RunItem<ItemId, LabId, LineId>;

// ---------------------------------------------------------------------- labs

export const LABS: Record<LabId, Lab> = {
  lausn: {
    actions: [`Vigta ${BASE} á plastbakka`, `Leysa ${BASE} upp og fylla að strikinu`],
    task: `Búðu til ${BASE}-lausnina: vigtaðu ${BASE} á plastbakka, leystu það upp í ${FLASK_ML} mL mæliflösku og fylltu að strikinu (á vinnuseðlinum: að marki) með afjónuðu vatni.`,
    status: [
      null,
      `Vogin sýnir ${SHOWN.weighedGrams.text} g af ${BASE}. Það er ekki nákvæmlega ${SHOWN.neededGrams.text} g.`,
      `${BASE} er uppleyst og mæliflaskan er full að strikinu: ${FLASK_ML} mL af lausn.`,
    ],
  },
  litvisir: {
    actions: [
      'Skola og fylla búrettuna',
      'Mæla sýruna með belgpípettu',
      'Títra þar til liturinn helst',
    ],
    task: `Títraðu ${SAMPLE_ML} mL af ediksýrulausninni með ${BASE}-lausninni. Litvísirinn er ${LITVISIR} (á vinnuseðlinum: fenólþalein).`,
    status: [
      null,
      `Búrettan er skoluð með ${BASE}-lausninni og fyllt. Yfirborð vökvans er bogið og lesið er af lægsta hluta þess, botni skálarinnar: ${SHOWN.start.text} mL.`,
      `Í keiluflöskunni eru ${SAMPLE_ML} mL af ediksýrulausn og 2 til 3 dropar af ${LITVISIR}i. Lausnin er litlaus.`,
      `Bleikur litur helst í lausninni þótt flöskunni sé snúið. Búrettan sýnir ${SHOWN.end.text} mL.`,
    ],
  },
  byrja: {
    actions: ['Mæla nýtt sýni í bikarglas', 'Setja pH-mælinn í lausnina'],
    task: `Nú er títrað aftur, með pH-mæli í stað litvísis. Mældu ${SAMPLE_ML} mL af ediksýrulausninni í bikarglas og settu pH-mælinn í lausnina.`,
    status: [
      null,
      `Í bikarglasinu eru ${SAMPLE_ML} mL af ediksýrulausn og enginn litvísir.`,
      `pH-mælirinn sýnir ${SHOWN.startPH.text}.`,
    ],
  },
  titra: {
    actions: [`Bæta við ${FINE_STEP} mL í einu`, `Títra ${WINDOW_ML} mL fram yfir stökkið`],
    task: `Nú er bráðum komið jafnmikið af ${BASE} og þurfti í fyrri títruninni. Bættu við ${FINE_STEP} mL í einu og haltu síðan áfram ${WINDOW_ML} mL fram yfir jafngildispunktinn.`,
    status: [
      null,
      'Á einum stað tekur pH stökk. Eftir það hækkar það hægt á ný.',
      `Mælingunum lýkur við ${stopText(LAST_ML)} mL og ferillinn er teiknaður.`,
    ],
  },
};

// --------------------------------------------------------------------- items

export const items: LabItem[] = [
  {
    id: 'naoh',
    line: 'tharf',
    prompt: `Í tilraunina þarf ${FLASK_ML} mL af ${TARGET_M} M ${BASE}-lausn. Hve mörg grömm af ${BASE} þarf að vigta?`,
    fields: [{ key: 'naoh', label: `Massi ${BASE}`, unit: 'g' }],
    answer: `n = ${TARGET_M} M × ${FLASK_L} L = ${SHOWN.neededMoles.text} mól. ${SHOWN.neededMoles.text} mól × ${SHOWN.molarMass.text} g/mól = ${SHOWN.neededGrams.text} g. Sjaldnast tekst að vigta nákvæmlega þann massa og þess vegna er styrkurinn næst reiknaður út frá því sem vogin sýnir.`,
  },
  {
    id: 'styrkur',
    line: 'styrkur',
    lab: 'lausn',
    prompt: `Vogin sýndi ${SHOWN.weighedGrams.text} g af ${BASE} og lausnin er ${FLASK_ML} mL. Hver er nákvæmur styrkur ${BASE}-lausnarinnar?`,
    fields: [{ key: 'styrkur', label: `Styrkur ${BASE}`, unit: 'M' }],
    answer: `n = ${SHOWN.weighedGrams.text} g ÷ ${SHOWN.molarMass.text} g/mól = ${SHOWN.weighedMoles.text} mól. C = ${SHOWN.weighedMoles.text} mól ÷ ${FLASK_L} L = ${SHOWN.baseMolar.text} M.`,
  },
  {
    id: 'notad',
    line: 'notad',
    lab: 'litvisir',
    prompt: `Bleiki liturinn hélst þegar búrettan sýndi ${SHOWN.end.text} mL. Hún byrjaði í ${SHOWN.start.text} mL. Hve mikið af ${BASE}-lausninni var notað?`,
    fields: [{ key: 'notad', label: `Notað ${BASE}`, unit: 'mL' }],
    answer: `${SHOWN.end.text} mL − ${SHOWN.start.text} mL = ${SHOWN.used.text} mL. Búrettan er sjaldnast fyllt nákvæmlega að núllinu, svo báðir aflestrarnir eru skráðir.`,
  },
  {
    id: 'syra1',
    line: 'syra1',
    prompt: 'Hver er mólstyrkur ediksýrunnar samkvæmt títruninni með litvísi?',
    fields: [{ key: 'syra1', label: `[${ACID}]`, unit: 'M' }],
    answer: `Eitt mól af ${BASE} hlutleysir eitt mól af ediksýru. n(${BASE}) = ${SHOWN.baseMolar.text} M × ${USED_L} L = ${SHOWN.usedMoles.text} mól og jafnmörg mól af ${ACID} voru í sýninu. C = ${SHOWN.usedMoles.text} mól ÷ ${SAMPLE_L} L = ${SHOWN.acidByIndicator.text} M.`,
  },
  {
    id: 'upphaf',
    line: 'upphaf',
    lab: 'byrja',
    prompt: `pH-mælirinn sýnir ${SHOWN.startPH.text} áður en nokkru ${BASE} er bætt við. Hvaða eindir úr sýrunni eru í lausninni?`,
    options: [
      {
        id: 'jonir',
        text: 'Aðeins H⁺- og CH₃COO⁻-jónir',
        correct: false,
        look: `Ef hver einasta sameind hefði gefið frá sér H⁺ væri pH um ${d(allSplitPH(), 1)}. Mælirinn sýnir ${SHOWN.startPH.text}.`,
      },
      {
        id: 'sameindir',
        text: `Aðeins ${ACID}-sameindir`,
        correct: false,
        look: `Lausnin er súr, pH ${SHOWN.startPH.text}. Hvaðan kemur þá H⁺?`,
      },
      {
        id: 'badar',
        text: `Mest ${ACID}-sameindir og svolítið af H⁺ og CH₃COO⁻`,
        correct: true,
      },
    ],
    answer: `Ediksýra er veik sýra. pH ${SHOWN.startPH.text} gefur [H⁺] = 10^(−${SHOWN.startPH.text}) = ${d(startHydrogen(), HYDROGEN_DECIMALS)} M, sem er aðeins um ${d(startShare(), WORKED.share)} % af ${SHOWN.acidByIndicator.text} M. Hitt er enn ${ACID}-sameindir. Þetta er punktur A á ferlinum á vinnuseðlinum.`,
  },
  {
    id: 'jafngildi',
    line: 'jafngildi',
    lab: 'titra',
    prompt: `Lestu af ferlinum og töflunni: við hvaða rúmmál af ${BASE} er jafngildispunkturinn?`,
    fields: [{ key: 'jafngildi', label: `Rúmmál ${BASE}`, unit: 'mL' }],
    answer: `pH hækkar mest á milli ${stopText(JUMP.from.ml)} mL (pH ${d(JUMP.from.pH, DECIMALS.pH)}) og ${stopText(JUMP.to.ml)} mL (pH ${d(JUMP.to.pH, DECIMALS.pH)}). Jafngildispunkturinn er þar sem ferillinn er brattastur, mitt á milli þeirra: ${SHOWN.equivalence.text} mL. Sú tala er skráð á mæliblaðið.`,
  },
  {
    id: 'syra2',
    line: 'syra2',
    prompt: `Jafngildispunkturinn er skráður við ${SHOWN.equivalence.text} mL á mæliblaðinu. Hver er mólstyrkur ediksýrunnar samkvæmt títruninni með pH-mæli?`,
    fields: [{ key: 'syra2', label: `[${ACID}]`, unit: 'M' }],
    answer: `n(${BASE}) = ${SHOWN.baseMolar.text} M × ${EQUIVALENCE_L} L = ${SHOWN.meterMoles.text} mól. C = ${SHOWN.meterMoles.text} mól ÷ ${SAMPLE_L} L = ${SHOWN.acidByMeter.text} M.`,
  },
  {
    id: 'fravik',
    line: 'fravik',
    prompt: `Aðferðirnar tvær gáfu ${SHOWN.acidByIndicator.text} M og ${SHOWN.acidByMeter.text} M. Hve miklu munar á þeim, í prósentum af öðru gildinu?`,
    fields: [{ key: 'fravik', label: 'Frávik', unit: '%' }],
    answer: `(${SHOWN.acidByIndicator.text} − ${SHOWN.acidByMeter.text}) ÷ ${SHOWN.acidByMeter.text} × 100 % = ${SHOWN.deviation.text} %. Sama tala fæst þótt deilt sé með hinu gildinu. Búrettan er lesin með ${READING_ML} mL nákvæmni, en mælingarnar á ferlinum eru ${FINE_STEP} mL hver frá annarri, svo jafngildispunkturinn af ferlinum er óvissari.`,
  },
  {
    id: 'halft',
    prompt: `Hvar á ferlinum er jafnmikið af ${ACID} og CH₃COO⁻ í lausninni?`,
    options: [
      {
        id: 'upphaf',
        text: `Í upphafi, áður en ${BASE} er bætt við`,
        correct: false,
        look: `Í upphafi var nær öll sýran enn ${ACID}-sameindir. Hvað þarf að gerast til að meira verði til af CH₃COO⁻?`,
      },
      {
        id: 'halft',
        text: `Þegar helmingurinn er kominn af því ${BASE} sem þarf til að ná jafngildispunkti`,
        correct: true,
      },
      {
        id: 'jafngildi',
        text: 'Í jafngildispunktinum',
        correct: false,
        look: `Í jafngildispunktinum hefur ${BASE} hvarfast við alla sýruna. Hve mikið er þá eftir af ${ACID}?`,
      },
    ],
    answer: `Hvert mól af ${BASE} breytir einu móli af ${ACID} í CH₃COO⁻. Þegar helmingurinn er kominn af því ${BASE} sem þarf til að ná jafngildispunkti, ${SHOWN.equivalence.text} mL ÷ 2 = ${SHOWN.half.text} mL, er helmingur sýrunnar orðinn að CH₃COO⁻ og [${ACID}] = [CH₃COO⁻]. Þetta er hálfjafngildispunkturinn.`,
  },
  {
    id: 'pka',
    line: 'pka',
    prompt: `Lestu pH af ferlinum í hálfjafngildispunktinum, við ${SHOWN.half.text} mL.`,
    fields: [{ key: 'pka', label: `pH við ${SHOWN.half.text} mL`, unit: '' }],
    answer: `Mælirinn sýndi ${d(HALF.from.pH, DECIMALS.pH)} við ${stopText(HALF.from.ml)} mL og ${d(HALF.to.pH, DECIMALS.pH)} við ${stopText(HALF.to.ml)} mL, svo við ${SHOWN.half.text} mL er pH um ${SHOWN.pKa.text}. Þar er [${ACID}] = [CH₃COO⁻] og þá er pH = pKₐ. Sýrufasti ediksýru er því Kₐ = 10^(−${SHOWN.pKa.text}) = ${formatScientific(curveKa())} og taflan yfir sýrufasta gefur sama gildi.`,
  },
  {
    id: 'basisk',
    prompt: `Mitt í stökkinu er pH um ${d(jumpMiddlePH(), 1)}, ekki 7. Hvers vegna er lausnin basísk í jafngildispunktinum?`,
    options: [
      {
        id: 'asetat',
        text: 'Asetatjónin, CH₃COO⁻, er veikur basi og tekur H⁺ frá vatni',
        correct: true,
      },
      {
        id: 'umfram',
        text: `${BASE} er sterkur basi, svo svolítið af því er eftir í lausninni`,
        correct: false,
        look: `Í jafngildispunktinum eru mólin af ${BASE} jafnmörg og mólin af sýrunni voru, svo ekkert ${BASE} er umfram. Hvaða eind er þá komin í stað sýrunnar?`,
      },
      {
        id: 'litvisir',
        text: 'Litvísirinn gerir lausnina basíska',
        correct: false,
        look: 'Í seinni títruninni var enginn litvísir í lausninni og pH tók samt stökk upp fyrir 7. Hvaða eind er í lausninni þegar öll sýran hefur hvarfast?',
      },
    ],
    answer: `Í jafngildispunktinum er öll sýran orðin að asetatjónum. Asetatjónin er samoka basi ediksýru (á vinnuseðlinum: tilsvarandi basi) og tekur H⁺ frá vatni: CH₃COO⁻(aq) + H₂O(l) ⇌ ${ACID}(aq) + OH⁻(aq). Þess vegna er pH yfir 7 í jafngildispunktinum þegar veik sýra er títruð með sterkum basa. Þetta er punktur C á ferlinum á vinnuseðlinum.`,
  },
];

/** Where each item stands in the run. */
export const AT = Object.fromEntries(items.map((item, i) => [item.id, i])) as Record<
  ItemId,
  number
>;

// --------------------------------------------------------- what stands beside

const EQUATION = equationText();

export const FACTS: Partial<Record<ItemId, FactSheet>> = {
  naoh: {
    caption: 'Gögn',
    rows: [
      ['Mæliflaska', `${FLASK_ML} mL`],
      ['Styrkur sem stefnt er að', `${TARGET_M} M`],
      [`M(${BASE})`, `${SHOWN.molarMass.text} g/mól`],
    ],
  },
  styrkur: {
    caption: 'Gögn',
    rows: [
      [`${BASE} á voginni`, `${SHOWN.weighedGrams.text} g`],
      [`M(${BASE})`, `${SHOWN.molarMass.text} g/mól`],
      ['Mæliflaska', `${FLASK_ML} mL`],
    ],
  },
  syra1: {
    caption: 'Gögn',
    rows: [
      [`${BASE}-lausnin`, `${SHOWN.baseMolar.text} M`],
      [`Notað ${BASE}`, `${SHOWN.used.text} mL`],
      ['Sýnið', `${SAMPLE_ML} mL`],
    ],
    note: EQUATION,
  },
  syra2: {
    caption: 'Gögn',
    rows: [
      [`${BASE}-lausnin`, `${SHOWN.baseMolar.text} M`],
      ['Jafngildispunktur', `${SHOWN.equivalence.text} mL`],
      ['Sýnið', `${SAMPLE_ML} mL`],
    ],
    note: EQUATION,
  },
  fravik: {
    caption: 'Gögn',
    rows: [
      ['Með litvísi', `${SHOWN.acidByIndicator.text} M`],
      ['Með pH-mæli', `${SHOWN.acidByMeter.text} M`],
    ],
  },
};

/** What each drawing shows, read out in its place. */
export const PICTURE = {
  flaskEmpty: `Tóm ${FLASK_ML} mL mæliflaska.`,
  buretteEmpty: 'Tóm búretta á standi. Undir henni er tóm keiluflaska.',
  buretteFilled: `Búrettan er full af ${BASE}-lausn og sýnir ${SHOWN.start.text} mL. Keiluflaskan undir henni er tóm.`,
  buretteSample: `Búrettan sýnir ${SHOWN.start.text} mL. Í keiluflöskunni undir henni er litlaus lausn.`,
  burettePink: `Búrettan sýnir ${SHOWN.end.text} mL. Lausnin í keiluflöskunni er bleik.`,
  meterEmpty: 'Tómt bikarglas. pH-mælirinn liggur við hlið þess.',
  meterSample: 'Bikarglas með litlausri lausn. pH-mælirinn er ekki kominn í hana.',
  meterReading: `Bikarglas með litlausri lausn. pH-mælirinn í henni sýnir ${SHOWN.startPH.text}.`,
} as const;

/** The solutions' own colours: NaOH and the acid are colourless, the litvísir turns pink. */
export const LIQUID = { clear: WATER, turned: INDICATOR.colorBasic } as const;

// ------------------------------------------------------------------ the curve

/** The chart's axes: what each is called and how far it runs. */
export const CHART = {
  xLabel: `mL af ${BASE}`,
  yLabel: 'pH',
  maxMl: Math.ceil(LAST_ML),
  maxPH: PKW,
  xStep: 5,
  yStep: 2,
} as const;

/** The words of the small table beside the curve. */
export const STRIP = { caption: 'Úr töflu hópsins', ml: `mL ${BASE}`, pH: 'pH' } as const;

/** Where a line is drawn down the chart: nowhere, or at a volume already on the Mæliblað. */
export const MARKS = { half: halfMl(), equivalence: equivalenceMl() } as const;

/** How far the curve is drawn at each stage of the second titration, in mL. */
export const CURVE_TO = {
  /** Before the prediction: the start and the first two additions. */
  first: 2 * WORKSHEET.coarseStepMl,
  /** After it: every coarse step. */
  flat: LAST_COARSE,
  /** After the fine steps have passed the jump. */
  jump: pastJumpMl(),
  all: LAST_ML,
} as const;

/** The readings taken up to a volume. */
export const curveUpTo = (ml: number): MeterReading[] =>
  TABLE.filter((entry) => entry.ml <= ml + 1e-9);

const between = (low: number, high: number): MeterReading[] =>
  TABLE.filter((entry) => entry.ml >= low - 1e-9 && entry.ml <= high + 1e-9);

/** The rows of the group's table that stand beside the curve where a value is read off it. */
export const STRIPS = {
  jafngildi: between(JUMP.from.ml - WORKSHEET.coarseStepMl, JUMP.to.ml + WORKSHEET.coarseStepMl),
  pka: between(HALF.from.ml - WORKSHEET.coarseStepMl, HALF.to.ml + WORKSHEET.coarseStepMl),
} as const;

/** The curve read out: how far it is drawn and where it stands there. */
export function curveLabel(upTo: number): string {
  const last = curveUpTo(upTo).at(-1);
  if (!last) throw new Error(`No reading at or before ${upTo} mL`);
  return `Títrunarferill: pH á lóðrétta ásnum og mL af ${BASE} á þeim lárétta. Mælingarnar ná að ${stopText(last.ml)} mL, þar sem pH er ${d(last.pH, DECIMALS.pH)}.`;
}

/** The lines of the Mæliblað, in the worksheet's order, each with what it holds once written. */
export const RECORD: { key: LineId; label: string; value: string }[] = [
  { key: 'tharf', label: `${BASE} sem þarf (g)`, value: SHOWN.neededGrams.text },
  { key: 'vigtad', label: `${BASE} vigtað (g)`, value: SHOWN.weighedGrams.text },
  { key: 'styrkur', label: `Nákvæmur styrkur ${BASE} (M)`, value: SHOWN.baseMolar.text },
  { key: 'byrjun', label: 'Búretta í upphafi (mL)', value: SHOWN.start.text },
  { key: 'lok', label: 'Búretta í lokin (mL)', value: SHOWN.end.text },
  { key: 'notad', label: `Notað ${BASE} (mL)`, value: SHOWN.used.text },
  { key: 'syra1', label: `[${ACID}] með litvísi (M)`, value: SHOWN.acidByIndicator.text },
  { key: 'upphaf', label: `pH við 0 mL af ${BASE}`, value: SHOWN.startPH.text },
  { key: 'jafngildi', label: 'Jafngildispunktur af ferli (mL)', value: SHOWN.equivalence.text },
  { key: 'syra2', label: `[${ACID}] með pH-mæli (M)`, value: SHOWN.acidByMeter.text },
  { key: 'fravik', label: 'Frávik milli aðferða (%)', value: SHOWN.deviation.text },
  { key: 'pka', label: 'pKₐ af ferli', value: SHOWN.pKa.text },
];

// --------------------------------------------------------------- predictions

/** The two pH values the prediction's options are cut at. */
const BANDS = { low: 6, high: 8 } as const;

function bandOf(pH: number): string {
  if (pH < BANDS.low) return 'undir';
  return pH <= BANDS.high ? 'milli' : 'yfir';
}

export const PREDICTIONS: Prediction[] = [
  {
    id: 'ferill',
    before: AT.jafngildi,
    setup: `${BASE} er bætt við, ${COARSE_STEP} mL í einu. Fyrsti millilítrinn færir pH úr ${SHOWN.startPH.text} í ${pHText(WORKSHEET.coarseStepMl)} og sá næsti í ${pHText(2 * WORKSHEET.coarseStepMl)}.`,
    question: `Hvar spáir þú að pH verði þegar ${stopText(LAST_COARSE)} mL eru komnir í?`,
    options: [
      { id: 'undir', label: `Undir ${BANDS.low}` },
      { id: 'milli', label: `Á milli ${BANDS.low} og ${BANDS.high}` },
      { id: 'yfir', label: `Yfir ${BANDS.high}` },
    ],
    outcome: bandOf(reading(LAST_COARSE)),
    seen: `Eftir ${stopText(LAST_COARSE)} mL sýnir mælirinn ${pHText(LAST_COARSE)}. Ferillinn er nærri flatur.`,
    explanation: `Þessi kafli er stuðpúðasvæðið (á vinnuseðlinum: buffersvæði): lausnin er stuðpúði. ${BASE} breytir ${ACID} í CH₃COO⁻ og meðan nóg er af báðum breytist pH lítið. Þetta er kafli B á ferlinum á vinnuseðlinum.`,
  },
];

/** Counted items and the prediction, for the bar's position. */
export const STEPS = items.length + PREDICTIONS.length;

// -------------------------------------------------------------------- judges

/** How far from the worked value a typed number may be, as a share of it. */
export const TOLERANCE = {
  grams: 0.02,
  baseMolar: 0.005,
  /** Tight, since the two methods differ by less than half a percent. */
  acidMolar: 0.002,
  percent: 0.05,
} as const;

const ML_AS_LITRES = 'Rúmmálið var notað í mL. Mólstyrkur er mól í hverjum lítra.';
const MIXED_UNITS =
  'Annað rúmmálið var notað í mL og hitt í L. Hafðu bæði rúmmálin í sömu einingu.';
const MOLES_NOT_GRAMS = `Þetta eru mólin af ${BASE}. Hér er spurt um grömm.`;
const DIVIDED =
  'Þú deildir með mólmassanum. Skoðaðu einingarnar: hvaða aðgerð á mól og g/mól gefur g?';
const THIRD_FIGURE =
  'Þetta er nærri lagi, en þriðji markverði stafurinn er ekki réttur. Reiknaðu með öllum stöfunum og námundaðu aðeins í lokin.';
const THREE_FIGURES = `${COARSE} Aðferðirnar tvær eru bornar saman á eftir, svo skráðu styrkinn með þremur markverðum stöfum.`;
const ACID_GENERAL = `Finndu mólin af ${BASE} úr styrk lausnarinnar og rúmmálinu. Efnajafnan segir hve mörg mól af sýru þau hlutleysa.`;

/**
 * Right within a share of the worked value, but not when it is that value with its last
 * figure dropped: the screen then asks for the figure, since the two methods are told
 * apart by it.
 */
const toLastFigure =
  (raw: number, printed: Printed, tolerance: number) =>
  (value: number): boolean =>
    share(raw, printed, tolerance)(value) &&
    Math.abs(value - rounded(raw, printed.decimals - 1)) > 1e-9;

/** The slips of working out the acid's concentration from a volume of the NaOH solution. */
const acidSlips = (raw: number, ml: number) => [
  {
    value: (WORKSHEET.targetMolar * ml) / WORKSHEET.sampleMl,
    text: `Þú notaðir ${TARGET_M} M. Nákvæmur styrkur ${BASE}-lausnarinnar er á mæliblaðinu.`,
  },
  {
    value: (baseMolar() * WORKSHEET.sampleMl) / ml,
    text: `Þú deildir með rúmmáli ${BASE}-lausnarinnar. Í hvaða rúmmáli voru mólin af sýrunni?`,
  },
  {
    value: baseMolesIn(ml),
    text: 'Þetta eru mólin af ediksýru í sýninu. Hér er spurt um mólstyrk.',
  },
  { value: raw * ML_PER_L, text: MIXED_UNITS },
  { value: raw / ML_PER_L, text: MIXED_UNITS },
  { value: raw, text: THIRD_FIGURE },
];

export const TARGETS = {
  naoh: {
    raw: neededGramsRaw(),
    printed: SHOWN.neededGrams,
    accepts: share(neededGramsRaw(), SHOWN.neededGrams, TOLERANCE.grams),
    coarse: `${COARSE} Skráðu massann með tveimur aukastöfum.`,
    slips: [
      { value: neededGramsRaw() * ML_PER_L, text: ML_AS_LITRES },
      { value: neededMoles(), text: MOLES_NOT_GRAMS },
      { value: neededMoles() / baseMolarMass(), text: DIVIDED },
      {
        value: WORKSHEET.targetMolar * baseMolarMass(),
        text: `Þetta er massinn í heilum lítra. Lausnin er ${FLASK_ML} mL.`,
      },
    ],
    general: `Finndu fyrst mólin af ${BASE} úr rúmmáli og mólstyrk lausnarinnar og margfaldaðu þau með mólmassanum.`,
  },
  styrkur: {
    raw: baseMolarRaw(),
    printed: SHOWN.baseMolar,
    accepts: share(baseMolarRaw(), SHOWN.baseMolar, TOLERANCE.baseMolar),
    coarse: `${COARSE} Skráðu styrkinn með þremur markverðum stöfum.`,
    slips: [
      {
        value: weighedMoles(),
        text: `Þetta eru mólin af ${BASE} sem voru vigtuð. Hér er spurt um mólstyrk lausnarinnar.`,
      },
      { value: baseMolarRaw() / ML_PER_L, text: ML_AS_LITRES },
      {
        value: READINGS.weighedGrams,
        text: 'Þetta er massinn á voginni. Hér er spurt um mólstyrk lausnarinnar.',
      },
      {
        value: READINGS.weighedGrams / (WORKSHEET.flaskMl / ML_PER_L),
        text: 'Þetta eru grömm í hverjum lítra. Mólstyrkur er mól í hverjum lítra.',
      },
    ],
    general: 'Finndu mólin sem voru vigtuð og deildu þeim með rúmmáli lausnarinnar í lítrum.',
  },
  notad: {
    raw: usedMl(),
    printed: SHOWN.used,
    accepts: (value: number) => same(value, SHOWN.used),
    coarse: `${COARSE} Búrettan er lesin með tveimur aukastöfum.`,
    slips: [
      {
        value: buretteEndMl(),
        text: 'Þetta er aflesturinn í lokin. Búrettan stóð ekki í 0,00 mL þegar títrunin hófst.',
      },
      {
        value: buretteEndMl() + READINGS.buretteStartMl,
        text: 'Þetta er summa aflestranna tveggja. Hve mikið rann úr búrettunni á milli þeirra?',
      },
    ],
    general: 'Skoðaðu aflestrana tvo á mæliblaðinu. Hve mikið rann úr búrettunni á milli þeirra?',
  },
  syra1: {
    raw: acidByIndicatorRaw(),
    printed: SHOWN.acidByIndicator,
    accepts: toLastFigure(acidByIndicatorRaw(), SHOWN.acidByIndicator, TOLERANCE.acidMolar),
    coarse: THREE_FIGURES,
    slips: [
      {
        value: (baseMolar() * buretteEndMl()) / WORKSHEET.sampleMl,
        text: 'Þú notaðir aflesturinn í lokin. Rúmmálið sem var notað er á mæliblaðinu.',
      },
      ...acidSlips(acidByIndicatorRaw(), usedMl()),
    ],
    general: ACID_GENERAL,
  },
  syra2: {
    raw: acidByMeterRaw(),
    printed: SHOWN.acidByMeter,
    accepts: toLastFigure(acidByMeterRaw(), SHOWN.acidByMeter, TOLERANCE.acidMolar),
    coarse: THREE_FIGURES,
    slips: acidSlips(acidByMeterRaw(), equivalenceMl()),
    general: ACID_GENERAL,
  },
  fravik: {
    raw: deviationRaw(),
    printed: SHOWN.deviation,
    accepts: (value: number) =>
      near(value, deviationRaw(), TOLERANCE.percent) ||
      near(value, deviationOverIndicator(), TOLERANCE.percent) ||
      same(value, SHOWN.deviation),
    coarse: `${COARSE} Skráðu frávikið með einum aukastaf.`,
    slips: [
      {
        value: Math.abs(acidByIndicator() - acidByMeter()),
        text: 'Þetta er munurinn á styrknum, í M. Hve mörg prósent er hann af öðru gildinu?',
      },
      {
        value: deviationRaw() / 100,
        text: 'Þetta er hlutfallið sem tugabrot. Prósent eru hundraðshlutar.',
      },
      {
        value: (acidByMeter() / acidByIndicator()) * 100,
        text: 'Þetta er annað gildið sem hlutfall af hinu. Hér er spurt um muninn á þeim.',
      },
      {
        value: (acidByIndicator() / acidByMeter()) * 100,
        text: 'Þetta er annað gildið sem hlutfall af hinu. Hér er spurt um muninn á þeim.',
      },
    ],
    general:
      'Finndu muninn á gildunum tveimur og reiknaðu hve mörg prósent hann er af öðru þeirra.',
  },
} satisfies Record<string, Target>;

export type TargetKey = keyof typeof TARGETS;

/** A value read off the curve: right anywhere between the two readings that bracket it. */
interface Read {
  low: number;
  high: number;
  /** The worked value, for an entry with its comma in the wrong place. */
  raw: number;
  /** A reading from the other axis, and what the screen says of one. */
  otherAxis: { low: number; high: number; text: string };
  general: string;
}

const EDGE = 1e-9;
const within = (value: number, low: number, high: number): boolean =>
  value >= low - EDGE && value <= high + EDGE;

export const READS = {
  jafngildi: {
    low: JUMP.from.ml,
    high: JUMP.to.ml,
    raw: equivalenceMlRaw(),
    otherAxis: {
      low: JUMP.from.pH,
      high: JUMP.to.pH,
      text: 'Þetta lítur út eins og pH-gildi. Hér er spurt um rúmmálið á lárétta ásnum.',
    },
    general:
      'Jafngildispunkturinn er þar sem ferillinn er brattastur. Finndu þær tvær mælingar í röð þar sem pH hækkar mest.',
  },
  pka: {
    low: HALF.from.pH,
    high: HALF.to.pH,
    raw: curvePKa(),
    otherAxis: {
      low: HALF.from.ml,
      high: HALF.to.ml,
      text: 'Þetta er rúmmálið. Hér er spurt um pH-gildið á lóðrétta ásnum við það rúmmál.',
    },
    general: `Finndu ${SHOWN.half.text} mL á lárétta ásnum og lestu pH af mælingunum beggja vegna við það.`,
  },
} satisfies Record<string, Read>;

export type ReadKey = keyof typeof READS;

/** The verdict on a value read off the curve. */
export function judgeRead(key: ReadKey, entry: string): Verdict {
  const read: Read = READS[key];
  const value = parseStudentNumber(entry);
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  if (within(value, read.low, read.high)) return RIGHT;
  if (within(value, read.otherAxis.low, read.otherAxis.high)) return wrong(read.otherAxis.text);
  if (shifted(value, read.raw, SLIP_TOLERANCE)) return wrong(COMMA);
  return wrong(read.general);
}

const FIRST_TITRATION =
  'Þetta er styrkurinn úr fyrri títruninni. Notaðu rúmmálið sem var lesið af ferlinum.';

/** The verdict on one typed number. */
export function judgeField(key: string, entry: string): Verdict {
  if (key in READS) return judgeRead(key as ReadKey, entry);
  if (!(key in TARGETS)) throw new Error(`Nothing is typed for ${key}`);
  if (key === 'syra2' && same(parseStudentNumber(entry), SHOWN.acidByIndicator)) {
    return wrong(FIRST_TITRATION);
  }
  return judgeTarget(TARGETS[key as TargetKey], entry);
}

/** The verdict on a typed item. Each has one field. */
export function judge(item: LabItem, typed: Typed): Verdict {
  if (!item.fields) throw new Error(`${item.id} is not a typed item`);
  const [field] = item.fields;
  return judgeField(field.key, typed[field.key] ?? '');
}

// ---------------------------------------------------------------- the result

export const RESULT_NOTE = 'Spáin telst ekki með.';
/** How the two methods did against the acid on the shelf, on the result screen. */
export const RESULT_LINE = `Ediksýrulausnin á hillunni var ${SHELF_M} M. Títrunin með litvísi gaf ${SHOWN.acidByIndicator.text} M og títrunin með pH-mæli ${SHOWN.acidByMeter.text} M, svo báðar aðferðirnar voru innan við hálft prósent frá réttu gildi.`;
/** What the worksheet asks beyond the screen. */
export const RESULT_REST =
  'Á vinnuseðlinum er líka spurt hvers vegna ekki þarf litvísi þegar pH-mælir er notaður og hvaða eindir eru í lausninni á milli punktanna og eftir jafngildispunktinn.';
