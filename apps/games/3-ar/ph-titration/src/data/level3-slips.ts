import { formatDecimal } from '@shared/utils';

import type { Level3Challenge } from './level3-challenges';

/**
 * The numbers part 3's known mistakes produce, and what each mistake is.
 *
 * A wrong first try that lands on one of them is told which mistake it is; any
 * other wrong number gets the problem's hint. Neither gives the answer, which
 * is printed only after a second wrong try (`docs/game-ux-standard.md`).
 *
 * Every number is worked out here from the problem's own givens, never typed
 * in, so a problem whose givens change keeps slips that follow from them.
 * `level3-slips.test.ts` holds that no slip is graded right, that no two of a
 * problem's slips can be mistaken for each other, and that no sentence a first
 * verdict can show contains the answer.
 */
export interface Slip {
  value: number;
  text: string;
}

interface Rule {
  value: (challenge: Level3Challenge) => number;
  text: string;
}

const KW = 1e-14;
const minusLog = (x: number) => -Math.log10(x);
const given = (challenge: Level3Challenge, key: keyof Level3Challenge['givenData']): number => {
  const value = challenge.givenData[key];
  if (typeof value !== 'number') {
    throw new Error(`3. hluti, dæmi ${challenge.id}: gildið ${String(key)} vantar`);
  }
  return value;
};

/** Mól sýru í sýninu, í mmól. */
const acidAmount = (c: Level3Challenge) => given(c, 'analyteMolarity') * given(c, 'analyteVolume');
/** Rúmmál títrants að fyrsta jafngildispunkti, í mL. */
const firstEquivalence = (c: Level3Challenge) => acidAmount(c) / given(c, 'titrantMolarity');
const pKaOf = (c: Level3Challenge) => minusLog(given(c, 'Ka'));

const POH = 'Þetta er pOH. pH = 14,00 − pOH.';
const UNDILUTED = 'Deildu umframmagninu með heildarrúmmálinu: sýninu og basalausninni samanlagt.';

const CONCENTRATION: Rule[] = [
  {
    value: (c) =>
      (given(c, 'titrantMolarity') * given(c, 'analyteVolume')) / given(c, 'equivalenceVolume'),
    text: 'Rúmmálin hafa víxlast. Mólfjöldi basans er styrkur hans sinnum rúmmál hans, og þeim mólfjölda er deilt með rúmmáli sýnisins.',
  },
  {
    value: (c) => (given(c, 'titrantMolarity') * given(c, 'equivalenceVolume')) / 1000,
    text: 'Þetta er mólfjöldinn, ekki styrkurinn. Deildu honum með rúmmáli sýnisins í lítrum.',
  },
];

