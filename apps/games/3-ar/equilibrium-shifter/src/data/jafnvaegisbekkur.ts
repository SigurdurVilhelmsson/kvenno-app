/**
 * Jafnvægistilraunin: what the screen asks, in the order of the class's worksheet
 * "Jafnvægi í efnahvörfum" (Tilraun 2 of EFNA3JL05), a demonstration in which the teacher
 * shifts Fe³⁺(aq) + SCN⁻(aq) ⇌ FeSCN²⁺(aq) in five tilraunaglös.
 *
 * Every number on the screen is worked out in `engine/jafnvaegisbekkur.ts`. A first verdict
 * says what is wrong with the student's own answer and never prints the answer; an entry
 * the screen cannot read, or one rounded too far to mark, is asked again without spending a
 * try. What happens in each of glasses 2 to 5 is predicted before it is seen, and no
 * prediction is counted.
 *
 * The screen uses the governed words and names the worksheet's once: hliðrun jafnvægis
 * (breyting á jafnvægisstöðu) and kristalvatn (kristallavatn).
 *
 * The worksheet opens on three sums, the grams of each salt. Two are asked and the third,
 * the silver salt, stands in the second one's worked answer. After the first the screen
 * says that so little cannot be weighed, so the teacher dilutes a stronger solution
 * (Siggi, 2026-12-24).
 */
import { formatDecimal } from '@shared/utils';
import { MOLAR_MASS_DECIMALS } from '@shared/utils/labNumbers';
import {
  COARSE,
  fixed,
  judgeAll,
  judgeTarget,
  share,
  type FactSheet,
  type Lab,
  type Prediction,
  type RunItem,
  type Target,
  type Typed,
  type Verdict,
} from '@shared/utils/labRun';

import {
  DECIMALS,
  EQUATION,
  GLASSES,
  SALT,
  WATERS,
  WORKSHEET,
  forwardIsExothermic,
  ironGrams,
  ironGramsDry,
  ironGramsRaw,
  ironMoles,
  litres,
  molarMass,
  silverGrams,
  silverMoles,
  thiocyanateGrams,
  thiocyanateGramsRaw,
  thiocyanateMoles,
  type Shade,
} from '../engine/jafnvaegisbekkur';

export {
  COMMA,
  UNREADABLE,
  choiceReason,
  type FactSheet,
  type Lab,
  type Prediction,
  type Typed,
  type Verdict,
} from '@shared/utils/labRun';

export const JAFNVAEGISBEKKUR_TITLE = 'Jafnvægistilraunin';

// ------------------------------------------------------------------ printing

const d = formatDecimal;

/** Everything the screen prints, each worked out once. */
export const SHOWN = {
  thiocyanateMolarMass: fixed(molarMass.thiocyanate(), MOLAR_MASS_DECIMALS),
  ironMolarMass: fixed(molarMass.iron(), MOLAR_MASS_DECIMALS),
  ironDryMolarMass: fixed(molarMass.ironDry(), MOLAR_MASS_DECIMALS),
  silverMolarMass: fixed(molarMass.silver(), MOLAR_MASS_DECIMALS),
  thiocyanateMoles: fixed(thiocyanateMoles(), DECIMALS.thiocyanateMoles),
  ironMoles: fixed(ironMoles(), DECIMALS.ironMoles),
  silverMoles: fixed(silverMoles(), DECIMALS.silverMoles),
  thiocyanateGrams: fixed(thiocyanateGrams(), DECIMALS.thiocyanateGrams),
  ironGrams: fixed(ironGrams(), DECIMALS.ironGrams),
  silverGrams: fixed(silverGrams(), DECIMALS.silverGrams),
} as const;

const VOLUME_ML = String(WORKSHEET.volumeMl);
const VOLUME_L = d(litres(), DECIMALS.litres);
const KSCN_M = d(WORKSHEET.thiocyanateMolar, DECIMALS.thiocyanateMolar);
const IRON_M = d(WORKSHEET.ironMolar, DECIMALS.ironMolar);
const SILVER_M = d(WORKSHEET.silverMolar, DECIMALS.silverMolar);
const IRON_DROPS = String(WORKSHEET.ironDrops);
const SILVER_DROPS = String(WORKSHEET.silverDrops);
const BATH = String(WORKSHEET.bathCelsius);

