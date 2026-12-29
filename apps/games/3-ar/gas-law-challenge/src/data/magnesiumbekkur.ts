/**
 * Magnesíumtilraunin: what the screen asks, in the order the class works through the
 * worksheet of "Tilraun 1 - Upprifjun með athugunum" (EFNA3JL05).
 *
 * Every number on the screen is worked out in `engine/magnesiumbekkur.ts`, and so is every
 * worked answer, every right equation and every slip a first verdict can name. A first
 * verdict says what is wrong with the student's own answer and never prints the answer; an
 * entry the screen cannot read, or one rounded too far to mark, is asked again without
 * spending a try.
 *
 * The screen uses the governed words and names the worksheet's once: magnesíum (magníum),
 * vermibreyting (hvarfavarmi) and megn sýra (óþynnt).
 *
 * Left out of the count, and listed for Siggi in the review queue: the worksheet's
 * questions answered in free words (what is seen, how the acid is neutralised, which ions
 * mark acidic and basic solutions). Their answers stand in the worked answers where they
 * are short.
 */
import { formatDecimal, parseFormula, parseStudentNumber } from '@shared/utils';
import {
  COARSE,
  RIGHT,
  ask,
  fixed,
  judgeAll,
  judgeTarget,
  share,
  wrong,
  type FactSheet,
  type Field,
  type Lab,
  type Prediction,
  type RunItem,
  type Target,
  type Typed,
  type Verdict,
} from '@shared/utils/labRun';

import {
  ACID,
  BURNING,
  DECIMALS,
  HYDROGEN_BURNING,
  IN_ACID,
  IN_ACID_NET,
  METAL,
  OXIDE,
  READINGS,
  WORKSHEET,
  acidLitres,
  acidMoles,
  acidPerMetal,
  acidUsed,
  ionMolar,
  ionMolarRaw,
  isBalanced,
  isReduced,
  longestCm,
  longestCmRaw,
  metalMolarMass,
  mostGrams,
  mostGramsRaw,
  mostMoles,
  stockMl,
  stockMlRaw,
  stripGrams,
  stripMoles,
  stripMolesRaw,
  tally,
  withCoefficients,
  written,
} from '../engine/magnesiumbekkur';

export {
  COMMA,
  UNREADABLE,
  choiceReason,
  type FactSheet,
  type Field,
  type Lab,
  type Option,
  type Prediction,
  type Printed,
  type Slip,
  type Typed,
  type Verdict,
} from '@shared/utils/labRun';

export const MAGNESIUMBEKKUR_TITLE = 'Magnesíumtilraunin';

// ------------------------------------------------------------------ printing

const d = formatDecimal;

/** Everything the screen prints, each worked out once. */
export const SHOWN = {
  molarMass: fixed(metalMolarMass(), DECIMALS.molarMass),
  acidMoles: fixed(acidMoles(), DECIMALS.acidMoles),
  mostMoles: fixed(mostMoles(), DECIMALS.mostMoles),
  mostGrams: fixed(mostGrams(), DECIMALS.mostGrams),
  longest: fixed(longestCm(), DECIMALS.cm),
  stripGrams: fixed(stripGrams(), DECIMALS.stripGrams),
  stripMoles: fixed(stripMoles(), DECIMALS.stripMoles),
  acidUsed: fixed(acidUsed(), DECIMALS.stripMoles),
  ionMolar: fixed(ionMolar(), DECIMALS.ionMolar),
  stockMl: fixed(stockMl(), DECIMALS.stockMl),
} as const;

const ACID_ML = d(WORKSHEET.acidMl, DECIMALS.ml);
const ACID_L = d(acidLitres(), 4);
const ACID_M = d(WORKSHEET.acidMolar, DECIMALS.molar);
const PER_CM = d(WORKSHEET.gramsPerCm, DECIMALS.gramsPerCm);
/** The piece the group cut, as the ruler shows it. */
export const SHOWN_STRIP = fixed(READINGS.stripCm, DECIMALS.cm);
const STRIP_CM = SHOWN_STRIP.text;
const STOCK_M = d(WORKSHEET.stockMolar, DECIMALS.molar);
const DILUTED_ML = String(WORKSHEET.dilutedMl);
const BURNT_CM = String(WORKSHEET.burntCm);
/** The mól of HCl each mól of Mg takes, as a whole number in a sentence. */
const PER_METAL = String(acidPerMetal());

// --------------------------------------------------------------------- types

