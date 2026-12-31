import { activationEnergies, deltaH, energyText, type Profile } from '@shared/components/Orkurit';
import { formatDecimal } from '@shared/utils';

import { formatSignificant } from '../utils/format';
import { unitForOrder } from './level2-questions';

/**
 * Leystu á blaði: three tasks solved on paper, then compared with a model answer (a sample for
 * Siggi to judge, 2026-12-31). The class's tests ask for working, drawings and reasons, which
 * the other sections cannot mark. Nothing here is graded or counted: the student ticks what is
 * on the paper.
 *
 * The numbers are this game's own and the answers are worked out from them. Never take a task or
 * a number from a class test, which is confidential.
 */

/** The section's name, on its menu card, its bar and its result. */
export const BLAD_TITLE = 'Leystu á blaði';

export interface PaperTask {
  id: 'hradalogmal' | 'orkurit' | 'skyring';
  heading: string;
  /** The task, a paragraph each. */
  task: readonly string[];
  /** What is asked for, lettered, where it is more than one thing. */
  parts?: readonly string[];
  /** The model answer, a line each. `{…}` keeps an expression on one line. */
  solution: readonly string[];
  /** What the paper should show. Each stands on its own, so it can also be listed as missing. */
  checks: readonly { id: string; text: string }[];
}

// -------------------------------------------------------- 1. from a table to k

const K = 0.5;
const ORDER = { a: 2, b: 1 } as const;
export const rateAt = (a: number, b: number) => K * a ** ORDER.a * b ** ORDER.b;

/** [A], [B] in M. The rates follow from the law, so the table cannot disagree with the answer. */
export const RUNS = (
  [
    [0.2, 0.3],
    [0.6, 0.3],
    [0.2, 0.6],
  ] as const
).map(([a, b]) => ({ a, b, rate: rateAt(a, b) }));

export const conc = (value: number) => formatDecimal(value, 2);
export const rateText = (value: number) => formatSignificant(value, 2);
const NEW = 0.4;
const [one] = RUNS;

export const HRADALOGMAL: PaperTask = {
  id: 'hradalogmal',
  heading: 'Frá töflu að hraðafasta',
  task: ['Upphafshraði hvarfsins A + 2B → C var mældur þrisvar við sama hitastig.'],
  parts: [
    'Finndu hraðalögmál hvarfsins.',
    'Reiknaðu hraðafastann k og finndu einingu hans.',
    `Hver er hraðinn þegar {[A] = [B] = ${conc(NEW)} M}?`,
  ],
  solution: [
    'a) Í tilraunum 1 og 2 breytist aðeins [A]. Styrkurinn þrefaldast og hraðinn nífaldast. Þar sem {3² = 9} er stigið 2 fyrir A.',
    'Í tilraunum 1 og 3 breytist aðeins [B]. Styrkurinn tvöfaldast og hraðinn tvöfaldast, svo stigið er 1 fyrir B.',
    '{hraði = k[A]²[B]}',
    `b) Tölur úr tilraun 1: {k = hraði / ([A]²[B])} {= ${rateText(one.rate)} / (${conc(one.a)}² × ${conc(one.b)})} {= ${conc(K)} ${unitForOrder(ORDER.a + ORDER.b)}}`,
    'Einingin er {(M/s) / M³ = M⁻²s⁻¹}, því heildarstigið er 3.',
    `c) {hraði = ${conc(K)} × ${conc(NEW)}² × ${conc(NEW)}} {= ${rateText(rateAt(NEW, NEW))} M/s}`,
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
    `a) Tindur 1 er í {0 + ${energyText(ea1)} = ${energyText(PROFILE[1])} kJ/mól}. Skref 2 byrjar í milliefninu, svo tindur 2 er í {${energyText(PROFILE[2])} + ${energyText(ea2)} = ${energyText(PROFILE[3])} kJ/mól}. Myndefnin eru í ${energyText(PROFILE[4])} kJ/mól.`,
    'b) Skref 2 er hraðatakmarkandi. Það hefur meiri virkjunarorku og er því hægara.',
  ],
  checks: [
    { id: 'asar', text: 'Ásarnir eru merktir: orka upp og framvinda efnahvarfs til hægri.' },
    { id: 'tindar', text: 'Tindarnir eru tveir og milliefnið er í dalnum á milli þeirra.' },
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

export const PAPER_TASKS: readonly PaperTask[] = [HRADALOGMAL, ORKURIT, SKYRING];