// --------------------------------------------------------------------- types

export type ItemId = 'kscn' | 'jarn' | 'jonir' | 'raud' | 'q' | 'fall' | 'silfur' | 'vermi';
export type LabId = 'lausn' | 'blanda' | 'geymt';
/** The lines of the Mæliblað. */
export type LineId =
  'kscn' | 'jarn' | 'blanda' | 'glas1' | 'glas2' | 'glas3' | 'geymt' | 'glas4' | 'glas5';
export type PredictionId = 'glas2' | 'glas3' | 'glas4' | 'glas5';

export type LabItem = RunItem<ItemId, LabId, LineId>;

// ------------------------------------------------------------- what is seen

/** A solution's colour in a sentence about `lausnin`, and on the Mæliblað. */
export const SHADE_WORD: Record<Shade, string> = {
  litlaus: 'litlaus',
  fol: 'nær litlaus',
  ljos: 'ljósgul',
  vidmid: 'rauðgul',
  dokk: 'dökkrauð',
};

const shadeOf = (glass: number): string => SHADE_WORD[GLASSES[glass - 1].after];
const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// ---------------------------------------------------------------------- labs

export const LABS: Record<LabId, Lab> = {
  lausn: {
    actions: [
      `Hella ${VOLUME_ML} mL af KSCN-lausninni í bikarglas`,
      'Taka svolítið af lausninni frá í tilraunaglas',
    ],
    task: `Kennarinn hefur þynnt lausn með hærri styrk niður í ${KSCN_M} M. Helltu lausninni í bikarglas og taktu svolítið af henni frá í tilraunaglas.`,
    status: [
      null,
      'Lausnin í bikarglasinu er tær og litlaus.',
      'Svolítið af litlausu lausninni bíður í tilraunaglasi. Afgangurinn er í bikarglasinu.',
    ],
  },
  blanda: {
    actions: [
      `Bæta ${IRON_DROPS} dropum af járn(III)nítratlausn í bikarglasið`,
      'Skipta lausninni í fimm tilraunaglös',
    ],
    task: `Settu ${IRON_DROPS} dropa af ${IRON_M} M járn(III)nítratlausn í bikarglasið og skiptu lausninni síðan í fimm tilraunaglös.`,
    status: [
      null,
      `Járnlausnin í dropateljaranum er gulbrún. Lausnin í bikarglasinu verður ${SHADE_WORD.vidmid}.`,
      `Fimm tilraunaglös standa hlið við hlið og lausnin í þeim öllum er ${SHADE_WORD.vidmid}. Glas 1 er viðmiðunarglas og við það er ekkert gert.`,
    ],
  },
  geymt: {
    actions: [`Bæta ${SILVER_DROPS} dropum af silfurnítratlausn í glasið sem tekið var frá`],
    task: `Í glasinu sem tekið var frá er KSCN-lausn án járns. Settu ${SILVER_DROPS} dropa af ${SILVER_M} M silfurnítratlausn í það.`,
    status: [
      null,
      'Í glasinu sem tekið var frá mynda KSCN-lausnin og silfurnítratlausnin hvítt botnfall. Lausnin ofan á því er litlaus.',
    ],
  },
};

// --------------------------------------------------------------------- items

const POLYATOMIC =
  'SCN⁻ er fjölatóma jón. Samgildu tengin innan hennar rofna ekki þegar saltið leysist upp í vatni.';
const IONIC =
  'KSCN er jónaefni úr málmi og fjölatóma jón. Hvað verður um jónir slíks efnis þegar það leysist upp í vatni?';

