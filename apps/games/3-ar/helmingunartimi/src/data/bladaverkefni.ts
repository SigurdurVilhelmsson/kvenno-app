import {
  type PaperSlot,
  type PaperTask,
  toDecimals,
  toFigures,
} from '@shared/components/PaperTasks';
import { formatDecimal, formatScientific } from '@shared/utils';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`): the curve drawn, how much
 * is left, and an age, with a word on what carbon-14 can date.
 * The numbers are this game's own, and each step is worked out from the numbers printed before it.
 * Never take a task or a number from a class test, which is confidential.
 */

// ------------------------------------------------- 1. the curve drawn

/** Technetium-99m: what there is at the start, and the half-life in hours. */
export const CURVE = { amount: 80, half: 6, end: 24 } as const;

export const FERILL: PaperTask = {
  id: 'ferill',
  heading: 'Teiknaðu ferilinn',
  task: [
    `Sýni af teknetíumi-99m gefur ${CURVE.amount} MBq. Helmingunartíminn er ${CURVE.half} klst.`,
  ],
  parts: [
    'Gerðu töflu yfir virknina eftir 0, 6, 12, 18 og 24 klst. og teiknaðu feril.',
    'Lestu af ferlinum hve mikil virknin er eftir 9 klst.',
    'Nemandi segir: „Helmingurinn fer á 6 klst., svo allt er farið eftir 12 klst.“ Hvað er rangt við þetta?',
  ],
  solution: [
    'a) Virknin helmingast á hverjum 6 klst.: {80 MBq}, {40 MBq}, {20 MBq}, {10 MBq} og {5 MBq}. Ferillinn er hér fyrir ofan. Hann er brattastur fyrst og verður æ flatari.',
    'b) Um {28 MBq}. Gildið er fyrir neðan miðjuna milli 40 og 20, því ferillinn er boginn og ekki bein lína.',
    'c) Á hverjum helmingunartíma fer helmingurinn af því sem er eftir, ekki helmingurinn af því sem var í byrjun. Eftir 12 klst. er því fjórðungur eftir, {20 MBq}. Hver kjarni á alltaf sömu líkur á að sundrast, hve lengi sem hann hefur beðið.',
  ],
  checks: [
    { id: 'tafla', text: 'Hvert gildi í töflunni minni er helmingur þess sem var á undan.' },
    { id: 'asar', text: 'Ég merkti ásana með heiti og einingu.' },
    { id: 'bogi', text: 'Ferillinn minn er boginn og snertir ekki núllið.' },
    { id: 'aflestur', text: 'Gildið sem ég las eftir 9 klst. er milli 25 og 30 MBq.' },
    { id: 'rok', text: 'Í c-lið sagði ég að helmingurinn er af því sem er eftir.' },
  ],
};

// ------------------------------------------------- 2. how much is left

interface Left {
  id: string;
  /** After `af`. */
  dative: string;
  half: number;
  halfText: string;
  /** `14 dagar`, `35 dagar eru liðnir` and the unit of k. */
  words: { half: string; passed: string; unit: string };
  time: number;
  start: number;
  use: string;
}

function leftTask({ id, dative, half, halfText, words, time, start, use }: Left): PaperTask {
  const k = toDecimals(0.693 / half, 4);
  const power = toDecimals(k.value * time, 3);
  const share = toDecimals(Math.exp(-power.value), 3);
  const mass = toFigures(start * share.value);
  const tenth = toFigures(2.303 / k.value);
  return {
    id,
    heading: 'Hve mikið er eftir?',
    task: [
      `${use} Helmingunartíminn er ${halfText} ${words.half}. Í byrjun eru {${formatDecimal(start, 2)} mg} af ${dative}.`,
    ],
    parts: [
      'Reiknaðu hraðafastann k.',
      `Hve mörg mg eru eftir þegar ${formatDecimal(time, 1)} ${words.passed}?`,
      'Hvenær er tíundi hluti eftir?',
    ],
    solution: [
      `a) {k = 0,693 / t½}: {0,693 / ${halfText} = ${k.text}} ${words.unit}`,
      `b) {N = N₀ · e^(−kt)}. Fyrst er {kt}: {${k.text} · ${formatDecimal(time, 1)} = ${power.text}}. Þá er {e^(−${power.text}) = ${share.text}}.`,
      `{${formatDecimal(start, 2)} · ${share.text} = ${mass.text} mg}`,
      `c) Þá er {N/N₀ = 0,10} og {kt = −ln 0,10 = 2,303}. Tíminn er {2,303 / ${k.text} = ${tenth.text}} ${words.half}.`,
      `Þetta stenst: Eftir þrjá helmingunartíma er {12,5 %} eftir og eftir fjóra {6,25 %}, svo svarið á að vera þar á milli.`,
    ],
    checks: [
      { id: 'k', text: 'Ég skrifaði einingu með k.' },
      { id: 'eining', text: 'Tíminn og k eru í sömu tímaeiningu.' },
      { id: 'veldi', text: 'Ég hafði mínus í veldinu og fékk tölu milli 0 og 1.' },
      { id: 'logri', text: 'Ég notaði ln í c-lið.' },
      { id: 'mat', text: 'Ég mat svarið með því að telja helmingunartíma.' },
    ],
  };
}

// ------------------------------------------------- 3. an age

interface Age {
  id: string;
  sample: string;
  percent: number;
  question: string;
  answer: string;
  reason: string;
}

function ageTask({ id, sample, percent, question, answer, reason }: Age): PaperTask {
  const k = Number((0.693 / 5730).toPrecision(3));
  const ln = toDecimals(-Math.log(percent / 100), 3);
  const age = Number((ln.value / k).toPrecision(3));
  const years = String(age).replace(/\B(?=(\d{3})+$)/g, age < 10000 ? '' : ' ');
  return {
    id,
    heading: 'Aldur með kolefni-14',
    task: [
      `${sample} Í sýninu eru {${formatDecimal(percent, 1)} %} af því kolefni-14 sem er í lifandi veru. Helmingunartími þess er 5730 ár.`,
    ],
    parts: ['Hve gamalt er sýnið?', question],
    solution: [
      `a) {k = 0,693 / 5730 = ${formatScientific(k, 3)}} á ári`,
      `{ln(N/N₀) = −kt}, svo {kt = −ln ${formatDecimal(percent / 100, 3)} = ${ln.text}}.`,
      `{${ln.text} / (${formatScientific(k, 3)})} {= ${years} ár}`,
      `Þetta stenst: ${percent > 50 ? `Meira en helmingur er eftir, svo sýnið er yngra en einn helmingunartími.` : `Minna en helmingur en meira en fjórðungur er eftir, svo aldurinn er milli eins og tveggja helmingunartíma.`}`,
      `b) ${answer}`,
    ],
    checks: [
      { id: 'k', text: 'Ég reiknaði k út frá helmingunartímanum.' },
      { id: 'hlutfall', text: 'Ég skrifaði hlutfallið N/N₀ sem tugabrot en ekki prósentu.' },
      { id: 'mat', text: 'Ég bar aldurinn saman við helmingunartímann.' },
      { id: 'rok', text: reason },
    ],
  };
}

const DAYS = { half: 'dagar', passed: 'dagar eru liðnir', unit: 'á dag' };

export const PAPER_TASKS: readonly PaperSlot[] = [
  FERILL,
  [
    leftTask({
      id: 'eftir',
      dative: 'fosfór-32',
      half: 14.29,
      halfText: '14,29',
      words: DAYS,
      time: 35,
      start: 6.0,
      use: 'Fosfór-32 er notaður til að merkja erfðaefni.',
    }),
    leftTask({
      id: 'eftir-2',
      dative: 'joði-131',
      half: 8.04,
      halfText: '8,04',
      words: DAYS,
      time: 20,
      start: 2.5,
      use: 'Joð-131 er notað gegn sjúkdómum í skjaldkirtli.',
    }),
    leftTask({
      id: 'eftir-3',
      dative: 'kóbalti-60',
      half: 5.27,
      halfText: '5,27',
      words: { half: 'ár', passed: 'ár eru liðin', unit: 'á ári' },
      time: 12,
      start: 9.0,
      use: 'Kóbalt-60 er notað í geislameðferð.',
    }),
  ],
  [
    ageTask({
      id: 'aldur',
      sample: 'Viðarkol finnast í gömlu eldstæði.',
      percent: 71,
      question:
        'Hvers vegna er ekki hægt að finna aldur 70 milljóna ára gamals beins með kolefni-14?',
      answer:
        '70 milljón ár eru meira en 12 000 helmingunartímar. Kolefni-14 hefur helmingast svo oft að ekkert mælanlegt er eftir. Aðferðin dugar á sýni sem eru yngri en um 50 000 ára.',
      reason: 'Í b-lið bar ég aldur beinsins saman við helmingunartímann.',
    }),
    ageTask({
      id: 'aldur-2',
      sample: 'Skinnpjatla finnst í þurrum helli.',
      percent: 38,
      question:
        'Hvers vegna er ekki hægt að finna aldur hrauns með því að mæla kolefni-14 í berginu?',
      answer:
        'Aðferðin byggist á því að lifandi verur taka stöðugt til sín kolefni-14 og hætta því þegar þær deyja. Bergið hefur aldrei verið lifandi, svo engin klukka fór af stað í því. Aldur hraunsins má hins vegar finna ef gróður hefur brunnið undir því.',
      reason: 'Í b-lið nefndi ég hvenær upptaka á kolefni-14 hættir.',
    }),
  ],
];
