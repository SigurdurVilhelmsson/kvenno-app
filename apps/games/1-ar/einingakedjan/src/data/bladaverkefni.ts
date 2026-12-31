import { molarMass, toDecimals, toFigures, type PaperTask } from '@shared/components/PaperTasks';
import { formatScientific } from '@shared/utils';

/**
 * The three tasks of Leystu á blaði (`@shared/components/PaperTasks`). The numbers are this
 * game's own, and each step is worked out from the numbers printed before it. Never take a task
 * or a number from a class test, which is confidential.
 */

// ----------------------------------------------------------- 1. grams to grams

const OXIDE = molarMass('Al₂O₃');
const AL = molarMass('Al');
const oxideGrams = toDecimals(40, 1);
const oxideMoles = toFigures(oxideGrams.value / OXIDE.value);
const alMoles = toFigures((oxideMoles.value * 4) / 2);
const alGrams = toFigures(alMoles.value * AL.value);

const GROMM: PaperTask = {
  id: 'gromm',
  heading: 'Frá grömmum í grömm',
  task: [
    'Ál er unnið úr áloxíði með rafgreiningu: {2Al₂O₃ → 4Al + 3O₂}.',
    `Hve mörg grömm af áli fást úr ${oxideGrams.text} g af áloxíði? Skrifaðu keðju og strikaðu yfir einingar sem styttast út.`,
  ],
  solution: [
    'Leiðin er: grömm af Al₂O₃ → mól af Al₂O₃ → mól af Al → grömm af Al.',
    `{${oxideGrams.text} g Al₂O₃} {× 1 mól Al₂O₃ / ${OXIDE.text} g Al₂O₃} {= ${oxideMoles.text} mól Al₂O₃}`,
    `{${oxideMoles.text} mól Al₂O₃} {× 4 mól Al / 2 mól Al₂O₃} {= ${alMoles.text} mól Al}`,
    `{${alMoles.text} mól Al} {× ${AL.text} g Al / 1 mól Al} {= ${alGrams.text} g Al}`,
    'Það er eins að skrifa þetta sem eina langa keðju.',
  ],
  checks: [
    { id: 'einingar', text: 'Eining og efni standa við hverja tölu.' },
    { id: 'stytting', text: 'Einingarnar styttast út og aðeins g af Al standa eftir.' },
    { id: 'hlutfall', text: 'Mólhlutfallið 4 á móti 2 er úr stilltu jöfnunni.' },
    { id: 'stafir', text: 'Svarið er með þremur markverðum stöfum.' },
  ],
};

// -------------------------------------------------------- 2. grams to molecules

const METHANE = molarMass('CH₄');
const methaneGrams = toDecimals(12, 1);
const methaneMoles = toFigures(methaneGrams.value / METHANE.value);
const waterMoles = toFigures(methaneMoles.value * 2);

const SAMEINDIR: PaperTask = {
  id: 'sameindir',
  heading: 'Frá grömmum að fjölda sameinda',
  task: [
    'Metan brennur: {CH₄ + 2O₂ → CO₂ + 2H₂O}.',
    `Hve margar vatnssameindir myndast þegar ${methaneGrams.text} g af metani brenna?`,
  ],
  parts: ['Skrifaðu fyrst leiðina með orðum eða örvum.', 'Reiknaðu svo, eitt skref í einu.'],
  solution: [
    'a) grömm af CH₄ → mól af CH₄ → mól af H₂O → sameindir af H₂O',
    `b) {${methaneGrams.text} g CH₄} {× 1 mól CH₄ / ${METHANE.text} g CH₄} {= ${methaneMoles.text} mól CH₄}`,
    `{${methaneMoles.text} mól CH₄} {× 2 mól H₂O / 1 mól CH₄} {= ${waterMoles.text} mól H₂O}`,
    `{${waterMoles.text} mól H₂O} {× 6,022 × 10²³ sameindir / 1 mól} {= ${formatScientific(waterMoles.value * 6.022e23, 3)} sameindir}`,
  ],
  checks: [
    { id: 'leid', text: 'Leiðin er skrifuð áður en ég byrja að reikna.' },
    { id: 'mol', text: 'Ég fór í gegnum mól á milli efnanna, ekki beint úr grömmum.' },
    { id: 'tvo', text: 'Ég margfaldaði með 2, því 2 mól af H₂O myndast úr 1 móli af CH₄.' },
    { id: 'staerd', text: 'Ég gáði hvort svarið væri mjög há tala, eins og fjöldi sameinda er.' },
  ],
};

// ------------------------------------------------------------ 3. find the error

const LIME = molarMass('CaCO₃');
const CO2 = molarMass('CO₂');
const limeGrams = toDecimals(15, 1);
export const wrongLime = toFigures(limeGrams.value * LIME.value);
const limeMoles = toFigures(limeGrams.value / LIME.value);

const VILLA: PaperTask = {
  id: 'villa',
  heading: 'Finndu villuna',
  task: [
    'Kalksteinn er hitaður: {CaCO₃ → CaO + CO₂}. Nemandi ætlar að finna hve mörg grömm af CO₂ myndast úr 15,0 g af CaCO₃. Hann byrjar svona:',
    `{${limeGrams.text} g CaCO₃} {× ${LIME.text} g CaCO₃ / 1 mól CaCO₃} {= ${wrongLime.text} mól CaCO₃}`,
  ],
  parts: [
    'Hvað er rangt? Sýndu það með einingunum.',
    'Hvernig sést á stærð tölunnar að hún getur ekki staðist?',
    'Ljúktu dæminu rétt.',
  ],
  solution: [
    'a) Stuðullinn snýr öfugt. {g × g / mól} verður {g²/mól}, svo grömmin styttast ekki út.',
    `b) Eitt mól af CaCO₃ vegur um 100 g. Í 15 g er því minna en eitt mól, ekki ${wrongLime.text} mól.`,
    `c) {${limeGrams.text} g CaCO₃} {× 1 mól CaCO₃ / ${LIME.text} g CaCO₃} {= ${limeMoles.text} mól CaCO₃}`,
    `Hlutfallið er 1 á móti 1, svo ${limeMoles.text} mól af CO₂ myndast: {${limeMoles.text} mól × ${CO2.text} g/mól} {= ${toFigures(limeMoles.value * CO2.value).text} g CO₂}`,
  ],
  checks: [
    { id: 'snua', text: 'Ég skrifaði að stuðullinn snýr öfugt.' },
    { id: 'einingar', text: 'Ég sýndi hvaða eining kemur út úr röngu keðjunni.' },
    { id: 'staerd', text: 'Ég bar svarið saman við massa eins móls.' },
    { id: 'rett', text: 'Rétta keðjan er öll á blaðinu, alla leið í grömm af CO₂.' },
  ],
};

export const PAPER_TASKS: readonly PaperTask[] = [GROMM, SAMEINDIR, VILLA];