export type ItemId =
  | 'bruni'
  | 'vermi'
  | 'oxun'
  | 'jafna'
  | 'lengd'
  | 'styrkur'
  | 'vetni'
  | 'vatn'
  | 'agnir'
  | 'thynning'
  | 'gerd';
export type LabId = 'brenna' | 'syra' | 'butur' | 'eldspyta';
/** The lines of the Mæliblað. */
export type LineId =
  'logi' | 'aska' | 'syra' | 'lengst' | 'butur' | 'ihvarf' | 'styrkur' | 'eldspyta' | 'thynning';

export type LabItem = RunItem<ItemId, LabId, LineId>;

// ---------------------------------------------------------------------- labs

export const LABS: Record<LabId, Lab> = {
  brenna: {
    actions: [
      `Klippa um ${BURNT_CM} cm af borðanum`,
      'Halda bútnum í logann',
      'Láta öskuna á úrgler',
    ],
    task: `Brenndu um ${BURNT_CM} cm af magnesíumborða (á vinnuseðlinum: magníumborði) í gasloga. Haltu á bútnum með töng.`,
    status: [
      null,
      'Búturinn er silfurgrár og gljáandi málmur. Hann er í tönginni.',
      'Búturinn brennur með mjög skæru, hvítu ljósi. Horfðu ekki beint í logann.',
      'Eftir er hvít aska, laus í sér eins og duft. Hún liggur á úrglerinu.',
    ],
  },
  syra: {
    actions: [`Mæla ${ACID_ML} mL af saltsýru í mæliglasi`, 'Hella sýrunni í tilraunaglas'],
    task: `Mældu ${ACID_ML} mL af ${ACID_M} M saltsýru og settu hana í tilraunaglas.`,
    status: [
      null,
      `Í mæliglasinu eru ${ACID_ML} mL af saltsýru.`,
      'Saltsýran er komin í tilraunaglasið.',
    ],
  },
  butur: {
    actions: [
      'Mæla bútinn með reglustiku',
      'Setja bútinn í sýruna',
      'Halda öðru tilraunaglasi á hvolfi yfir',
    ],
    task: `Klipptu um ${BURNT_CM} cm bút af borðanum, mældu hann og settu hann í sýruna. Safnaðu gasinu í annað tilraunaglas.`,
    status: [
      null,
      `Búturinn er ${STRIP_CM} cm.`,
      'Það freyðir kröftuglega um bútinn og glasið hitnar.',
      'Búturinn er horfinn og lausnin er tær og litlaus. Gasið er í efra glasinu.',
    ],
  },
  eldspyta: {
    actions: ['Bera logandi eldspýtu að opi glassins'],
    task: 'Prófaðu gasið: berðu logandi eldspýtu að opinu á glasinu sem gasið safnaðist í.',
    status: [null, 'Það heyrist hvellur og móða sest innan á glasið.'],
  },
};

// ----------------------------------------------------------------- equations

/** The three equations as they are written, each from the engine's own terms. */
export const EQUATION = {
  burning: written(BURNING),
  inAcid: written(IN_ACID),
  net: written(IN_ACID_NET),
  hydrogen: written(HYDROGEN_BURNING),
} as const;

/** Magnesium in acid before it is balanced: every coefficient one. */
const UNBALANCED = written(
  withCoefficients(
    IN_ACID,
    [...IN_ACID.left, ...IN_ACID.right].map(() => 1)
  )
);

/** One field for each substance of the equation, left side first. */
export const COEFFICIENT_FIELDS: Field[] = [...IN_ACID.left, ...IN_ACID.right].map((each, i) => ({
  key: `k${i}`,
  label: `Stuðull ${each.formula}`,
  unit: '',
}));

const ELEMENT_NAME: Record<string, string> = { Mg: 'Magnesíum', H: 'Vetni', Cl: 'Klór' };

const CHARGES_LOOK =
  'Magnesíum er í flokki 2 og myndar jónina Mg²⁺. Hvaða hleðslu fær súrefni og hver verður þá formúla oxíðsins?';
const COUNT_OXYGEN = 'Teldu súrefnisatómin hvorum megin við örina.';

// --------------------------------------------------------------------- items