export const items: LabItem[] = [
  {
    id: 'kscn',
    line: 'kscn',
    prompt: `Í tilraunina þarf ${VOLUME_ML} mL af ${KSCN_M} M lausn af kalíumþíósýanati, ${SALT.thiocyanate}. Hve mörg grömm af ${SALT.thiocyanate} eru í lausninni?`,
    fields: [{ key: 'kscn', label: `Massi ${SALT.thiocyanate}`, unit: 'g' }],
    answer: `n = ${VOLUME_L} L × ${KSCN_M} M = ${SHOWN.thiocyanateMoles.text} mól. ${SHOWN.thiocyanateMoles.text} mól × ${SHOWN.thiocyanateMolarMass.text} g/mól = ${SHOWN.thiocyanateGrams.text} g. Svo lítið er ekki hægt að vigta af nákvæmni, svo kennarinn býr til lausn með hærri styrk og þynnir hana.`,
  },
  {
    id: 'jarn',
    line: 'jarn',
    prompt: `Það þarf líka ${VOLUME_ML} mL af ${IRON_M} M lausn af járn(III)nítrati, ${SALT.iron}. Saltið í krukkunni er með kristalvatni (á vinnuseðlinum: kristallavatn): ${SALT.ironWeighed}. Hve mörg grömm af því þarf að vigta?`,
    fields: [{ key: 'jarn', label: 'Massi saltsins', unit: 'g' }],
    answer: `n = ${VOLUME_L} L × ${IRON_M} M = ${SHOWN.ironMoles.text} mól. Saltið er vigtað með kristalvatninu, svo vatnssameindirnar ${WATERS} teljast með í mólmassanum: ${SHOWN.ironMoles.text} mól × ${SHOWN.ironMolarMass.text} g/mól = ${SHOWN.ironGrams.text} g. Þriðja lausnin er ${VOLUME_ML} mL af ${SILVER_M} M silfurnítrati, ${SALT.silver}: ${SHOWN.silverMoles.text} mól × ${SHOWN.silverMolarMass.text} g/mól = ${SHOWN.silverGrams.text} g.`,
  },
  {
    id: 'jonir',
    lab: 'lausn',
    prompt: `Hvaða eindir úr saltinu eru í litlausu ${SALT.thiocyanate}-lausninni?`,
    options: [
      { id: 'jonir', text: 'K⁺- og SCN⁻-jónir', correct: true },
      { id: 'atom', text: 'K⁺-, S²⁻-, C⁴⁺- og N³⁻-jónir', correct: false, look: POLYATOMIC },
      { id: 'sameindir', text: 'Óklofnar KSCN-sameindir', correct: false, look: IONIC },
    ],
    answer: `${SALT.thiocyanate} er jónaefni og sterkur rafkleyfi: ${EQUATION.dissolving}. Þíósýanatjónin, SCN⁻, er fjölatóma jón og helst heil í lausninni. Báðar jónirnar eru litlausar.`,
  },
  {
    id: 'raud',
    line: 'blanda',
    lab: 'blanda',
    prompt: `Lausnin varð ${SHADE_WORD.vidmid} þegar járnlausnin kom út í. Hvaða eind gefur henni litinn?`,
    options: [
      {
        id: 'fe',
        text: 'Fe³⁺-jónin',
        correct: false,
        look: `Járnlausnin sjálf er gulbrún og aðeins ${IRON_DROPS} dropar fóru í bikarglasið. Liturinn sem kom er annar og sterkari. Hvaða eind getur orðið til þegar jónirnar úr lausnunum tveimur mætast?`,
      },
      { id: 'fescn', text: 'Flókajónin FeSCN²⁺', correct: true },
      {
        id: 'medjonir',
        text: 'K⁺- og NO₃⁻-jónirnar',
        correct: false,
        look: 'K⁺ var í litlausu KSCN-lausninni og nítratjónir eru litlausar. Hvaða eind getur orðið til þegar jónirnar úr lausnunum tveimur mætast?',
      },
    ],
    answer: `Fe³⁺ og SCN⁻ mynda flókajónina FeSCN²⁺, sem er rauð: ${EQUATION.equilibrium}. Hvarfið gengur ekki til enda heldur nær jafnvægi, svo í lausninni eru allar þrjár eindirnar. K⁺ og NO₃⁻ taka ekki þátt og eru meðjónir.`,
  },
  {
    id: 'q',
    prompt:
      'Í glas 3 fóru dropar af járnlausn og [Fe³⁺] hækkaði. Hvernig er hvarfstuðullinn Q miðað við jafnvægisfastann K rétt á eftir, áður en kerfið bregst við?',
    options: [
      {
        id: 'meiri',
        text: 'Q > K',
        correct: false,
        look: 'Skoðaðu hvar [Fe³⁺] stendur í Q. Stækkar brotið eða minnkar þegar sú tala stækkar?',
      },
      {
        id: 'jafn',
        text: 'Q = K',
        correct: false,
        look: 'Q = K gildir aðeins við jafnvægi. Styrkur eins efnis breyttist snögglega: hvað verður þá um brotið?',
      },
      { id: 'minni', text: 'Q < K', correct: true },
    ],
    answer: `Q = ${EQUATION.quotient}. [Fe³⁺] er í nefnaranum, svo Q minnkar þegar [Fe³⁺] hækkar: Q < K. Þá er framhvarfið hraðara en bakhvarfið þar til Q = K á ný. Meira myndast af FeSCN²⁺ og liturinn dökknar. K sjálft breytist ekki, því hitastigið er óbreytt. Þetta er hliðrun jafnvægis til hægri (á vinnuseðlinum: breyting á jafnvægisstöðu).`,
  },
  {
    id: 'fall',
    line: 'geymt',
    lab: 'geymt',
    prompt: 'Hvaða efni er hvíta botnfallið?',
    options: [
      {
        id: 'kno3',
        text: 'KNO₃',
        correct: false,
        look: 'Sölt alkalímálma og nítröt eru auðleyst. Hvaða jónir eru þá eftir sem geta myndað torleyst salt?',
      },
      { id: 'agscn', text: 'AgSCN', correct: true },
      {
        id: 'agno3',
        text: 'AgNO₃',
        correct: false,
        look: 'Silfurnítratið var uppleyst í dropunum, því nítröt eru auðleyst. Hvaða jón í glasinu getur myndað torleyst salt með Ag⁺?',
      },
    ],
    answer: `Ag⁺ og SCN⁻ mynda torleyst salt, silfurþíósýanat: ${EQUATION.precipitate}. K⁺ og NO₃⁻ eru meðjónir og verða eftir í lausninni.`,
  },
  {
    id: 'silfur',
    prompt:
      'Ag⁺ kemur hvergi fyrir í jafnvægisjöfnunni. Í hvora átt hliðraðist jafnvægið samt í glasi 4 og hvers vegna?',
    options: [
      {
        id: 'haegri',
        text: 'Til hægri, því efni var bætt í lausnina',
        correct: false,
        look: 'Ag⁺ er hvorki hvarfefni né myndefni í jafnvæginu. Hvaða eind úr jafnvæginu hvarfaðist við það í glasinu sem tekið var frá?',
      },
      {
        id: 'vinstri',
        text: 'Til vinstri, því Ag⁺ tekur SCN⁻ úr lausninni og [SCN⁻] lækkar',
        correct: true,
      },
      {
        id: 'thynning',
        text: 'Það hliðraðist ekki. Droparnir þynntu lausnina og því dofnaði liturinn',
        correct: false,
        look: 'Í glas 3 fóru líka dropar af lausn og þar dökknaði liturinn. Svo fáir dropar þynna lausnina lítið. Hvað myndaðist í glasinu um leið og liturinn dofnaði?',
      },
    ],
    answer: `Ag⁺ fellir SCN⁻ út sem AgSCN(s), svo [SCN⁻] lækkar. Þá er Q > K og bakhvarfið er hraðara: FeSCN²⁺ klofnar í Fe³⁺ og SCN⁻ og rauði liturinn dofnar. Jafnvægi hliðrast líka þegar efni er tekið úr því, ekki aðeins þegar efni er bætt við.`,
  },
  {
    id: 'vermi',
    prompt: `Liturinn dofnaði þegar glas 5 hitnaði. Er framhvarfið, ${EQUATION.forward}, útvermið eða innvermið?`,
    options: [
      { id: 'ut', text: 'Útvermið, ΔH < 0', correct: forwardIsExothermic() },
      { id: 'inn', text: 'Innvermið, ΔH > 0', correct: !forwardIsExothermic() },
    ],
    answer:
      'Þegar lausn í jafnvægi er hituð hliðrast jafnvægið í þá átt sem tekur til sín varma. Liturinn dofnaði, svo það var bakhvarfið: það er innvermið. Framhvarfið er þá útvermið, ΔH < 0. Við hitun breytist jafnvægisfastinn K sjálfur, ólíkt því sem gerðist í glösum 2 til 4. Kæling myndi dekkja litinn.',
  },
];

