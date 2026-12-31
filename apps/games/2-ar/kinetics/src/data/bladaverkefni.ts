import { activationEnergies, deltaH, energyText, type Profile } from '@shared/components/Orkurit';
import { type PaperSlot, type PaperTask } from '@shared/components/PaperTasks';
import { formatDecimal } from '@shared/utils';

import { formatSignificant } from '../utils/format';
import { unitForOrder } from './level2-questions';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`), the first with two or
 * three versions, which come in turn as the student practises again. The numbers are this
 * game's own and the answers are worked out from them.
 * Never take a task or a number from a class test, which is confidential.
 */

// -------------------------------------------------------- 1. from a table to k

interface Law {
  k: number;
  order: { a: 0 | 1 | 2; b: 0 | 1 | 2 };
  /** [A], [B] in M: only [A] changes from the first to the second, only [B] to the third. */
  concentrations: readonly (readonly [number, number])[];
}
const LAW: Law = {
  k: 0.5,
  order: { a: 2, b: 1 },
  concentrations: [
    [0.2, 0.3],
    [0.6, 0.3],
    [0.2, 0.6],
  ],
};
const LAW_2: Law = {
  k: 1.5,
  order: { a: 1, b: 1 },
  concentrations: [
    [0.1, 0.2],
    [0.2, 0.2],
    [0.1, 0.6],
  ],
};
const LAW_3: Law = {
  k: 0.8,
  order: { a: 0, b: 2 },
  concentrations: [
    [0.2, 0.1],
    [0.4, 0.1],
    [0.2, 0.3],
  ],
};

const rateBy = ({ k, order }: Law, a: number, b: number) => k * a ** order.a * b ** order.b;
/** The rates follow from the law, so the table cannot disagree with the answer. */
const runsOf = (law: Law) =>
  law.concentrations.map(([a, b]) => ({ a, b, rate: rateBy(law, a, b) }));

export const rateAt = (a: number, b: number) => rateBy(LAW, a, b);
export const RUNS = runsOf(LAW);

export const conc = (value: number) => formatDecimal(value, 2);
export const rateText = (value: number) => formatSignificant(value, 2);
const NEW = 0.4;

/** What differs in words from one law to the next; the numbers follow from the law. */
const rateLaw = (
  id: string,
  law: Law,
  words: {
    equation: string;
    orders: string[];
    law: string;
    divisor: string;
    /** The divisor and the rate at the new concentrations, with the numbers put in. */
    first: string;
    next: string;
    unit: string;
  }
): PaperTask => {
  const [one] = runsOf(law);
  const order = law.order.a + law.order.b;
  return {
    id,
    heading: 'Frá töflu að hraðafasta',
    task: [`Upphafshraði hvarfsins ${words.equation} var mældur þrisvar við sama hitastig.`],
    parts: [
      'Finndu hraðalögmál hvarfsins.',
      'Reiknaðu hraðafastann k og finndu einingu hans.',
      `Hver er hraðinn þegar {[A] = [B] = ${conc(NEW)} M}?`,
    ],
    solution: [
      ...words.orders,
      `{hraði = ${words.law}}`,
      `b) Tölur úr tilraun 1: {k = hraði / ${words.divisor}} {= ${rateText(one.rate)} / ${words.first}} {= ${rateText(law.k)} ${unitForOrder(order)}}`,
      `Einingin er {${words.unit} = ${unitForOrder(order)}}, því heildarstigið er ${order}.`,
      `c) {hraði = ${rateText(law.k)} × ${words.next}} {= ${rateText(rateBy(law, NEW, NEW))} M/s}`,
    ],
    checks: [
      {
        id: 'einn',
        text: 'Ég bar saman tilraunir þar sem aðeins einn styrkur breytist og skrifaði hverjar þær eru.',
      },
      {
        id: 'stig',
        text: 'Ég fann stigin úr töflunni, ekki úr stuðlunum í efnajöfnunni.',
      },
      { id: 'innsetning', text: 'Ég setti tölurnar inn í jöfnuna áður en ég reiknaði k.' },
      { id: 'eining', text: 'Einingin er við k og hún er rétt.' },
      { id: 'hradi', text: 'Útreikningurinn á hraðanum í c-lið sést og svarið er í M/s.' },
    ],
  };
};

export const HRADALOGMAL = rateLaw('hradalogmal', LAW, {
  equation: 'A + 2B → C',
  orders: [
    'a) Í tilraunum 1 og 2 breytist aðeins [A]. Styrkurinn þrefaldast og hraðinn nífaldast. Þar sem {3² = 9} er stigið 2 fyrir A.',
    'Í tilraunum 1 og 3 breytist aðeins [B]. Styrkurinn tvöfaldast og hraðinn tvöfaldast, svo stigið er 1 fyrir B.',
  ],
  law: 'k[A]²[B]',
  divisor: '([A]²[B])',
  first: `(${conc(0.2)}² × ${conc(0.3)})`,
  next: `${conc(NEW)}² × ${conc(NEW)}`,
  unit: '(M/s) / M³',
});
const HRADALOGMAL_2 = rateLaw('hradalogmal-2', LAW_2, {
  equation: '2A + B → C',
  orders: [
    'a) Í tilraunum 1 og 2 breytist aðeins [A]. Styrkurinn tvöfaldast og hraðinn tvöfaldast, svo stigið er 1 fyrir A.',
    'Í tilraunum 1 og 3 breytist aðeins [B]. Styrkurinn þrefaldast og hraðinn þrefaldast, svo stigið er 1 fyrir B.',
  ],
  law: 'k[A][B]',
  divisor: '([A][B])',
  first: `(${conc(0.1)} × ${conc(0.2)})`,
  next: `${conc(NEW)} × ${conc(NEW)}`,
  unit: '(M/s) / M²',
});
const HRADALOGMAL_3 = rateLaw('hradalogmal-3', LAW_3, {
  equation: 'A + B → 2C',
  orders: [
    'a) Í tilraunum 1 og 2 breytist aðeins [A]. Styrkurinn tvöfaldast en hraðinn er óbreyttur, svo stigið er 0 fyrir A.',
    'Í tilraunum 1 og 3 breytist aðeins [B]. Styrkurinn þrefaldast og hraðinn nífaldast. Þar sem {3² = 9} er stigið 2 fyrir B.',
    'Þar sem {[A]⁰ = 1} kemur [A] ekki fyrir í hraðalögmálinu:',
  ],
  law: 'k[B]²',
  divisor: '[B]²',
  first: `${conc(0.1)}²`,
  next: `${conc(NEW)}²`,
  unit: '(M/s) / M²',
});

/** The table each version is given with. */
export const RATE_TABLES = {
  [HRADALOGMAL.id]: RUNS,
  [HRADALOGMAL_2.id]: runsOf(LAW_2),
  [HRADALOGMAL_3.id]: runsOf(LAW_3),
};

// ------------------------------------------------------------- 2. a drawing

export const PROFILE: Profile = [0, 40, 20, 90, -30];
const [ea1, ea2] = activationEnergies(PROFILE);

export const ORKURIT: PaperTask = {
  id: 'orkurit',
  heading: 'Teiknaðu orkurit',
  task: [
    `Hvarf fer fram í tveimur skrefum. Hvarfefnin eru í 0 kJ/mól og milliefnið í ${energyText(PROFILE[2])} kJ/mól. Virkjunarorkan er ${energyText(ea1)} kJ/mól í skrefi 1 og ${energyText(ea2)} kJ/mól í skrefi 2. Fyrir allt hvarfið er {ΔH = ${energyText(deltaH(PROFILE))} kJ/mól}.`,
  ],
  parts: [
    'Teiknaðu orkurit hvarfsins. Merktu hvarfefni, milliefni, myndefni, virkjunarorku beggja skrefa og ΔH.',
    'Hvort skrefið er hraðatakmarkandi? Rökstyddu svarið.',
  ],
  solution: [
    `a) Toppur 1 er í {0 + ${energyText(ea1)} = ${energyText(PROFILE[1])} kJ/mól}. Skref 2 byrjar í milliefninu, svo toppur 2 er í {${energyText(PROFILE[2])} + ${energyText(ea2)} = ${energyText(PROFILE[3])} kJ/mól}. Myndefnin eru í ${energyText(PROFILE[4])} kJ/mól.`,
    'b) Skref 2 er hraðatakmarkandi. Það hefur meiri virkjunarorku og er því hægara.',
  ],
  checks: [
    { id: 'asar', text: 'Ásarnir eru merktir: orka upp og framvinda efnahvarfs til hægri.' },
    { id: 'toppar', text: 'Topparnir eru tveir og milliefnið er í dalnum á milli þeirra.' },
    { id: 'ea', text: 'Örin fyrir Ea í skrefi 2 byrjar í milliefninu, ekki í hvarfefnunum.' },
    { id: 'dh', text: 'Myndefnin eru neðar en hvarfefnin og ΔH er munurinn á þeim.' },
    { id: 'rok', text: 'Ég nefndi virkjunarorkuna þegar ég rökstuddi hvort skrefið er hægara.' },
  ],
};

// --------------------------------------------------------- 3. a reason in words

/** From 25 to 35 °C. Collisions grow with the mean speed, as the root of the temperature. */
const WARM = { from: 25, to: 35 } as const;
export const moreCollisions = Math.sqrt((WARM.to + 273) / (WARM.from + 273)) - 1;

export const SKYRING: PaperTask = {
  id: 'skyring',
  heading: 'Útskýrðu með orðum',
  task: [
    `Hiti á lausn er hækkaður úr ${WARM.from} °C í ${WARM.to} °C. Þá verða árekstrar sameindanna aðeins um ${formatDecimal(moreCollisions * 100, 0)}% tíðari, en hvarfið verður um tvöfalt hraðara.`,
    'Útskýrðu í þremur til fimm setningum hvers vegna hraðinn eykst svona mikið.',
  ],
  solution: [
    'Árekstur leiðir aðeins til efnahvarfs ef sameindirnar hafa næga orku til að komast yfir virkjunarorkuna. Þegar hitinn hækkar eykst meðalhreyfiorka sameindanna. Miklu stærra hlutfall þeirra hefur þá orku yfir Ea. Þess vegna leiða mun fleiri árekstrar til hvarfs á hverri sekúndu, þótt árekstrarnir séu næstum jafn margir og áður.',
  ],
  checks: [
    { id: 'naeg', text: 'Ég nefndi að árekstur þarf næga orku, að minnsta kosti virkjunarorkuna.' },
    { id: 'hreyfiorka', text: 'Ég skrifaði að meðalhreyfiorka sameindanna eykst með hita.' },
    {
      id: 'hlutfall',
      text: 'Ég skrifaði að stærra hlutfall sameindanna hefur þá orku yfir Ea.',
    },
    { id: 'tenging', text: 'Ég tengdi þetta við hraðann: fleiri árekstrar leiða til hvarfs.' },
    {
      id: 'hvati',
      text: 'Ég skrifaði ekki að virkjunarorkan lækki. Hún breytist ekki með hita, en hvati lækkar hana.',
    },
  ],
};

export const PAPER_TASKS: readonly PaperSlot[] = [
  [HRADALOGMAL, HRADALOGMAL_2, HRADALOGMAL_3],
  ORKURIT,
  SKYRING,
];