export const items: LabItem[] = [
  {
    id: 'bruni',
    line: 'logi',
    lab: 'brenna',
    prompt: 'Hvaða efnajafna lýsir því sem gerðist í loganum?',
    options: [
      { id: 'peroxid', text: 'Mg(s) + O₂(g) → MgO₂(s)', correct: false, look: CHARGES_LOOK },
      { id: 'ostillt', text: 'Mg(s) + O₂(g) → MgO(s)', correct: false, look: COUNT_OXYGEN },
      { id: 'rett', text: EQUATION.burning, correct: true },
      { id: 'mg2o', text: '4Mg(s) + O₂(g) → 2Mg₂O(s)', correct: false, look: CHARGES_LOOK },
    ],
    answer: `Magnesíum er í flokki 2, hefur tvær gildisrafeindir og myndar jónina Mg²⁺. Súrefni myndar O²⁻, svo oxíðið er ${OXIDE}. Súrefni er tvíatóma, O₂, og því þarf tvö Mg-atóm á móti hverri O₂-sameind: ${EQUATION.burning}. Hvíta askan er magnesíumoxíð.`,
  },
  {
    id: 'vermi',
    line: 'logi',
    prompt:
      'ΔH er vermibreyting hvarfsins (á vinnuseðlinum: hvarfavarmi). Hvert er formerki hennar í brunanum?',
    options: [
      {
        id: 'plus',
        text: 'ΔH > 0, því það þurfti loga til að kveikja í magnesíuminu',
        correct: false,
        look: 'Loginn kom hvarfinu af stað. Hvað gerðist eftir að kviknaði í bútnum: tók hann til sín orku eða gaf hann hana frá sér?',
      },
      { id: 'minus', text: 'ΔH < 0, því hvarfið gefur frá sér varma og ljós', correct: true },
      {
        id: 'null',
        text: 'ΔH = 0, því orka hvorki eyðist né verður til',
        correct: false,
        look: 'Orkan varðveitist, en hún getur farið frá efnunum út í umhverfið. Hvað sást og fannst við logann?',
      },
    ],
    answer:
      'Hvarfið er útvermið: það gefur frá sér orku sem varma og skært ljós, svo ΔH < 0. Vermibreytingin er varminn sem hvarfið tekur til sín við stöðugan þrýsting og hér er hún neikvæð því varminn fer frá efnunum. Logann þurfti aðeins til að koma hvarfinu af stað.',
  },
  {
    id: 'oxun',
    line: 'logi',
    prompt:
      'Bruni er oxunar-afoxunarhvarf. Hvort efnið oxast og hvort afoxast þegar magnesíum brennur?',
    options: [
      { id: 'mg', text: 'Magnesíum oxast og súrefni afoxast', correct: true },
      {
        id: 'o',
        text: 'Súrefni oxast og magnesíum afoxast',
        correct: false,
        look: 'Efni sem oxast lætur frá sér rafeindir. Hvort atómið verður að jákvæðri jón?',
      },
      {
        id: 'eitt',
        text: 'Magnesíum oxast en ekkert afoxast',
        correct: false,
        look: 'Rafeindirnar sem eitt efni lætur frá sér fara til annars. Þegar eitt efni oxast afoxast því alltaf annað.',
      },
    ],
    answer:
      'Oxun er að láta frá sér rafeindir og afoxun að taka við þeim. Hvert Mg-atóm lætur frá sér tvær rafeindir og verður Mg²⁺, oxunartalan fer úr 0 í +2, svo magnesíum oxast. Hvert O-atóm tekur við tveimur og verður O²⁻, úr 0 í −2, svo súrefni afoxast.',
  },
  {
    id: 'jafna',
    prompt: `Nú fer magnesíum í saltsýru. Stilltu efnajöfnuna ${UNBALANCED}. Skrifaðu 1 þar sem stuðullinn er einn.`,
    fields: COEFFICIENT_FIELDS,
    answer: `${EQUATION.inAcid}. Hvorum megin eru þá ${tally(IN_ACID)
      .map(({ symbol, left }) => `${left} ${symbol}`)
      .join(', ')}. Magnesíumklóríð og vetnisgas myndast.`,
  },
  {
    id: 'lengd',
    line: 'lengst',
    lab: 'syra',
    prompt: `Hver cm af borðanum vegur ${PER_CM} g. Hve mörg grömm af magnesíum getur sýran í glasinu mest leyst upp og hve langur bútur er það?`,
    fields: [
      { key: 'm', label: 'Mesti massi Mg', unit: 'g' },
      { key: 'L', label: 'Lengsti bútur', unit: 'cm' },
    ],
    answer: `n(${ACID}) = ${ACID_L} L × ${ACID_M} M = ${SHOWN.acidMoles.text} mól. Hvert Mg-atóm þarf ${PER_METAL} ${ACID}, svo mest leysast ${SHOWN.acidMoles.text} / ${PER_METAL} = ${SHOWN.mostMoles.text} mól af ${METAL}. ${SHOWN.mostMoles.text} mól × ${SHOWN.molarMass.text} g/mól = ${SHOWN.mostGrams.text} g. ${SHOWN.mostGrams.text} g / ${PER_CM} g/cm = ${SHOWN.longest.text} cm.`,
  },
  {
    id: 'styrkur',
    line: 'styrkur',
    lab: 'butur',
    prompt: `Búturinn, ${STRIP_CM} cm, leystist allur upp. Hve mörg mól af magnesíum voru í honum og hver er mólstyrkur Mg²⁺ í lausninni?`,
    fields: [
      { key: 'n', label: 'Magnesíum í bútnum', unit: 'mól' },
      { key: 'c', label: '[Mg²⁺]', unit: 'M' },
    ],
    answer: `${STRIP_CM} cm × ${PER_CM} g/cm = ${SHOWN.stripGrams.text} g. ${SHOWN.stripGrams.text} g / ${SHOWN.molarMass.text} g/mól = ${SHOWN.stripMoles.text} mól. Hvert Mg-atóm verður að einni Mg²⁺-jón og rúmmál lausnarinnar er enn um ${ACID_ML} mL: ${SHOWN.stripMoles.text} mól / ${ACID_L} L = ${SHOWN.ionMolar.text} M. Búturinn notaði aðeins ${SHOWN.acidUsed.text} mól af ${SHOWN.acidMoles.text} mólum af ${ACID}, svo sýran var í umframmagni.`,
  },
  {
    id: 'vetni',
    line: 'ihvarf',
    prompt: 'Hvernig má sannreyna að gasið í glasinu sé vetni?',
    options: [
      {
        id: 'glod',
        text: 'Glóandi spýta blossar upp í gasinu',
        correct: false,
        look: 'Glóandi spýta blossar upp í gasi sem nærir bruna, eins og súrefni. Nærir vetni bruna?',
      },
      {
        id: 'slokknar',
        text: 'Logandi eldspýta slokknar hljóðlaust í gasinu',
        correct: false,
        look: 'Logi slokknar í gasi sem hvorki brennur né nærir bruna, eins og koldíoxíði. Á það við um vetni?',
      },
      { id: 'hvellur', text: 'Logandi eldspýta við opið gefur hvell', correct: true },
    ],
    answer:
      'Vetni brennur. Blandað lofti brennur það svo snöggt að það heyrist hvellur þegar logi er borinn að opinu.',
  },
  {
    id: 'vatn',
    line: 'eldspyta',
    lab: 'eldspyta',
    prompt:
      'Móðan í glasinu er efnið sem myndast þegar vetni brennur. Hvaða efnajafna lýsir brunanum?',
    options: [
      { id: 'rett', text: EQUATION.hydrogen, correct: true },
      {
        id: 'peroxid',
        text: 'H₂(g) + O₂(g) → H₂O₂(l)',
        correct: false,
        look: 'Móðan er efni sem þú þekkir vel og sest líka á kaldar rúður. Hver er formúla þess?',
      },
      { id: 'ostillt', text: 'H₂(g) + O₂(g) → H₂O(g)', correct: false, look: COUNT_OXYGEN },
    ],
    answer: `Þegar vetni brennur myndast vatn: ${EQUATION.hydrogen}. Vatnsgufan þéttist á köldu glerinu sem móða.`,
  },
  {
    id: 'agnir',
    line: 'syra',
    prompt: `Saltsýran er ${ACID_M} M. Hvaða efniseindir eru í henni, fyrir utan vatnssameindirnar?`,
    options: [
      {
        id: 'sameindir',
        text: `${ACID}-sameindir, ${ACID_M} mól í hverjum lítra`,
        correct: false,
        look: `${ACID} er sterk sýra. Hvað verður um sameindir sterkrar sýru í vatni?`,
      },
      {
        id: 'jonir',
        text: `H⁺- og Cl⁻-jónir, því ${ACID} klofnar að fullu í vatni`,
        correct: true,
      },
      {
        id: 'frumefni',
        text: `H₂- og Cl₂-sameindir, því ${ACID} klofnar í frumefnin sín`,
        correct: false,
        look: 'Sýra klofnar ekki í frumefnin sín í vatni. Hvað einkennir allar súrar lausnir?',
      },
    ],
    answer: `${ACID} er sterk sýra og klofnar að fullu í vatni, svo í lausninni eru H⁺- og Cl⁻-jónir og nær engar ${ACID}-sameindir. M stendur fyrir mól í hverjum lítra: í ${ACID_M} M saltsýru eru ${ACID_M} mól af H⁺ og ${ACID_M} mól af Cl⁻ í hverjum lítra.`,
  },
  {
    id: 'thynning',
    line: 'thynning',
    prompt: `Megn saltsýra (á vinnuseðlinum: óþynnt saltsýra) er ${STOCK_M} M. Hve marga mL af henni þarf í ${DILUTED_ML} mL af ${ACID_M} M saltsýru?`,
    fields: [{ key: 'V', label: 'Megn saltsýra', unit: 'mL' }],
    answer: `M₁V₁ = M₂V₂, svo V₁ = ${ACID_M} M × ${DILUTED_ML} mL / ${STOCK_M} M = ${SHOWN.stockMl.text} mL. Sýran er sett út í vatn, aldrei vatn út í megna sýru og svo er fyllt með vatni upp að ${DILUTED_ML} mL.`,
  },
  {
    id: 'gerd',
    line: 'ihvarf',
    prompt: 'Hvers konar hvarf er hvarf magnesíums og saltsýru?',
    options: [
      {
        id: 'syrubasa',
        text: 'Sýru-basa hvarf, því sýran eyðist',
        correct: false,
        look: 'Í sýru-basa hvarfi flyst H⁺ frá sýru til basa. Hvað verður um H⁺ hér: hvaða efni myndast úr því?',
      },
      {
        id: 'utfelling',
        text: 'Útfellingarhvarf, því nýtt efni myndast',
        correct: false,
        look: 'Í útfellingarhvarfi myndast torleyst fast efni úr jónum í lausn. Varð lausnin gruggug?',
      },
      {
        id: 'redox',
        text: 'Oxunar-afoxunarhvarf, því rafeindir flytjast frá Mg til H⁺',
        correct: true,
      },
    ],
    answer: `Mg-atómið lætur frá sér tvær rafeindir og oxast í Mg²⁺. H⁺-jónirnar taka við þeim og afoxast í H₂: ${EQUATION.net}. Cl⁻ tekur ekki þátt og er meðjón. Magnesíum stendur á undan vetni í virkniröð málma, svo það er vetnislosandi málmur.`,
  },
];

