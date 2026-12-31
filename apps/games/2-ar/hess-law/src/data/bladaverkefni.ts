import {
  molarMass,
  type PaperSlot,
  type PaperTask,
  type PrintedNumber,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';
import { FORMATION_ENTHALPY } from '@shared/data/thermo';
import { formatDecimal } from '@shared/utils';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`), each with two or
 * three versions, which come in turn as the student practises again. The numbers are this
 * game's own, and each step is worked out from the numbers printed before it.
 * Never take a task or a number from a class test, which is confidential.
 */

/** With its sign, a true minus. */
const signed = ({ value }: PrintedNumber, decimals = 1): string =>
  `${value < 0 ? '−' : '+'}${formatDecimal(Math.abs(value), decimals)}`;
const formation = (species: string): PrintedNumber => toDecimals(FORMATION_ENTHALPY[species], 1);

// ------------------------------------------------- 1. two equations into a third

const PCL3 = formation('PCl₃(g)');
const PCL5 = formation('PCl₅(g)');
const FIRST = toDecimals(2 * PCL3.value, 1);
const SECOND = toDecimals(2 * PCL5.value, 1);
const FIRST_TURNED = toDecimals(-FIRST.value / 2, 1);
const SECOND_HALVED = toDecimals(SECOND.value / 2, 1);
const COMBINED = toDecimals(FIRST_TURNED.value + SECOND_HALVED.value, 1);

const LOGMAL_HESS: PaperTask = {
  id: 'logmal-hess',
  heading: 'Tvær jöfnur verða að einni',
  task: [
    'Þú þekkir ΔH fyrir þessi tvö hvörf:',
    `(1) {2P(s) + 3Cl₂(g) →} {2PCl₃(g)}, {ΔH = ${signed(FIRST)} kJ}`,
    `(2) {2P(s) + 5Cl₂(g) →} {2PCl₅(g)}, {ΔH = ${signed(SECOND)} kJ}`,
  ],
  parts: [
    'Finndu ΔH fyrir hvarfið {PCl₃(g) + Cl₂(g) →} {PCl₅(g)}. Sýndu hvernig þú breytir hvorri jöfnu.',
    'Er hvarfið innvermið eða útvermið? Hvernig sérðu það?',
  ],
  solution: [
    'a) PCl₃ á að vera hvarfefni með stuðlinum 1. Þess vegna sný ég jöfnu (1) við og deili í hana með 2. Þá skiptir ΔH um formerki og helmingast:',
    `{PCl₃(g) →} {P(s) + 3/2 Cl₂(g)}, {ΔH = ${signed(FIRST_TURNED)} kJ}`,
    'PCl₅ á að vera myndefni með stuðlinum 1, svo ég deili í jöfnu (2) með 2:',
    `{P(s) + 5/2 Cl₂(g) →} {PCl₅(g)}, {ΔH = ${signed(SECOND_HALVED)} kJ}`,
    'Ég legg jöfnurnar saman. P(s) styttist út og {5/2 − 3/2 = 1} mól af Cl₂ verður eftir vinstra megin.',
    `{ΔH = ${signed(FIRST_TURNED)} kJ + (${signed(SECOND_HALVED)} kJ)} {= ${signed(COMBINED)} kJ}`,
    'b) Hvarfið er útvermið því ΔH er neikvætt. Kerfið gefur frá sér varma.',
  ],
  checks: [
    { id: 'jofnur', text: 'Ég skrifaði báðar jöfnurnar aftur eins og þær eru eftir breytinguna.' },
    { id: 'formerki', text: 'Ég skipti um formerki á ΔH þegar ég sneri jöfnunni við.' },
    { id: 'helmingur', text: 'Ég deildi í ΔH með sömu tölu og í stuðlana.' },
    { id: 'styttist', text: 'Það sést hvað styttist út þegar jöfnurnar eru lagðar saman.' },
    { id: 'rok', text: 'Ég rökstuddi b-lið með formerkinu á ΔH.' },
  ],
};

// The same work with other substances: one equation is turned and doubled, or only turned.

const SO2_ONE = formation('SO₂(g)');
const SO3_TWO = toDecimals(2 * formation('SO₃(g)').value, 1);
const SO2_TURNED = toDecimals(-2 * SO2_ONE.value, 1);
const TO_SO3 = toDecimals(SO2_TURNED.value + SO3_TWO.value, 1);

const LOGMAL_HESS_2: PaperTask = {
  id: 'logmal-hess-2',
  heading: LOGMAL_HESS.heading,
  task: [
    'Þú þekkir ΔH fyrir þessi tvö hvörf:',
    `(1) {S(s) + O₂(g) →} {SO₂(g)}, {ΔH = ${signed(SO2_ONE)} kJ}`,
    `(2) {2S(s) + 3O₂(g) →} {2SO₃(g)}, {ΔH = ${signed(SO3_TWO)} kJ}`,
  ],
  parts: [
    'Finndu ΔH fyrir hvarfið {2SO₂(g) + O₂(g) →} {2SO₃(g)}. Sýndu hvernig þú breytir hvorri jöfnu.',
    'Er hvarfið innvermið eða útvermið? Hvernig sérðu það?',
  ],
  solution: [
    'a) SO₂ á að vera hvarfefni með stuðlinum 2. Þess vegna sný ég jöfnu (1) við og margfalda hana með 2. Þá skiptir ΔH um formerki og tvöfaldast:',
    `{2SO₂(g) →} {2S(s) + 2O₂(g)}, {ΔH = ${signed(SO2_TURNED)} kJ}`,
    'SO₃ á að vera myndefni með stuðlinum 2, svo jafna (2) er óbreytt:',
    `{2S(s) + 3O₂(g) →} {2SO₃(g)}, {ΔH = ${signed(SO3_TWO)} kJ}`,
    'Ég legg jöfnurnar saman. 2S(s) styttist út og {3 − 2 = 1} mól af O₂ verður eftir vinstra megin.',
    `{ΔH = ${signed(SO2_TURNED)} kJ + (${signed(SO3_TWO)} kJ)} {= ${signed(TO_SO3)} kJ}`,
    'b) Hvarfið er útvermið því ΔH er neikvætt. Kerfið gefur frá sér varma.',
  ],
  checks: [
    { id: 'jofnur', text: 'Ég skrifaði báðar jöfnurnar aftur eins og þær eiga að leggjast saman.' },
    { id: 'formerki', text: 'Ég skipti um formerki á ΔH þegar ég sneri jöfnunni við.' },
    { id: 'tvofalt', text: 'Ég margfaldaði ΔH með sömu tölu og stuðlana.' },
    { id: 'styttist', text: 'Það sést hvað styttist út þegar jöfnurnar eru lagðar saman.' },
    { id: 'rok', text: 'Ég rökstuddi b-lið með formerkinu á ΔH.' },
  ],
};

const NO_TWO = toDecimals(2 * FORMATION_ENTHALPY['NO(g)'], 1);
const NO2_TWO = toDecimals(2 * formation('NO₂(g)').value, 1);
const NO_TURNED = toDecimals(-NO_TWO.value, 1);
const TO_NO2 = toDecimals(NO_TURNED.value + NO2_TWO.value, 1);

const LOGMAL_HESS_3: PaperTask = {
  id: 'logmal-hess-3',
  heading: LOGMAL_HESS.heading,
  task: [
    'Þú þekkir ΔH fyrir þessi tvö hvörf:',
    `(1) {N₂(g) + O₂(g) →} {2NO(g)}, {ΔH = ${signed(NO_TWO)} kJ}`,
    `(2) {N₂(g) + 2O₂(g) →} {2NO₂(g)}, {ΔH = ${signed(NO2_TWO)} kJ}`,
  ],
  parts: [
    'Finndu ΔH fyrir hvarfið {2NO(g) + O₂(g) →} {2NO₂(g)}. Sýndu hvernig þú breytir hvorri jöfnu.',
    'Hvörf (1) og (2) eru bæði innvermin. Er hvarfið í a-lið það líka? Hvernig sérðu það?',
  ],
  solution: [
    'a) NO á að vera hvarfefni með stuðlinum 2. Þess vegna sný ég jöfnu (1) við. Þá skiptir ΔH um formerki:',
    `{2NO(g) →} {N₂(g) + O₂(g)}, {ΔH = ${signed(NO_TURNED)} kJ}`,
    'NO₂ á að vera myndefni með stuðlinum 2, svo jafna (2) er óbreytt:',
    `{N₂(g) + 2O₂(g) →} {2NO₂(g)}, {ΔH = ${signed(NO2_TWO)} kJ}`,
    'Ég legg jöfnurnar saman. N₂(g) styttist út og {2 − 1 = 1} mól af O₂ verður eftir vinstra megin.',
    `{ΔH = ${signed(NO_TURNED)} kJ + (${signed(NO2_TWO)} kJ)} {= ${signed(TO_NO2)} kJ}`,
    'b) Nei, hvarfið er útvermið því ΔH er neikvætt. Það losnar meiri varmi þegar jöfnu (1) er snúið við en jafna (2) tekur til sín.',
  ],
  checks: [
    { id: 'jofnur', text: 'Ég skrifaði báðar jöfnurnar aftur eins og þær eiga að leggjast saman.' },
    { id: 'formerki', text: 'Ég skipti um formerki á ΔH þegar ég sneri jöfnunni við.' },
    { id: 'obreytt', text: 'Ég breytti ekki stuðlum að óþörfu og því ekki tölunni á ΔH.' },
    { id: 'styttist', text: 'Það sést hvað styttist út þegar jöfnurnar eru lagðar saman.' },
    { id: 'rok', text: 'Ég rökstuddi b-lið með formerkinu á ΔH.' },
  ],
};

// --------------------------------------- 2. ΔH from myndunarvermi, then from grams

const H2S = formation('H₂S(g)');
const SO2 = formation('SO₂(g)');
const WATER = formation('H₂O(l)');
const PRODUCTS = toDecimals(2 * SO2.value + 2 * WATER.value, 1);
const REACTANTS = toDecimals(2 * H2S.value, 1);
const BURNT = toDecimals(PRODUCTS.value - REACTANTS.value, 1);
const GRAMS = toDecimals(10, 1);
const H2S_MASS = molarMass('H₂S');
const H2S_MOLES = toFigures(GRAMS.value / H2S_MASS.value);
const HEAT = toFigures((H2S_MOLES.value * -BURNT.value) / 2);

const FROM_TABLE = 'Reiknaðu ΔH° fyrir hvarfið út frá myndunarverminu í töflunni.';

const MYNDUNARVERMI: PaperTask = {
  id: 'myndunarvermi',
  heading: 'Frá myndunarvermi að varma',
  task: ['Dívetnissúlfíð brennur: {2H₂S(g) + 3O₂(g) →} {2SO₂(g) + 2H₂O(l)}'],
  parts: [FROM_TABLE, `Hve mikill varmi losnar þegar ${GRAMS.text} g af H₂S brenna?`],
  solution: [
    'a) ΔH° er summa myndunarvermis myndefnanna mínus summa myndunarvermis hvarfefnanna. Hvert gildi er margfaldað með stuðlinum í jöfnunni.',
    `Myndefni: {2 · (${signed(SO2)}) + 2 · (${signed(WATER)})} {= ${signed(PRODUCTS)} kJ}`,
    `Hvarfefni: {2 · (${signed(H2S)}) + 3 · 0} {= ${signed(REACTANTS)} kJ}`,
    `{ΔH° = ${signed(PRODUCTS)} kJ − (${signed(REACTANTS)} kJ)} {= ${signed(BURNT)} kJ}`,
    `b) {${GRAMS.text} g H₂S} {× 1 mól H₂S / ${H2S_MASS.text} g H₂S} {= ${H2S_MOLES.text} mól H₂S}`,
    `ΔH° á við 2 mól af H₂S: {${H2S_MOLES.text} mól H₂S} {× ${formatDecimal(-BURNT.value, 1)} kJ / 2 mól H₂S} {= ${HEAT.text} kJ}`,
    `Það losna ${HEAT.text} kJ.`,
  ],
  checks: [
    { id: 'studlar', text: 'Ég margfaldaði hvert myndunarvermi með stuðlinum í jöfnunni.' },
    { id: 'rod', text: 'Ég dró hvarfefnin frá myndefnunum, ekki öfugt.' },
    { id: 'nullid', text: 'Ég notaði 0 fyrir O₂ því það er frumefni í staðalástandi sínu.' },
    { id: 'mol', text: 'Ég breytti grömmum í mól áður en ég notaði ΔH°.' },
    { id: 'tvo', text: 'Ég tók með að ΔH° á við 2 mól af H₂S.' },
  ],
};

const NH3 = formation('NH₃(g)');
const NH3_PRODUCTS = toDecimals(6 * WATER.value, 1);
const NH3_REACTANTS = toDecimals(4 * NH3.value, 1);
const NH3_BURNT = toDecimals(NH3_PRODUCTS.value - NH3_REACTANTS.value, 1);
const NH3_GRAMS = toDecimals(25, 1);
const NH3_MASS = molarMass('NH₃');
const NH3_MOLES = toFigures(NH3_GRAMS.value / NH3_MASS.value);
const NH3_HEAT = toFigures((NH3_MOLES.value * -NH3_BURNT.value) / 4);

const MYNDUNARVERMI_2: PaperTask = {
  id: 'myndunarvermi-2',
  heading: MYNDUNARVERMI.heading,
  task: ['Ammóníak brennur: {4NH₃(g) + 3O₂(g) →} {2N₂(g) + 6H₂O(l)}'],
  parts: [FROM_TABLE, `Hve mikill varmi losnar þegar ${NH3_GRAMS.text} g af NH₃ brenna?`],
  solution: [
    MYNDUNARVERMI.solution[0],
    `Myndefni: {2 · 0 + 6 · (${signed(WATER)})} {= ${signed(NH3_PRODUCTS)} kJ}`,
    `Hvarfefni: {4 · (${signed(NH3)}) + 3 · 0} {= ${signed(NH3_REACTANTS)} kJ}`,
    `{ΔH° = ${signed(NH3_PRODUCTS)} kJ − (${signed(NH3_REACTANTS)} kJ)} {= ${signed(NH3_BURNT)} kJ}`,
    `b) {${NH3_GRAMS.text} g NH₃} {× 1 mól NH₃ / ${NH3_MASS.text} g NH₃} {= ${NH3_MOLES.text} mól NH₃}`,
    `ΔH° á við 4 mól af NH₃: {${NH3_MOLES.text} mól NH₃} {× ${formatDecimal(-NH3_BURNT.value, 1)} kJ / 4 mól NH₃} {= ${NH3_HEAT.text} kJ}`,
    `Það losna ${NH3_HEAT.text} kJ.`,
  ],
  checks: [
    MYNDUNARVERMI.checks[0],
    MYNDUNARVERMI.checks[1],
    { id: 'nullid', text: 'Ég notaði 0 fyrir O₂ og N₂ því þau eru frumefni í staðalástandi sínu.' },
    MYNDUNARVERMI.checks[3],
    { id: 'fjogur', text: 'Ég tók með að ΔH° á við 4 mól af NH₃.' },
  ],
};

const AL2O3 = formation('Al₂O₃(s)');
const FE2O3 = formation('Fe₂O₃(s)');
const THERMITE = toDecimals(AL2O3.value - FE2O3.value, 1);
const AL_GRAMS = toDecimals(15, 1);
const AL_MASS = molarMass('Al');
const AL_MOLES = toFigures(AL_GRAMS.value / AL_MASS.value);
const AL_HEAT = toFigures((AL_MOLES.value * -THERMITE.value) / 2);

const MYNDUNARVERMI_3: PaperTask = {
  id: 'myndunarvermi-3',
  heading: MYNDUNARVERMI.heading,
  task: [
    'Ál hvarfast við járn(III)oxíð og svo mikill varmi losnar að járnið bráðnar: {2Al(s) + Fe₂O₃(s) →} {Al₂O₃(s) + 2Fe(s)}',
  ],
  parts: [FROM_TABLE, `Hve mikill varmi losnar þegar ${AL_GRAMS.text} g af Al hvarfast?`],
  solution: [
    MYNDUNARVERMI.solution[0],
    `Myndefni: {1 · (${signed(AL2O3)}) + 2 · 0} {= ${signed(AL2O3)} kJ}`,
    `Hvarfefni: {2 · 0 + 1 · (${signed(FE2O3)})} {= ${signed(FE2O3)} kJ}`,
    `{ΔH° = ${signed(AL2O3)} kJ − (${signed(FE2O3)} kJ)} {= ${signed(THERMITE)} kJ}`,
    `b) {${AL_GRAMS.text} g Al} {× 1 mól Al / ${AL_MASS.text} g Al} {= ${AL_MOLES.text} mól Al}`,
    `ΔH° á við 2 mól af Al: {${AL_MOLES.text} mól Al} {× ${formatDecimal(-THERMITE.value, 1)} kJ / 2 mól Al} {= ${AL_HEAT.text} kJ}`,
    `Það losna ${AL_HEAT.text} kJ.`,
  ],
  checks: [
    MYNDUNARVERMI.checks[0],
    MYNDUNARVERMI.checks[1],
    { id: 'nullid', text: 'Ég notaði 0 fyrir Al og Fe því þau eru frumefni í staðalástandi sínu.' },
    MYNDUNARVERMI.checks[3],
    { id: 'tvo', text: 'Ég tók með að ΔH° á við 2 mól af Al.' },
  ],
};

/** The table each version is given with. */
export const VERMI_ROWS: Record<string, string[][]> = {
  [MYNDUNARVERMI.id]: [
    ['H₂S(g)', signed(H2S)],
    ['O₂(g)', '0'],
    ['SO₂(g)', signed(SO2)],
    ['H₂O(l)', signed(WATER)],
  ],
  [MYNDUNARVERMI_2.id]: [
    ['NH₃(g)', signed(NH3)],
    ['O₂(g)', '0'],
    ['N₂(g)', '0'],
    ['H₂O(l)', signed(WATER)],
  ],
  [MYNDUNARVERMI_3.id]: [
    ['Al(s)', '0'],
    ['Fe₂O₃(s)', signed(FE2O3)],
    ['Al₂O₃(s)', signed(AL2O3)],
    ['Fe(s)', '0'],
  ],
};

// ------------------------------------------------------------ 3. a measurement

const SPECIFIC_HEAT = 4.184;

/** A salt dissolved in water: from the two readings of the thermometer to ΔH. */
const measured = (
  id: string,
  { formula, dative }: { formula: string; dative: string },
  readings: { salt: number; start: number; end: number }
): PaperTask => {
  const salt = toDecimals(readings.salt, 2);
  const water = toDecimals(100, 1);
  const start = toDecimals(readings.start, 1);
  const end = toDecimals(readings.end, 1);
  const solution = toDecimals(salt.value + water.value, 1);
  const change = toDecimals(end.value - start.value, 1);
  const joules = toDecimals(solution.value * SPECIFIC_HEAT * Math.abs(change.value), 0);
  const kilojoules = toDecimals(joules.value / 1000, 2);
  const mass = molarMass(formula);
  const moles = toFigures(salt.value / mass.value);
  const perMole = toDecimals(kilojoules.value / moles.value, 0);
  const cools = change.value < 0;
  const [ofWater, ofSalt] = cools ? ['−', '+'] : ['+', '−'];
  return {
    id,
    heading: 'Frá hitamæli að ΔH',
    task: [
      `${salt.text} g af ${dative}, ${formula}, eru leyst í ${water.text} g af vatni í einangruðu glasi. Hitinn fer úr ${start.text} °C í ${end.text} °C. Eðlisvarmi lausnarinnar er {${formatDecimal(SPECIFIC_HEAT, 3)} J/(g·°C)}.`,
    ],
    parts: [
      `Reiknaðu varmann sem lausnin ${cools ? 'gefur frá sér' : 'tekur til sín'}.`,
      `Reiknaðu ΔH í kJ/mól af ${formula}.`,
      'Er leysingin innvermin eða útvermin? Rökstyddu með mælingunni.',
    ],
    solution: [
      `a) Massi lausnarinnar er {${salt.text} g + ${water.text} g = ${solution.text} g}.`,
      `{ΔT = ${end.text} °C − ${start.text} °C} {= ${signed(change)} °C}`,
      `{q = m · c · ΔT} {= ${solution.text} · ${formatDecimal(SPECIFIC_HEAT, 3)} · (${signed(change)})} {= ${ofWater}${joules.text} J}. Lausnin ${cools ? 'gefur frá sér' : 'tekur til sín'} {${kilojoules.text} kJ}.`,
      cools
        ? `b) Leysingin tekur þennan varma til sín, svo {q(leysing) = +${kilojoules.text} kJ}.`
        : `b) Þessi varmi kemur frá leysingunni, svo {q(leysing) = −${kilojoules.text} kJ}.`,
      `{${salt.text} g ${formula}} {× 1 mól ${formula} / ${mass.text} g ${formula}} {= ${moles.text} mól ${formula}}`,
      `{ΔH = ${ofSalt}${kilojoules.text} kJ / ${moles.text} mól} {= ${ofSalt}${perMole.text} kJ/mól}`,
      cools
        ? 'c) Leysingin er innvermin. Lausnin kólnar því leysingin tekur varma frá henni, og þá er ΔH jákvætt.'
        : 'c) Leysingin er útvermin. Lausnin hitnar því leysingin gefur frá sér varma, og þá er ΔH neikvætt.',
    ],
    checks: [
      { id: 'massi', text: 'Ég notaði massa allrar lausnarinnar, bæði salts og vatns.' },
      {
        id: 'innsetning',
        text: 'Innsetningin í q = m · c · ΔT sést með einingum eða skýrum tölum.',
      },
      { id: 'mol', text: 'Ég deildi varmanum með mólfjölda saltsins.' },
      { id: 'formerki', text: 'Formerkið á ΔH er öfugt við formerkið á q fyrir lausnina.' },
      { id: 'rok', text: `Ég rökstuddi c-lið með því að hitinn ${cools ? 'lækkaði' : 'hækkaði'}.` },
    ],
  };
};

const VARMAMAELING = measured(
  'varmamaeling',
  { formula: 'KNO₃', dative: 'kalíumnítrati' },
  { salt: 5, start: 22, end: 18.1 }
);
const VARMAMAELING_2 = measured(
  'varmamaeling-2',
  { formula: 'CaCl₂', dative: 'vatnsfríu kalsíumklóríði' },
  { salt: 6, start: 20.5, end: 30.4 }
);
const VARMAMAELING_3 = measured(
  'varmamaeling-3',
  { formula: 'NH₄Cl', dative: 'ammóníumklóríði' },
  { salt: 8, start: 21.5, end: 16.6 }
);

export const PAPER_TASKS: readonly PaperSlot[] = [
  [LOGMAL_HESS, LOGMAL_HESS_2, LOGMAL_HESS_3],
  [MYNDUNARVERMI, MYNDUNARVERMI_2, MYNDUNARVERMI_3],
  [VARMAMAELING, VARMAMAELING_2, VARMAMAELING_3],
];