/** Where each item stands in the run. */
export const AT = Object.fromEntries(items.map((item, i) => [item.id, i])) as Record<
  ItemId,
  number
>;

// --------------------------------------------------------- what stands beside

export const FACTS: Partial<Record<ItemId, FactSheet>> = {
  kscn: {
    caption: 'Gögn',
    rows: [
      ['Lausnin', `${VOLUME_ML} mL af ${KSCN_M} M`],
      [`M(${SALT.thiocyanate})`, `${SHOWN.thiocyanateMolarMass.text} g/mól`],
    ],
  },
  jarn: {
    caption: 'Gögn',
    rows: [
      ['Lausnin', `${VOLUME_ML} mL af ${IRON_M} M`],
      ['Saltið í krukkunni', SALT.ironWeighed],
      [`M(${SALT.ironWeighed})`, `${SHOWN.ironMolarMass.text} g/mól`],
    ],
  },
  q: {
    caption: 'Hvarfstuðullinn',
    rows: [
      ['Q', EQUATION.quotient],
      ['Við jafnvægi', 'Q = K'],
    ],
    note: EQUATION.equilibrium,
  },
};

/** What each drawing shows, read out in its place. */
export const PICTURE = {
  beakerEmpty: 'Tómt bikarglas.',
  beakerClear: 'Bikarglas með tærri, litlausri lausn.',
  beakerKept:
    'Bikarglas með tærri, litlausri lausn. Við hlið þess er tilraunaglas með svolitlu af sömu lausn.',
  beakerRed: `Lausnin í bikarglasinu er orðin ${SHADE_WORD.vidmid}. Lausnin í tilraunaglasinu við hliðina er enn litlaus.`,
  keptClear: 'Tilraunaglasið sem tekið var frá, með litlausri lausn.',
  keptCloudy: 'Tilraunaglasið sem tekið var frá. Hvítt botnfall hefur myndast í lausninni.',
} as const;