/** Where each item stands in the run. */
export const AT = Object.fromEntries(items.map((item, i) => [item.id, i])) as Record<
  ItemId,
  number
>;

// --------------------------------------------------------- what stands beside

const atomsIn = (formula: string): string =>
  parseFormula(formula)
    .map(({ symbol, count }) => `${count} ${symbol}`)
    .join(', ');

const ACID_ROW: [string, string] = ['Saltsýra í glasinu', `${ACID_ML} mL af ${ACID_M} M`];
const RIBBON_ROW: [string, string] = ['Magnesíumborðinn', `${PER_CM} g í hverjum cm`];
const MOLAR_ROW: [string, string] = [`M(${METAL})`, `${SHOWN.molarMass.text} g/mól`];

export const FACTS: Partial<Record<ItemId, FactSheet>> = {
  jafna: {
    caption: 'Atóm í hverri formúlu',
    rows: [...IN_ACID.left, ...IN_ACID.right].map((each) => [each.formula, atomsIn(each.formula)]),
  },
  lengd: {
    caption: 'Gögn',
    rows: [ACID_ROW, RIBBON_ROW, MOLAR_ROW],
    note: EQUATION.inAcid,
  },
  styrkur: {
    caption: 'Gögn',
    rows: [['Búturinn', `${STRIP_CM} cm`], RIBBON_ROW, MOLAR_ROW, ['Lausnin', `${ACID_ML} mL`]],
  },
  agnir: {
    caption: 'Saltsýran',
    rows: [
      ['Formúla', `${ACID}(aq)`],
      ['Mólstyrkur', `${ACID_M} M`],
    ],
  },
  thynning: {
    caption: 'Þynning, M₁V₁ = M₂V₂',
    rows: [
      ['Megn sýra, M₁', `${STOCK_M} M`],
      ['Þynnt sýra, M₂', `${ACID_M} M`],
      ['Rúmmál þynntu sýrunnar, V₂', `${DILUTED_ML} mL`],
    ],
  },
  gerd: {
    caption: 'Efniseindirnar',
    rows: [
      ['Fyrir hvarfið', 'Mg(s), H⁺(aq), Cl⁻(aq)'],
      ['Eftir hvarfið', 'Mg²⁺(aq), Cl⁻(aq), H₂(g)'],
    ],
  },
};

