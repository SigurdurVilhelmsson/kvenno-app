import { molarMass, toDecimals, toFigures, type PaperTask } from '@shared/components/PaperTasks';
import { formatScientific } from '@shared/utils';

/**
 * The three tasks of Leystu á blaði (`@shared/components/PaperTasks`). The numbers are this
 * game's own, and each step is worked out from the numbers printed before it. Never take a task
 * or a number from a class test, which is confidential.
 */

const AVOGADRO = 6.022e23;

// ------------------------------------------------------------ 1. grams to atoms

const UREA = molarMass('CO(NH₂)₂');
const ureaGrams = toDecimals(25, 1);
const ureaMoles = toFigures(ureaGrams.value / UREA.value);
/** Worked on from what is printed: 2,51 × 10²³ sameindir. */
const molecules = Number((ureaMoles.value * AVOGADRO).toPrecision(3));

const ATOM: PaperTask = {
  id: 'atom',
  heading: 'Frá grömmum að fjölda atóma',
  task: [`Þvagefni, CO(NH₂)₂, er notað í áburð. Í poka eru ${ureaGrams.text} g af því.`],
  parts: ['Hve margar sameindir af þvagefni eru í pokanum?', 'Hve mörg nituratóm eru þar?'],
  solution: [
    `a) {M = 12,01 + 16,00 + 2 × 14,01} {+ 4 × 1,008} {= ${UREA.text} g/mól}`,
    `{n = ${ureaGrams.text} g / ${UREA.text} g/mól} {= ${ureaMoles.text} mól}`,
    `{${ureaMoles.text} mól} {× 6,022 × 10²³ sameindir/mól} {= ${formatScientific(molecules, 3)} sameindir}`,
    `b) Í hverri sameind eru 2 nituratóm: {2 × ${formatScientific(molecules, 3)}} {= ${formatScientific(2 * molecules, 3)} nituratóm}`,
  ],
  checks: [
    { id: 'molmassi', text: 'Útreikningurinn á mólmassanum sést, með 4 H og 2 N.' },
    { id: 'mol', text: 'Ég reiknaði mólin áður en ég notaði tölu Avogadrosar.' },
    { id: 'einingar', text: 'Einingar eru við allar tölur og þær styttast rétt út.' },
    { id: 'tvo', text: 'Í b-lið margfaldaði ég með 2, því 2 N eru í hverri sameind.' },
  ],
};

// ----------------------------------------------------- 2. which sample has more

const WATER = molarMass('H₂O');
const CO2 = molarMass('CO₂');
const waterGrams = toDecimals(12, 1);
const co2Grams = toDecimals(14, 1);
const waterMoles = toFigures(waterGrams.value / WATER.value);
const co2Moles = toFigures(co2Grams.value / CO2.value);
export const oxygenIn = { water: waterMoles.value, co2: 2 * co2Moles.value };

const SAMANBURDUR: PaperTask = {
  id: 'samanburdur',
  heading: 'Í hvoru sýninu eru fleiri súrefnisatóm?',
  task: [
    `Í glasi A eru ${waterGrams.text} g af vatni, H₂O. Í glasi B eru ${co2Grams.text} g af koldíoxíði, CO₂.`,
    'Finndu í hvoru glasinu eru fleiri súrefnisatóm. Sýndu alla útreikninga.',
  ],
  solution: [
    `A: {${waterGrams.text} g / ${WATER.text} g/mól} {= ${waterMoles.text} mól H₂O}. Í hverri sameind er 1 O, svo þetta eru ${waterMoles.text} mól O.`,
    `B: {${co2Grams.text} g / ${CO2.text} g/mól} {= ${co2Moles.text} mól CO₂}. Í hverri sameind eru 2 O, svo þetta eru {2 × ${co2Moles.text}} {= ${toDecimals(oxygenIn.co2, 3).text} mól O}.`,
    'Í glasi A eru fleiri súrefnisatóm, þótt minna sé í því í grömmum. Fjöldi atóma fylgir mólunum, svo ekki þarf að reikna atómin sjálf.',
  ],
  checks: [
    { id: 'baedi', text: 'Ég breytti grömmum í mól fyrir bæði efnin.' },
    { id: 'atom', text: 'Ég margfaldaði mól CO₂ með 2 til að fá mól súrefnisatóma.' },
    { id: 'svar', text: 'Svarið er heil setning: í glasi A eru fleiri súrefnisatóm.' },
    { id: 'rok', text: 'Ég bar saman mól af súrefnisatómum, ekki grömm.' },
  ],
};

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

export const PAPER_TASKS: readonly PaperTask[] = [ATOM, SAMANBURDUR, SKYRING];
