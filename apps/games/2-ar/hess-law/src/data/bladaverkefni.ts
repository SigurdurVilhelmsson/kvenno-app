import {
  molarMass,
  type PaperTask,
  type PrintedNumber,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';
import { FORMATION_ENTHALPY } from '@shared/data/thermo';
import { formatDecimal } from '@shared/utils';

/**
 * The three tasks of Leystu á blaði (`@shared/components/PaperTasks`). The numbers are
 * this game's own, and each step is worked out from the numbers printed before it. Never take a task or a
 * number from a class test, which is confidential.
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

export const LOGMAL_HESS: PaperTask = {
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

export const MYNDUNARVERMI: PaperTask = {
  id: 'myndunarvermi',
  heading: 'Frá myndunarvermi að varma',
  task: ['Brennisteinsvetni brennur: {2H₂S(g) + 3O₂(g) →} {2SO₂(g) + 2H₂O(l)}'],
  parts: [
    'Reiknaðu ΔH° fyrir hvarfið út frá myndunarverminu í töflunni.',
    `Hve mikill varmi losnar þegar ${GRAMS.text} g af H₂S brenna?`,
  ],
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

export const VERMI_ROWS = [
  ['H₂S(g)', signed(H2S)],
  ['O₂(g)', '0'],
  ['SO₂(g)', signed(SO2)],
  ['H₂O(l)', signed(WATER)],
];

// ------------------------------------------------------------ 3. a measurement

const SPECIFIC_HEAT = 4.184;
const SALT = toDecimals(5, 2);
const WATER_GRAMS = toDecimals(100, 1);
const START = toDecimals(22, 1);
const END = toDecimals(18.1, 1);
const SOLUTION = toDecimals(SALT.value + WATER_GRAMS.value, 1);
const CHANGE = toDecimals(END.value - START.value, 1);
const Q_WATER = toDecimals(SOLUTION.value * SPECIFIC_HEAT * -CHANGE.value, 0);
const Q_KJ = toDecimals(Q_WATER.value / 1000, 2);
const SALT_MASS = molarMass('KNO₃');
const SALT_MOLES = toFigures(SALT.value / SALT_MASS.value);
const PER_MOLE = toDecimals(Q_KJ.value / SALT_MOLES.value, 0);

export const VARMAMAELING: PaperTask = {
  id: 'varmamaeling',
  heading: 'Frá hitamæli að ΔH',
  task: [
    `${SALT.text} g af kalíumnítrati, KNO₃, eru leyst í ${WATER_GRAMS.text} g af vatni í einangruðu glasi. Hitinn fer úr ${START.text} °C í ${END.text} °C. Eðlisvarmi lausnarinnar er {${formatDecimal(SPECIFIC_HEAT, 3)} J/(g·°C)}.`,
  ],
  parts: [
    'Reiknaðu varmann sem lausnin gefur frá sér.',
    'Reiknaðu ΔH í kJ/mól af KNO₃.',
    'Er leysingin innvermin eða útvermin? Rökstyddu með mælingunni.',
  ],
  solution: [
    `a) Massi lausnarinnar er {${SALT.text} g + ${WATER_GRAMS.text} g = ${SOLUTION.text} g}.`,
    `{ΔT = ${END.text} °C − ${START.text} °C} {= ${signed(CHANGE)} °C}`,
    `{q = m · c · ΔT} {= ${SOLUTION.text} · ${formatDecimal(SPECIFIC_HEAT, 3)} · (${signed(CHANGE)})} {= −${Q_WATER.text} J}. Lausnin gefur frá sér {${Q_KJ.text} kJ}.`,
    `b) Leysingin tekur þennan varma til sín, svo {q(leysing) = +${Q_KJ.text} kJ}.`,
    `{${SALT.text} g KNO₃} {× 1 mól KNO₃ / ${SALT_MASS.text} g KNO₃} {= ${SALT_MOLES.text} mól KNO₃}`,
    `{ΔH = +${Q_KJ.text} kJ / ${SALT_MOLES.text} mól} {= +${PER_MOLE.text} kJ/mól}`,
    'c) Leysingin er innvermin. Lausnin kólnar því leysingin tekur varma frá henni, og þá er ΔH jákvætt.',
  ],
  checks: [
    { id: 'massi', text: 'Ég notaði massa allrar lausnarinnar, bæði salts og vatns.' },
    { id: 'innsetning', text: 'Innsetningin í q = m · c · ΔT sést með einingum eða skýrum tölum.' },
    { id: 'mol', text: 'Ég deildi varmanum með mólfjölda saltsins.' },
    { id: 'formerki', text: 'Formerkið á ΔH er öfugt við formerkið á q fyrir lausnina.' },
    { id: 'rok', text: 'Ég rökstuddi c-lið með því að hitinn lækkaði.' },
  ],
};

export const PAPER_TASKS: readonly PaperTask[] = [LOGMAL_HESS, MYNDUNARVERMI, VARMAMAELING];