/** What each drawing shows, read out in its place. */
export const PICTURE = {
  ribbon: 'Rúlla af magnesíumborða, töng og Bunsen brennari.',
  held: 'Bútur af magnesíumborða í töng við Bunsen brennara.',
  burning: 'Búturinn brennur í tönginni með skæru, hvítu ljósi.',
  ash: 'Hvít aska á úrgleri.',
  ashWater: 'Hvít aska á úrgleri með vatnsdropum. Askan liggur óuppleyst í vatninu.',
  tubeEmpty: 'Tómt tilraunaglas og tómt mæliglas.',
  cylinder: `Mæliglas með ${ACID_ML} mL af saltsýru við hlið tóms tilraunaglass.`,
  tubeAcid: 'Tilraunaglas með saltsýru.',
  ruler: `Tilraunaglas með saltsýru. Við hlið þess liggur bútur af magnesíumborða við reglustiku: ${STRIP_CM} cm.`,
  fizz: 'Búturinn er í sýrunni og loftbólur stíga upp frá honum.',
  collected:
    'Tær lausn í tilraunaglasinu og enginn bútur. Annað tilraunaglas er á hvolfi yfir því.',
  match: 'Logandi eldspýta við opið á glasinu sem gasið safnaðist í. Móða er innan á glerinu.',
} as const;

