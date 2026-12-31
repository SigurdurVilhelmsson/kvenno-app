import { molarMass, toDecimals, toFigures, type PaperTask } from '@shared/components/PaperTasks';

/**
 * The three tasks of Leystu á blaði (`@shared/components/PaperTasks`). The numbers are this
 * game's own, and each step is worked out from the numbers printed before it. Never take a task
 * or a number from a class test, which is confidential.
 */

const m1 = (value: number) => toDecimals(value, 1).text;

// ---------------------------------------------------------- 1. the mole table

/** 2Al + 3S → Al₂S₃, in moles. The change follows from the limiting reactant. */
const START = { al: 3, s: 3.6 };
const EXTENT = Math.min(START.al / 2, START.s / 3);
const AL_USED = 2 * EXTENT;
/** The table's rows, as the student fills them in. */
export const TABLE: readonly (readonly string[])[] = [
  ['Byrjun', m1(START.al), m1(START.s), '0'],
  ['Breyting', `−${m1(AL_USED)}`, `−${m1(3 * EXTENT)}`, `+${m1(EXTENT)}`],
  ['Lok', m1(START.al - AL_USED), m1(START.s - 3 * EXTENT), m1(EXTENT)],
];
const SULFIDE = molarMass('Al₂S₃');

const TAFLA: PaperTask = {
  id: 'tafla',
  heading: 'Byrjun, breyting, lok',
  task: [
    'Ál og brennisteinn hvarfast: {2Al + 3S → Al₂S₃}.',
    `Í byrjun eru ${m1(START.al)} mól af Al og ${m1(START.s)} mól af S.`,
  ],
  parts: [
    'Hvort efnið er takmarkandi? Sýndu hvernig þú fannst það.',
    'Gerðu töflu með byrjun, breytingu og lokum í mólum.',
    'Hve mörg grömm af Al₂S₃ myndast?',
  ],
  solution: [
    `a) Til að eyða ${m1(START.al)} mól af Al þarf {${m1(START.al)} × 3/2 = ${m1(START.al * 1.5)} mól S}. Aðeins ${m1(START.s)} mól eru til, svo S er takmarkandi.`,
    `b) S klárast. Þá eyðast {${m1(START.s)} × 2/3 = ${m1(AL_USED)} mól Al} og {${m1(START.s)} × 1/3 = ${m1(EXTENT)} mól Al₂S₃} myndast. Taflan er efst í lausninni.`,
    `c) {${m1(EXTENT)} mól × ${SULFIDE.text} g/mól} {= ${toFigures(EXTENT * SULFIDE.value, 2).text} g Al₂S₃}`,
  ],
  checks: [
    {
      id: 'tharf',
      text: 'Ég reiknaði hve mikið þarf af öðru efninu og bar það saman við það sem er til.',
    },
    { id: 'breyting', text: 'Breytingin fylgir stuðlunum: 2 á móti 3 á móti 1.' },
    { id: 'formerki', text: 'Mínus er við hvarfefnin og plús við myndefnið.' },
    { id: 'lok', text: 'Í lokin er 0 mól af S og afgangur af Al.' },
    { id: 'gromm', text: 'Ég reiknaði grömmin út frá mólunum í lokin og setti einingu við.' },
  ],
};

// -------------------------------------------------- 2. grams and percent yield

const CS2 = molarMass('CS₂');
const O2 = molarMass('O₂');
const SO2 = molarMass('SO₂');
const cs2Grams = toDecimals(20, 1);
const o2Grams = toDecimals(30, 1);
const cs2Moles = toFigures(cs2Grams.value / CS2.value);
const o2Moles = toFigures(o2Grams.value / O2.value);
const o2Needed = toFigures(cs2Moles.value * 3);
const so2Moles = toFigures(cs2Moles.value * 2);
const theoretical = toFigures(so2Moles.value * SO2.value);
const actual = toDecimals(29.5, 1);
export const YIELD = { o2Moles, o2Needed, theoretical, actual };