/** The five glasses read out: each with its number and how its solution looks. */
export function rackLabel(shades: readonly Shade[], cloudy: readonly boolean[]): string {
  const each = shades.map(
    (shade, i) =>
      `Glas ${i + 1}: ${SHADE_WORD[shade]} lausn${cloudy[i] ? ' með hvítu botnfalli' : ''}.`
  );
  return `Fimm tilraunaglös hlið við hlið. ${each.join(' ')}`;
}

/** The lines of the Mæliblað, in the worksheet's order, each with what it holds once written. */
export const RECORD: { key: LineId; label: string; value: string }[] = [
  {
    key: 'kscn',
    label: `${SALT.thiocyanate} í ${VOLUME_ML} mL (g)`,
    value: SHOWN.thiocyanateGrams.text,
  },
  { key: 'jarn', label: `${SALT.ironWeighed} í ${VOLUME_ML} mL (g)`, value: SHOWN.ironGrams.text },
  { key: 'blanda', label: 'KSCN-lausn og járnlausn', value: capital(SHADE_WORD.vidmid) },
  { key: 'glas1', label: 'Glas 1, viðmiðunarglas', value: `${capital(shadeOf(1))}, óbreytt` },
  { key: 'glas2', label: 'Glas 2, fast KSCN', value: capital(shadeOf(2)) },
  { key: 'glas3', label: 'Glas 3, járnlausn', value: capital(shadeOf(3)) },
  { key: 'geymt', label: 'KSCN-lausn og silfurnítrat', value: 'Hvítt botnfall' },
  { key: 'glas4', label: 'Glas 4, silfurnítrat', value: `${capital(shadeOf(4))}, hvítt botnfall` },
  { key: 'glas5', label: `Glas 5, ${BATH} °C vatnsbað`, value: capital(shadeOf(5)) },
];