/** The lines of the Mæliblað, in the worksheet's order, each with what it holds once written. */
export const RECORD: { key: LineId; label: string; value: string }[] = [
  { key: 'logi', label: 'Magnesíum í loga', value: 'Skært hvítt ljós, hvít aska' },
  { key: 'aska', label: 'Askan í vatni', value: 'Að mestu óuppleyst' },
  { key: 'syra', label: 'Saltsýra í glasinu (mL)', value: ACID_ML },
  { key: 'lengst', label: 'Lengsti bútur sem leysist (cm)', value: SHOWN.longest.text },
  { key: 'butur', label: 'Búturinn okkar (cm)', value: STRIP_CM },
  { key: 'ihvarf', label: 'Magnesíum í saltsýru', value: 'Freyðir, búturinn hverfur' },
  { key: 'styrkur', label: '[Mg²⁺] í lausninni (M)', value: SHOWN.ionMolar.text },
  { key: 'eldspyta', label: 'Logandi eldspýta við gasið', value: 'Hvellur og móða' },
  { key: 'thynning', label: `Megn sýra í ${DILUTED_ML} mL (mL)`, value: SHOWN.stockMl.text },
];

// ---------------------------------------------------------------- prediction

export const PREDICTION: Prediction = {
  id: 'aska',
  before: AT.oxun,
  setup:
    'Hvíta askan, magnesíumoxíð, liggur á úrglerinu. Nú eru settir nokkrir dropar af vatni á hana.',
  question: 'Hvað verður um öskuna í vatninu?',
  options: [
    { id: 'leysist', label: 'Hún leysist öll upp og vatnið verður tært' },
    { id: 'eftir', label: 'Hún liggur að mestu óuppleyst í vatninu' },
    { id: 'freydir', label: 'Hún freyðir og gas myndast' },
  ],
  outcome: 'eftir',
  seen: 'Askan liggur áfram í dropunum sem hvítt grugg.',
  explanation:
    'Magnesíumoxíð er torleyst í vatni. Það örlitla sem leysist upp hvarfast við vatnið og myndar magnesíumhýdroxíð, Mg(OH)₂, svo vatnið verður aðeins basískt.',
};

/** Counted items and the prediction, for the bar's position. */
export const STEPS = items.length + 1;

// -------------------------------------------------------------------- judges

/** How far from the worked value a typed number may be, as a share of it. */
export const TOLERANCE = {
  grams: 0.02,
  cm: 0.02,
  moles: 0.02,
  molar: 0.02,
  ml: 0.01,
} as const;

const ML_AS_LITRES = 'Rúmmálið var notað í mL. Mólstyrkur er mól í hverjum lítra.';
const SAME_COUNT = 'Hvert Mg-atóm verður að einni Mg²⁺-jón, svo mólin eru jafnmörg.';