const HEIMTUR: PaperTask = {
  id: 'heimtur',
  heading: 'Frá grömmum að prósentuheimtum',
  task: [
    'Kolefnisdísúlfíð brennur: {CS₂ + 3O₂ → CO₂ + 2SO₂}.',
    `Í hylki eru ${cs2Grams.text} g af CS₂ og ${o2Grams.text} g af O₂. Eftir hvarfið mælast ${actual.text} g af SO₂.`,
  ],
  parts: [
    'Finndu takmarkandi hvarfefni.',
    'Reiknaðu fræðilegar heimtur af SO₂ í grömmum.',
    'Reiknaðu prósentuheimtur.',
  ],
  solution: [
    `a) {${cs2Grams.text} g / ${CS2.text} g/mól = ${cs2Moles.text} mól CS₂}`,
    `{${o2Grams.text} g / ${O2.text} g/mól = ${o2Moles.text} mól O₂}`,
    `Allt CS₂ þarf {${cs2Moles.text} × 3 = ${o2Needed.text} mól O₂}. Til eru ${o2Moles.text} mól, svo nóg er af O₂. CS₂ er takmarkandi.`,
    `b) {${cs2Moles.text} mól CS₂ × 2 = ${so2Moles.text} mól SO₂}`,
    `{${so2Moles.text} mól × ${SO2.text} g/mól = ${theoretical.text} g SO₂}`,
    `c) {${actual.text} g / ${theoretical.text} g × 100%} {= ${toFigures((actual.value / theoretical.value) * 100).text}%}`,
  ],
  checks: [
    { id: 'mol', text: 'Ég breytti báðum hvarfefnum í mól áður en ég bar þau saman.' },
    { id: 'studlar', text: 'Stuðullinn 3 er í samanburðinum í a-lið.' },
    { id: 'takmarkandi', text: 'Ég reiknaði SO₂ út frá takmarkandi hvarfefninu.' },
    { id: 'heimtur', text: 'Ég deildi raunheimtum með fræðilegum heimtum, ekki öfugt.' },
    { id: 'undir', text: 'Ég gáði hvort prósentuheimturnar væru undir 100%.' },
  ],
};

// --------------------------------------------------------- 3. a reason in words

const feMoles = toFigures(10 / molarMass('Fe').value);
const brMoles = toFigures(30 / molarMass('Br₂').value);
export const BROMINE = { feMoles, brMoles, needed: toFigures(feMoles.value * 1.5) };

const SKYRING: PaperTask = {
  id: 'skyring',
  heading: 'Útskýrðu með orðum',
  task: [
    'Járn og bróm hvarfast: {2Fe + 3Br₂ → 2FeBr₃}. Nemandi hefur 10,0 g af Fe og 30,0 g af Br₂. Hann segir: „Minna er til af járni, svo járnið er takmarkandi.“',
  ],
  parts: [
    'Útskýrðu hvers vegna rökin standast ekki.',
    'Hvort efnið er takmarkandi? Sýndu það með útreikningi.',
  ],
  solution: [
    'a) Efnin hvarfast í ákveðnu hlutfalli eftir fjölda einda, ekki eftir grömmum. Br₂-sameind er næstum þrefalt þyngri en járnatóm, svo sameindirnar eru færri en grömmin gefa til kynna. Auk þess þarf 3 Br₂ á móti hverjum 2 Fe.',
    `b) {10,0 g / ${molarMass('Fe').text} g/mól = ${feMoles.text} mól Fe} og {30,0 g / ${molarMass('Br₂').text} g/mól = ${brMoles.text} mól Br₂}.`,
    `Allt járnið þarf {${feMoles.text} × 3/2 = ${BROMINE.needed.text} mól Br₂}, en aðeins ${brMoles.text} mól eru til. Bróm er takmarkandi, þótt þrefalt meira sé af því í grömmum.`,
  ],
  checks: [
    { id: 'eindir', text: 'Ég skrifaði að hlutfallið er á milli einda eða móla, ekki gramma.' },
    { id: 'thungt', text: 'Ég nefndi að Br₂-sameind er þyngri en járnatóm.' },
    { id: 'studlar', text: 'Ég notaði stuðlana 2 og 3 í útreikningnum.' },
    { id: 'svar', text: 'Svarið er bróm.' },
  ],
};

export const PAPER_TASKS: readonly PaperTask[] = [TAFLA, HEIMTUR, SKYRING];