// --------------------------------------------------------------- predictions

const COLOUR_OPTIONS = [
  { id: 'dekkri', label: 'Hann dökknar' },
  { id: 'ljosari', label: 'Hann dofnar' },
  { id: 'eins', label: 'Hann breytist ekki' },
];

/** Whether a glass ends darker or paler than the reference, as the engine has it. */
const outcomeOf = (glass: number): string =>
  GLASSES[glass - 1].shift === 'right' ? 'dekkri' : 'ljosari';

export const PREDICTIONS: Prediction[] = [
  {
    id: 'glas2',
    before: AT.q,
    setup: 'Í glas 2 fara nokkrir kristallar af föstu KSCN og glasið er hrist.',
    question: 'Hvað verður um litinn í glasi 2?',
    options: COLOUR_OPTIONS,
    outcome: outcomeOf(2),
    seen: `Kristallarnir leysast upp og lausnin í glasi 2 verður ${shadeOf(2)}.`,
    explanation:
      'Þegar kristallarnir leysast upp hækkar [SCN⁻]. Jafnvægið hliðrast til hægri: meira myndast af FeSCN²⁺ og liturinn dökknar.',
  },
  {
    id: 'glas3',
    before: AT.q,
    setup: 'Í glas 3 fara nokkrir dropar af járn(III)nítratlausninni.',
    question: 'Hvað verður um litinn í glasi 3?',
    options: COLOUR_OPTIONS,
    outcome: outcomeOf(3),
    seen: `Lausnin í glasi 3 verður ${shadeOf(3)}, eins og í glasi 2.`,
    explanation:
      'Nú hækkar [Fe³⁺], hitt hvarfefnið. Jafnvægið hliðrast aftur til hægri og meira myndast af FeSCN²⁺. Það skiptir ekki máli hvoru hvarfefninu er bætt við.',
  },
  {
    id: 'glas4',
    before: AT.silfur,
    setup: `Í glas 4 fara ${SILVER_DROPS} dropar af silfurnítratlausn, eins og í glasið sem tekið var frá.`,
    question: 'Hvað verður um litinn í glasi 4?',
    options: COLOUR_OPTIONS,
    outcome: outcomeOf(4),
    seen: `Rauði liturinn dofnar þar til lausnin er ${shadeOf(4)} og hvítt botnfall myndast.`,
    explanation:
      'Hvíta botnfallið er AgSCN, eins og í glasinu sem tekið var frá. SCN⁻ fer úr lausninni og minna verður eftir af FeSCN²⁺.',
  },
  {
    id: 'glas5',
    before: AT.vermi,
    setup: `Glas 5 er sett í vatnsbað sem er að minnsta kosti ${BATH} °C heitt. Engu efni er bætt í það.`,
    question: 'Hvað verður um litinn í glasi 5 þegar það hitnar?',
    options: COLOUR_OPTIONS,
    outcome: outcomeOf(5),
    seen: `Lausnin í glasi 5 dofnar og verður ${shadeOf(5)}.`,
    explanation:
      'Minna er af FeSCN²⁺ í heitri lausninni, þótt engu efni hafi verið bætt við og ekkert tekið burt. Jafnvægið hliðraðist til vinstri við hitunina.',
  },
];

/** Counted items and the predictions, for the bar's position. */
export const STEPS = items.length + PREDICTIONS.length;

// -------------------------------------------------------------------- judges