const RULES: Record<number, Rule[]> = {
  1: CONCENTRATION,
  2: CONCENTRATION,
  3: [
    {
      value: (c) =>
        (given(c, 'titrantMolarity') * given(c, 'analyteVolume')) / given(c, 'analyteMolarity'),
      text: 'Styrkirnir hafa víxlast. Mólfjöldi sýrunnar er styrkur hennar sinnum rúmmál hennar, og honum er deilt með styrk basans.',
    },
    {
      value: (c) => firstEquivalence(c) / 1000,
      text: 'Þetta er rúmmálið í lítrum. Spurt er um millilítra.',
    },
  ],
  4: [
    {
      value: firstEquivalence,
      text: 'Þetta er rúmmálið að fyrsta jafngildispunkti. Við annan jafngildispunkt hafa bæði H⁺ hvarfast, svo það þarf tvöfalt meira af NaOH.',
    },
  ],
  5: [
    {
      value: (c) => 2 * firstEquivalence(c),
      text: 'Þetta er rúmmálið að öðrum jafngildispunkti. Við þann fyrsta hefur aðeins eitt H⁺ hvarfast.',
    },
    {
      value: (c) => 3 * firstEquivalence(c),
      text: 'Þetta er rúmmálið að þriðja jafngildispunkti. Við þann fyrsta hefur aðeins eitt H⁺ hvarfast.',
    },
  ],
  6: [
    {
      value: (c) => given(c, 'pH') - given(c, 'pKa'),
      text: 'Þetta er log af hlutfallinu. Hlutfallið sjálft er 10 í því veldi.',
    },
    {
      value: (c) => 10 ** (given(c, 'pKa') - given(c, 'pH')),
      text: 'Þetta er hlutfallið [NH₄⁺]/[NH₃]. Spurt er um [NH₃]/[NH₄⁺], þar sem basinn er í teljara.',
    },
  ],
  7: [
    {
      value: (c) => minusLog(Math.sqrt(given(c, 'Ka') * given(c, 'analyteMolarity'))),
      text: 'Þetta er pH sýrunnar áður en nokkru NaOH er bætt við. Nú hefur hluti sýrunnar hvarfast og lausnin er stuðpúði.',
    },
  ],
  8: [
    {
      value: (c) => minusLog(given(c, 'analyteMolarity')),
      text: 'Þetta er pH sterkrar sýru af þessum styrk. Maurasýra er veik og klofnar aðeins að litlu leyti, svo [H⁺] er miklu minni en styrkur sýrunnar.',
    },
    {
      value: pKaOf,
      text: 'Þetta er pKₐ. pH er jafnt pKₐ aðeins þegar jafnmikið er af sýrunni og samoka basanum, og hér er enginn basi kominn í flöskuna.',
    },
  ],
  9: [
    {
      value: (c) => {
        const base = given(c, 'titrantMolarity') * given(c, 'titrantAdded');
        return pKaOf(c) + Math.log10((acidAmount(c) - base) / base);
      },
      text: 'Hlutfallið snýr öfugt. Í Henderson-Hasselbalch-jöfnunni er samoka basinn (HCOO⁻) í teljara og sýran (HCOOH) í nefnara.',
    },
    {
      value: (c) =>
        pKaOf(c) +
        Math.log10((given(c, 'titrantMolarity') * given(c, 'titrantAdded')) / acidAmount(c)),
      text: 'Sýran sem hvarfaðist er ekki lengur í lausninni. Dragðu mólfjölda OH⁻ frá upphaflegum mólfjölda sýrunnar áður en þú reiknar hlutfallið.',
    },
    {
      value: pKaOf,
      text: 'Þetta er pKₐ. pH er jafnt pKₐ aðeins þegar jafnmikið er af sýrunni og samoka basanum, og hér er meira komið af basanum en eftir er af sýrunni.',
    },
  ],
  10: [
    {
      value: () => 7,
      text: 'pH er 7 við jafngildispunkt aðeins þegar bæði sýran og basinn eru sterk. Hér er sýran veik, svo samoka basinn gerir lausnina basíska.',
    },
    {
      value: (c) => {
        const volume = given(c, 'analyteVolume') + firstEquivalence(c);
        return minusLog(Math.sqrt((KW / given(c, 'Ka')) * (acidAmount(c) / volume)));
      },
      text: POH,
    },
    {
      value: (c) => 14 - minusLog(Math.sqrt((KW / given(c, 'Ka')) * given(c, 'analyteMolarity'))),
      text: 'Rúmmálið hefur aukist við títrunina, svo styrkur formíatjónarinnar er minni en upphafsstyrkur sýrunnar. Deildu mólfjöldanum með heildarrúmmálinu.',
    },
  ],
  11: [
    {
      value: (c) => minusLog(excessHydroxide(c) / totalVolume(c)),
      text: POH,
    },
    {
      value: (c) =>
        14 - minusLog((given(c, 'titrantMolarity') * given(c, 'titrantAdded')) / totalVolume(c)),
      text: 'Hluti af OH⁻ fór í að hlutleysa sýruna. Aðeins það sem er umfram ræður pH.',
    },
    {
      value: (c) => 14 - minusLog(excessHydroxide(c) / given(c, 'titrantAdded')),
      text: UNDILUTED,
    },
    {
      value: (c) => 14 - minusLog(excessHydroxide(c) / given(c, 'analyteVolume')),
      text: UNDILUTED,
    },
  ],
};

function excessHydroxide(c: Level3Challenge): number {
  return given(c, 'titrantMolarity') * given(c, 'titrantAdded') - acidAmount(c);
}

function totalVolume(c: Level3Challenge): number {
  return given(c, 'analyteVolume') + given(c, 'titrantAdded');
}

/** How far two numbers may be apart and still be the same answer to this problem. */
export function sameAnswer(challenge: Level3Challenge, a: number, b: number): boolean {
  const error = Math.abs(a - b);
  if (challenge.absoluteTolerance !== undefined) return error <= challenge.absoluteTolerance + 1e-9;
  return error <= Math.abs(b) * challenge.tolerance;
}

/** The problem's known mistakes, as numbers. */
export function slipsFor(challenge: Level3Challenge): Slip[] {
  return (RULES[challenge.id] ?? []).map((rule) => ({
    value: rule.value(challenge),
    text: rule.text,
  }));
}

/** The known mistake a wrong answer is, or none. */
export function matchSlip(challenge: Level3Challenge, answer: number): Slip | null {
  if (!Number.isFinite(answer)) return null;
  return slipsFor(challenge).find((slip) => sameAnswer(challenge, answer, slip.value)) ?? null;
}

/** The answer as the last verdict prints it: "0,130 M", "2,87". */
export function answerText(challenge: Level3Challenge): string {
  const number = formatDecimal(challenge.correctAnswer, challenge.answerDecimals);
  return challenge.unit ? `${number} ${challenge.unit}` : number;
}