export const TARGETS = {
  m: {
    raw: mostGramsRaw(),
    printed: SHOWN.mostGrams,
    accepts: share(mostGramsRaw(), SHOWN.mostGrams, TOLERANCE.grams),
    coarse: `${COARSE} Skráðu massann með tveimur markverðum stöfum.`,
    slips: [
      {
        value: acidMoles() * metalMolarMass(),
        text: `Þú reiknaðir eins og hvert Mg-atóm þyrfti eitt ${ACID}. Skoðaðu stuðlana í efnajöfnunni.`,
      },
      {
        value: acidMoles() * acidPerMetal() * metalMolarMass(),
        text: `Þú margfaldaðir mólin af ${ACID} með stuðlinum. Af hvoru efninu þarf fleiri mól?`,
      },
      {
        value: (WORKSHEET.acidMolar * WORKSHEET.acidMl * metalMolarMass()) / acidPerMetal(),
        text: ML_AS_LITRES,
      },
      { value: mostMoles(), text: 'Þetta eru mólin af magnesíum. Hér er spurt um grömm.' },
      {
        value: acidMoles(),
        text: `Þetta eru mólin af ${ACID} í glasinu. Hér er spurt um grömm af magnesíum.`,
      },
    ],
    general: `Finndu fyrst mólin af ${ACID} í glasinu. Stuðlarnir í efnajöfnunni segja hve mörg mól af ${METAL} þau leysa upp.`,
  },
  L: {
    raw: longestCmRaw(),
    printed: SHOWN.longest,
    accepts: share(longestCmRaw(), SHOWN.longest, TOLERANCE.cm),
    coarse: `${COARSE} Skráðu lengdina með einum aukastaf.`,
    slips: [
      {
        value: mostGrams() * WORKSHEET.gramsPerCm,
        text: 'Þú margfaldaðir. Skoðaðu einingarnar: hvaða aðgerð á g og g/cm gefur cm?',
      },
      {
        value: WORKSHEET.gramsPerCm / mostGrams(),
        text: 'Þú deildir í öfuga átt. Skoðaðu einingarnar: hvaða aðgerð á g og g/cm gefur cm?',
      },
      { value: mostGrams(), text: 'Þetta er massinn í grömmum. Hér er spurt um lengd.' },
    ],
    general: 'Deildu massanum með massa hvers cm af borðanum.',
  },
  n: {
    raw: stripMolesRaw(),
    printed: SHOWN.stripMoles,
    accepts: share(stripMolesRaw(), SHOWN.stripMoles, TOLERANCE.moles),
    coarse: `${COARSE} Skráðu mólin með tveimur markverðum stöfum.`,
    slips: [
      { value: stripGrams(), text: 'Þetta er massi bútsins í grömmum. Hér er spurt um mól.' },
      {
        value: stripGrams() * metalMolarMass(),
        text: 'Þú margfaldaðir með mólmassanum. Skoðaðu einingarnar: hvaða aðgerð á g og g/mól gefur mól?',
      },
      {
        value: READINGS.stripCm / metalMolarMass(),
        text: 'Þú notaðir lengdina sem massa. Finndu fyrst massa bútsins úr lengdinni.',
      },
      {
        value: mostMoles(),
        text: 'Þetta eru mólin sem sýran gæti mest leyst upp. Búturinn ykkar er styttri en það.',
      },
    ],
    general: 'Finndu fyrst massa bútsins úr lengdinni og deildu svo með mólmassa magnesíums.',
  },
  c: {
    raw: ionMolarRaw(),
    printed: SHOWN.ionMolar,
    accepts: share(ionMolarRaw(), SHOWN.ionMolar, TOLERANCE.molar),
    coarse: `${COARSE} Skráðu mólstyrkinn með tveimur aukastöfum.`,
    slips: [
      { value: stripMoles() / WORKSHEET.acidMl, text: ML_AS_LITRES },
      {
        value: stripMoles() * acidLitres(),
        text: 'Þú margfaldaðir. Mólstyrkur er mól deilt með lítrum.',
      },
      {
        value: WORKSHEET.acidMolar,
        text: 'Þetta er styrkur saltsýrunnar. Hér er spurt um Mg²⁺-jónirnar sem komu úr bútnum.',
      },
      {
        value: mostMoles() / acidLitres(),
        text: 'Þú notaðir mólin sem sýran gæti mest leyst upp. Notaðu mólin í bútnum ykkar.',
      },
      {
        value: stripMoles(),
        text: 'Þetta eru mólin. Deildu þeim með rúmmáli lausnarinnar í lítrum.',
      },
      { value: ionMolarRaw() / acidPerMetal(), text: SAME_COUNT },
      { value: ionMolarRaw() * acidPerMetal(), text: SAME_COUNT },
    ],
    general: 'Mólstyrkur er mól af Mg²⁺ deilt með rúmmáli lausnarinnar í lítrum.',
  },
  V: {
    raw: stockMlRaw(),
    printed: SHOWN.stockMl,
    accepts: share(stockMlRaw(), SHOWN.stockMl, TOLERANCE.ml),
    coarse: `${COARSE} Skráðu rúmmálið í heilum mL.`,
    slips: [
      {
        value: (WORKSHEET.stockMolar * WORKSHEET.dilutedMl) / WORKSHEET.acidMolar,
        text: `Þú deildir í öfuga átt. Megna sýran hefur meiri styrk, svo það þarf minna af henni en ${DILUTED_ML} mL.`,
      },
      {
        value: WORKSHEET.dilutedMl - stockMlRaw(),
        text: 'Þetta er vatnið sem bætist við. Hér er spurt um megnu sýruna.',
      },
      { value: stockMlRaw() / 1000, text: 'Þetta er rúmmálið í lítrum. Hér er spurt um mL.' },
      {
        value: WORKSHEET.dilutedMl / WORKSHEET.stockMolar,
        text: 'Það vantar styrk þynntu sýrunnar í útreikninginn.',
      },
    ],
    general: 'Mólin af HCl eru jafnmörg fyrir og eftir þynninguna: M₁V₁ = M₂V₂. Einangraðu V₁.',
  },
} satisfies Record<string, Target>;

