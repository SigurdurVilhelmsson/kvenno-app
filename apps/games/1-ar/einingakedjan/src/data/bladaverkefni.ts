import {
  molarMass,
  type PaperSlot,
  type PaperTask,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';
import { formatScientific } from '@shared/utils';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`), the calculations with two
 * or three versions, which come in turn as the student practises again. The numbers are this
 * game's own, and each step is worked out from the numbers printed before it. Never take a task
 * or a number from a class test, which is confidential.
 */

// ----------------------------------------------------------- 1. grams to grams

interface Side {
  formula: string;
  coefficient: number;
}

/** Grams of one substance to moles of another, a step a line. */
const steps = (grams: number, from: Side, to: Side) => {
  const mass = molarMass(from.formula);
  const start = toDecimals(grams, 1);
  const moles = toFigures(start.value / mass.value);
  const made = toFigures((moles.value * to.coefficient) / from.coefficient);
  return {
    grams: start.text,
    made,
    lines: [
      `{${start.text} g ${from.formula}} {× 1 mól ${from.formula} / ${mass.text} g ${from.formula}} {= ${moles.text} mól ${from.formula}}`,
      `{${moles.text} mól ${from.formula}} {× ${to.coefficient} mól ${to.formula} / ${from.coefficient} mól ${from.formula}} {= ${made.text} mól ${to.formula}}`,
    ],
  };
};

const gramTask = (given: {
  id: string;
  intro: string;
  question: (grams: string) => string;
  grams: number;
  from: Side;
  to: Side;
}): PaperTask => {
  const { from, to } = given;
  const { grams, made, lines } = steps(given.grams, from, to);
  const mass = molarMass(to.formula);
  return {
    id: given.id,
    heading: 'Frá grömmum í grömm',
    task: [
      given.intro,
      `${given.question(grams)} Skrifaðu keðju og strikaðu yfir einingar sem styttast út.`,
    ],
    solution: [
      `Leiðin er: grömm af ${from.formula} → mól af ${from.formula} → mól af ${to.formula} → grömm af ${to.formula}.`,
      ...lines,
      `{${made.text} mól ${to.formula}} {× ${mass.text} g ${to.formula} / 1 mól ${to.formula}} {= ${toFigures(made.value * mass.value).text} g ${to.formula}}`,
      'Það er eins að skrifa þetta sem eina langa keðju.',
    ],
    checks: [
      { id: 'einingar', text: 'Eining og efni standa við hverja tölu.' },
      {
        id: 'stytting',
        text: `Einingarnar styttast út og aðeins g af ${to.formula} standa eftir.`,
      },
      {
        id: 'hlutfall',
        text: `Mólhlutfallið ${to.coefficient} á móti ${from.coefficient} er úr stilltu jöfnunni.`,
      },
      { id: 'stafir', text: 'Svarið er með þremur markverðum stöfum.' },
    ],
  };
};

const GROMM: readonly PaperTask[] = [
  gramTask({
    id: 'gromm',
    intro: 'Ál er unnið úr áloxíði með rafgreiningu: {2Al₂O₃ → 4Al + 3O₂}.',
    question: (grams) => `Hve mörg grömm af áli fást úr ${grams} g af áloxíði?`,
    grams: 40,
    from: { formula: 'Al₂O₃', coefficient: 2 },
    to: { formula: 'Al', coefficient: 4 },
  }),
  gramTask({
    id: 'gromm-2',
    intro: 'Vetni er unnið úr metani og vatnsgufu: {CH₄ + H₂O → CO + 3H₂}.',
    question: (grams) => `Hve mörg grömm af vetni fást úr ${grams} g af metani?`,
    grams: 24,
    from: { formula: 'CH₄', coefficient: 1 },
    to: { formula: 'H₂', coefficient: 3 },
  }),
  gramTask({
    id: 'gromm-3',
    intro: 'Járn má vinna úr járngrýti með vetni: {Fe₃O₄ + 4H₂ → 3Fe + 4H₂O}.',
    question: (grams) => `Hve mörg grömm af járni fást með ${grams} g af vetni?`,
    grams: 12,
    from: { formula: 'H₂', coefficient: 4 },
    to: { formula: 'Fe', coefficient: 3 },
  }),
];

// -------------------------------------------------------- 2. grams to molecules

const moleculeTask = (given: {
  id: string;
  intro: string;
  question: (grams: string) => string;
  grams: number;
  from: Side;
  to: Side;
  ratioCheck: string;
}): PaperTask => {
  const { from, to } = given;
  const { grams, made, lines } = steps(given.grams, from, to);
  return {
    id: given.id,
    heading: 'Frá grömmum að fjölda sameinda',
    task: [given.intro, given.question(grams)],
    parts: ['Skrifaðu fyrst leiðina með orðum eða örvum.', 'Reiknaðu svo, eitt skref í einu.'],
    solution: [
      `a) grömm af ${from.formula} → mól af ${from.formula} → mól af ${to.formula} → sameindir af ${to.formula}`,
      `b) ${lines[0]}`,
      lines[1],
      `{${made.text} mól ${to.formula}} {× 6,022 × 10²³ sameindir / 1 mól} {= ${formatScientific(made.value * 6.022e23, 3)} sameindir}`,
    ],
    checks: [
      { id: 'leid', text: 'Leiðin er skrifuð áður en ég byrja að reikna.' },
      { id: 'mol', text: 'Ég fór í gegnum mól á milli efnanna, ekki beint úr grömmum.' },
      { id: 'tvo', text: given.ratioCheck },
      {
        id: 'staerd',
        text: 'Ég gáði hvort svarið væri mjög há tala, eins og fjöldi sameinda er.',
      },
    ],
  };
};

const SAMEINDIR: readonly PaperTask[] = [
  moleculeTask({
    id: 'sameindir',
    intro: 'Metan brennur: {CH₄ + 2O₂ → CO₂ + 2H₂O}.',
    question: (grams) => `Hve margar vatnssameindir myndast þegar ${grams} g af metani brenna?`,
    grams: 12,
    from: { formula: 'CH₄', coefficient: 1 },
    to: { formula: 'H₂O', coefficient: 2 },
    ratioCheck: 'Ég margfaldaði með 2, því 2 mól af H₂O myndast úr 1 móli af CH₄.',
  }),
  moleculeTask({
    id: 'sameindir-2',
    intro: 'Etanól brennur: {C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O}.',
    question: (grams) => `Hve margar vatnssameindir myndast þegar ${grams} g af etanóli brenna?`,
    grams: 20,
    from: { formula: 'C₂H₅OH', coefficient: 1 },
    to: { formula: 'H₂O', coefficient: 3 },
    ratioCheck: 'Ég margfaldaði með 3, því 3 mól af H₂O myndast úr 1 móli af C₂H₅OH.',
  }),
  moleculeTask({
    id: 'sameindir-3',
    intro: 'Ammóníak er búið til úr nitri og vetni: {N₂ + 3H₂ → 2NH₃}.',
    question: (grams) =>
      `Hve margar ammóníaksameindir myndast úr ${grams} g af vetni, ef nóg er af nitri?`,
    grams: 15,
    from: { formula: 'H₂', coefficient: 3 },
    to: { formula: 'NH₃', coefficient: 2 },
    ratioCheck: 'Ég margfaldaði með 2/3, því 2 mól af NH₃ myndast úr 3 mólum af H₂.',
  }),
];

// ------------------------------------------------------------ 3. find the error

const LIME = molarMass('CaCO₃');
const CO2 = molarMass('CO₂');
const limeGrams = toDecimals(15, 1);
const wrongLime = toFigures(limeGrams.value * LIME.value);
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

const AZIDE = molarMass('NaN₃');
const N2 = molarMass('N₂');
const azideGrams = toDecimals(10, 1);
const azideMoles = toFigures(azideGrams.value / AZIDE.value);
const n2Moles = toFigures((azideMoles.value * 3) / 2);

const VILLA_2: PaperTask = {
  id: 'villa-2',
  heading: VILLA.heading,
  task: [
    'Natríumasíð í loftpúða brotnar niður: {2NaN₃ → 2Na + 3N₂}. Nemandi ætlar að finna hve mörg grömm af N₂ myndast úr 10,0 g af NaN₃. Hann byrjar svona:',
    `{${azideGrams.text} g NaN₃} {× 1 mól NaN₃ / ${AZIDE.text} g NaN₃} {= ${azideMoles.text} mól NaN₃}`,
    `{${azideMoles.text} mól NaN₃} {× 2 mól NaN₃ / 3 mól N₂} {= ${toFigures((azideMoles.value * 2) / 3).text} mól N₂}`,
  ],
  parts: [
    'Hvað er rangt? Sýndu það með einingunum.',
    'Hvernig sést á jöfnunni að talan er of lág?',
    'Ljúktu dæminu rétt.',
  ],
  solution: [
    'a) Fyrra skrefið er rétt. Í seinna skrefinu snýr mólhlutfallið öfugt. Mól af NaN₃ eru bæði í tölunni á undan og fyrir ofan strikið, svo þau styttast ekki út.',
    `b) Í jöfnunni myndast 3 N₂ úr hverjum 2 NaN₃. Mólin af N₂ eiga því að vera fleiri en ${azideMoles.text}, ekki færri.`,
    `c) {${azideMoles.text} mól NaN₃} {× 3 mól N₂ / 2 mól NaN₃} {= ${n2Moles.text} mól N₂}`,
    `{${n2Moles.text} mól N₂} {× ${N2.text} g N₂ / 1 mól N₂} {= ${toFigures(n2Moles.value * N2.value).text} g N₂}`,
  ],
  checks: [
    { id: 'snua', text: 'Ég skrifaði að mólhlutfallið snýr öfugt.' },
    { id: 'einingar', text: 'Ég sýndi að mól af NaN₃ styttast ekki út í röngu keðjunni.' },
    { id: 'staerd', text: 'Ég bar mólin af N₂ saman við mólin af NaN₃.' },
    { id: 'rett', text: 'Rétta keðjan er öll á blaðinu, alla leið í grömm af N₂.' },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [GROMM, SAMEINDIR, [VILLA, VILLA_2]];