/** How far from the worked value a typed number may be, as a share of it. */
export const TOLERANCE = { grams: 0.02 } as const;

const ML_AS_LITRES = 'Rúmmálið var notað í mL. Mólstyrkur er mól í hverjum lítra.';
const MOLES_NOT_GRAMS = 'Þetta eru mólin af saltinu. Hér er spurt um grömm.';
const DIVIDED =
  'Þú deildir með mólmassanum. Skoðaðu einingarnar: hvaða aðgerð á mól og g/mól gefur g?';

const ML_PER_L = 1000;

export const TARGETS = {
  kscn: {
    raw: thiocyanateGramsRaw(),
    printed: SHOWN.thiocyanateGrams,
    accepts: share(thiocyanateGramsRaw(), SHOWN.thiocyanateGrams, TOLERANCE.grams),
    coarse: `${COARSE} Skráðu massann með tveimur markverðum stöfum.`,
    slips: [
      { value: thiocyanateGramsRaw() * ML_PER_L, text: ML_AS_LITRES },
      { value: thiocyanateMoles(), text: MOLES_NOT_GRAMS },
      { value: thiocyanateMoles() / molarMass.thiocyanate(), text: DIVIDED },
      {
        value: WORKSHEET.thiocyanateMolar * molarMass.thiocyanate(),
        text: `Þetta er massinn í heilum lítra. Lausnin er ${VOLUME_ML} mL.`,
      },
    ],
    general:
      'Finndu fyrst mólin af saltinu úr rúmmáli og mólstyrk lausnarinnar og margfaldaðu þau með mólmassanum.',
  },
  jarn: {
    raw: ironGramsRaw(),
    printed: SHOWN.ironGrams,
    accepts: share(ironGramsRaw(), SHOWN.ironGrams, TOLERANCE.grams),
    coarse: `${COARSE} Skráðu massann með þremur markverðum stöfum.`,
    slips: [
      {
        value: ironGramsDry(),
        text: `Þetta er massi ${SALT.iron} án kristalvatnsins. Saltið er vigtað sem ${SALT.ironWeighed}: notaðu mólmassa þess.`,
      },
      { value: ironGramsRaw() * ML_PER_L, text: ML_AS_LITRES },
      { value: ironMoles(), text: MOLES_NOT_GRAMS },
      { value: ironMoles() / molarMass.iron(), text: DIVIDED },
      {
        value: WORKSHEET.ironMolar * molarMass.iron(),
        text: `Þetta er massinn í heilum lítra. Lausnin er ${VOLUME_ML} mL.`,
      },
    ],
    general:
      'Finndu fyrst mólin af saltinu úr rúmmáli og mólstyrk lausnarinnar og margfaldaðu þau með mólmassa saltsins í krukkunni.',
  },
} satisfies Record<string, Target>;

export type FieldKey = keyof typeof TARGETS;

/** The verdict on one typed number. */
export const judgeField = (key: FieldKey, entry: string): Verdict =>
  judgeTarget(TARGETS[key], entry);

/** The verdict on a typed item: right when every field is. */
export function judge(item: LabItem, typed: Typed): Verdict {
  if (!item.fields) throw new Error(`${item.id} is not a typed item`);
  return judgeAll(
    item.fields.map((field) => judgeField(field.key as FieldKey, typed[field.key] ?? ''))
  );
}

// ---------------------------------------------------------------- the result

export const RESULT_NOTE = 'Spárnar fjórar teljast ekki með.';
/** What the five glasses showed, on the result screen. */
export const RESULT_LINE =
  'Meira af hvarfefni hliðraði jafnvæginu til hægri og liturinn dökknaði, í glösum 2 og 3. Þegar SCN⁻ var tekið úr lausninni, í glasi 4, og þegar lausnin hitnaði, í glasi 5, hliðraðist það til vinstri og liturinn dofnaði.';
/** Where the same reasoning is practised next. */
export const RESULT_REST =
  'Í Æfingaham spáir þú fyrir um sömu áhrif í öðrum efnahvörfum og þar bætast þrýstingur og hvati við.';