export type FieldKey = keyof typeof TARGETS;

/** The verdict on one typed number. */
export const judgeField = (key: FieldKey, entry: string): Verdict =>
  judgeTarget(TARGETS[key], entry);

export const WHOLE_COEFFICIENTS =
  'Stuðlar eru heilar tölur, 1 eða hærri. Skrifaðu heila tölu í hvern reit.';
export const NOT_REDUCED =
  'Atómin standast á, en stuðlarnir eru ekki í lægstu heilu tölum. Þú getur deilt þeim öllum með sömu tölu.';
export const NOT_BALANCED = 'Atómin standast ekki á.';

/**
 * The verdict on the coefficients of magnesium in acid. An entry that is no whole number
 * of one or more is asked again; otherwise the verdict names the atoms that do not add up
 * in the student's own equation, and never the coefficients.
 */
export function judgeEquation(typed: Typed): Verdict {
  const values = COEFFICIENT_FIELDS.map((field) => parseStudentNumber(typed[field.key] ?? ''));
  if (values.some((value) => !Number.isInteger(value) || value < 1)) {
    return ask(WHOLE_COEFFICIENTS);
  }
  const attempt = withCoefficients(IN_ACID, values);
  if (isBalanced(attempt)) return isReduced(attempt) ? RIGHT : wrong(NOT_REDUCED);
  const off = tally(attempt)
    .filter(({ left, right }) => left !== right)
    .map(
      ({ symbol, left, right }) =>
        `${ELEMENT_NAME[symbol] ?? symbol}: ${left} vinstra megin en ${right} hægra megin.`
    );
  return wrong([NOT_BALANCED, ...off].join(' '));
}

/** The verdict on a typed item: right when every field is. */
export function judge(item: LabItem, typed: Typed): Verdict {
  if (!item.fields) throw new Error(`${item.id} is not a typed item`);
  if (item.id === 'jafna') return judgeEquation(typed);
  return judgeAll(
    item.fields.map((field) => judgeField(field.key as FieldKey, typed[field.key] ?? ''))
  );
}

// ---------------------------------------------------------------- the result

export const RESULT_NOTE = 'Spáin telst ekki með.';
/** What the group found, on the result screen. */
export const RESULT_LINE = `Búturinn, ${STRIP_CM} cm, leystist allur upp í ${ACID_ML} mL af ${ACID_M} M saltsýru, sem getur mest leyst upp ${SHOWN.longest.text} cm. Styrkur Mg²⁺ í lausninni varð ${SHOWN.ionMolar.text} M.`;
/** The questions of the worksheet the screen leaves to the lesson. */
export const RESULT_REST =
  'Í tímanum ræðið þið líka hvernig saltsýra er hlutleyst og hvaða jónir einkenna súrar og basískar lausnir.';
