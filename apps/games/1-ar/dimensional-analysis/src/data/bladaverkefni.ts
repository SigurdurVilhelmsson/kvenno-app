import { type PaperSlot, type PaperTask, toFigures } from '@shared/components/PaperTasks';
import { formatDecimal } from '@shared/utils';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`), as the autumn course asks
 * for them: every ratio in brackets, the units struck out, and the answer rounded. The numbers
 * are this game's own. Never take a task or a number from a class test, which is confidential.
 */

// ------------------------------------------------------- 1. a chain of ratios

const chainTask = (given: {
  id: string;
  heading: string;
  /** What is measured, with `#` where the quantity stands. */
  sentence: string;
  question: string;
  value: number;
  unit: string;
  target: string;
  /** Each ratio as [top, unit of the top, bottom, unit of the bottom]. */
  ratios: readonly (readonly [number, string, number, string])[];
  turn: string;
}): PaperTask => {
  const { value, unit, target, ratios } = given;
  const start = toFigures(value, 2);
  const raw = ratios.reduce((sum, [top, , bottom]) => (sum * top) / bottom, start.value);
  const exact = Number(raw.toPrecision(10));
  const answer = toFigures(exact, 2);
  return {
    id: given.id,
    heading: given.heading,
    task: [
      given.sentence.replace('#', `{${start.text} ${unit}}`),
      'Settu hvert hlutfall í sviga og strikaðu yfir einingar sem styttast út.',
    ],
    parts: [given.question, 'Hve margir markverðir stafir eiga að vera í svarinu og hvers vegna?'],
    solution: [
      `a) {${start.text} ${unit}} ${ratios
        .map(([top, one, bottom, other]) => `{× (${top} ${one} / ${bottom} ${other})}`)
        .join(' ')} {= ${formatDecimal(exact)} ${target}}`,
      `Einingarnar sem styttast út standa einu sinni ofan við strik og einu sinni neðan við. Eftir er ${target}.`,
      `b) Mælda talan ${start.text} hefur tvo markverða stafi. Tölurnar í hlutföllunum eru skilgreindar og takmarka ekki svarið. Svarið hefur því tvo markverða stafi: {${answer.text} ${target}}.`,
    ],
    checks: [
      { id: 'svigar', text: 'Hvert hlutfall er í sviga, með einingum bæði uppi og niðri.' },
      { id: 'strik', text: 'Ég strikaði yfir einingarnar sem styttast út.' },
      { id: 'snua', text: given.turn },
      { id: 'stafir', text: 'Svarið er námundað að tveimur markverðum stöfum.' },
    ],
  };
};

const CHAIN: readonly PaperTask[] = [
  chainTask({
    id: 'vindur',
    heading: 'Frá m/s í km/klst',
    sentence: 'Í stormi mælist vindhraðinn #.',
    question: 'Breyttu vindhraðanum í km/klst.',
    value: 24,
    unit: 'm/s',
    target: 'km/klst',
    ratios: [
      [1, 'km', 1000, 'm'],
      [3600, 's', 1, 'klst'],
    ],
    turn: 'Sekúndur standa uppi í seinna hlutfallinu, svo þær styttist út á móti s í m/s.',
  }),
  chainTask({
    id: 'krani',
    heading: 'Frá mL/s í L/klst',
    sentence: 'Krani lekur og úr honum renna #.',
    question: 'Hve margir lítrar renna úr krananum á hverri klukkustund?',
    value: 1.5,
    unit: 'mL/s',
    target: 'L/klst',
    ratios: [
      [1, 'L', 1000, 'mL'],
      [3600, 's', 1, 'klst'],
    ],
    turn: 'Sekúndur standa uppi í seinna hlutfallinu, svo þær styttist út á móti s í mL/s.',
  }),
  chainTask({
    id: 'lyf',
    heading: 'Frá mg/klst í g á sólarhring',
    sentence: 'Dæla gefur sjúklingi # af lyfi.',
    question: 'Hve mörg grömm af lyfinu fær sjúklingurinn á sólarhring?',
    value: 75,
    unit: 'mg/klst',
    target: 'g/sólarhring',
    ratios: [
      [1, 'g', 1000, 'mg'],
      [24, 'klst', 1, 'sólarhringur'],
    ],
    turn: 'Klukkustundir standa uppi í seinna hlutfallinu, svo þær styttist út á móti klst í mg/klst.',
  }),
];

// ---------------------------------------------------------------- 2. density

const METALS = [
  { name: 'ál', of: 'áli', density: 2.7 },
  { name: 'sink', of: 'sinki', density: 7.14 },
  { name: 'kopar', of: 'kopar', density: 8.96 },
] as const;

const densityTask = (given: {
  id: string;
  metal: (typeof METALS)[number];
  before: number;
  after: number;
  mass: number;
  block: number;
}): PaperTask => {
  const before = toFigures(given.before);
  const after = toFigures(given.after);
  const volume = toFigures(after.value - before.value);
  const mass = toFigures(given.mass);
  const density = toFigures(mass.value / volume.value);
  const block = toFigures(given.block);
  const table = METALS.map((metal) => `${metal.name} ${toFigures(metal.density).text}`).join(', ');
  return {
    id: given.id,
    heading: 'Hvaða málmur er þetta?',
    task: [
      `Málmstykki vegur ${mass.text} g. Í mæliglasi eru ${before.text} mL af vatni. Þegar stykkið er komið á kaf stendur vatnið í ${after.text} mL.`,
      `Eðlismassi málma í g/mL: ${table}.`,
    ],
    parts: [
      'Reiknaðu eðlismassann. Úr hvaða málmi er stykkið?',
      `Hvert er rúmmál ${block.text} g af sama málmi? Notaðu eðlismassann sem hlutfall.`,
    ],
    solution: [
      `a) {V = ${after.text} mL − ${before.text} mL} {= ${volume.text} mL}`,
      `{d = m / V = ${mass.text} g / ${volume.text} mL} {= ${density.text} g/mL}. Stykkið er úr ${given.metal.of}.`,
      `b) {${block.text} g} {× (1 mL / ${density.text} g)} {= ${toFigures(block.value / density.value).text} mL}`,
      'Hlutfallinu er snúið við, svo g styttist út og mL verði eftir.',
    ],
    checks: [
      { id: 'mismunur', text: 'Rúmmálið er munurinn á aflestrunum, ekki seinni aflesturinn.' },
      { id: 'jafna', text: 'Jafnan d = m / V er á blaðinu áður en tölurnar eru settar inn.' },
      { id: 'snua', text: 'Í b) stendur g í nefnara, svo það styttist út.' },
      { id: 'einingar', text: 'Einingar eru við allar tölur.' },
    ],
  };
};

const DENSITY: readonly PaperTask[] = [
  densityTask({
    id: 'malmur-al',
    metal: METALS[0],
    before: 32.0,
    after: 46.0,
    mass: 37.8,
    block: 125,
  }),
  densityTask({
    id: 'malmur-zn',
    metal: METALS[1],
    before: 25.5,
    after: 35.5,
    mass: 71.4,
    block: 250,
  }),
  densityTask({
    id: 'malmur-cu',
    metal: METALS[2],
    before: 40.0,
    after: 52.5,
    mass: 112,
    block: 500,
  }),
];

// -------------------------------------------------------- 3. find the mistake

const mistakeTask = (given: {
  id: string;
  what: string;
  value: number;
  /** `m²` and `cm²`, and the power the length's ratio is raised to. */
  from: string;
  to: string;
  power: 2 | 3;
  shape: string;
}): PaperTask => {
  const { from, to, power } = given;
  const value = toFigures(given.value, 2);
  const factor = 100 ** power;
  const wrong = formatDecimal(value.value * 100);
  const right = Number((value.value * factor).toPrecision(8));
  const sup = power === 2 ? '²' : '³';
  /** A space in a number of five figures or more, as the game writes them. */
  const spaced = (n: number) =>
    n < 10_000 ? String(n) : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return {
    id: given.id,
    heading: 'Finndu villuna',
    task: [
      `${given.what} er {${value.text} ${from}}. Nemandi breytti því í ${to} og skrifaði:`,
      `{${value.text} ${from}} {× (100 cm / 1 m)} {= ${wrong} ${to}}`,
    ],
    parts: [
      'Hvernig sést á einingunum að þetta er ekki rétt?',
      'Reiknaðu rétt svar.',
      `Útskýrðu með teikningu eða orðum hvers vegna talan er ekki 100.`,
    ],
    solution: [
      `a) Aðeins eitt m styttist út. Eftir er {${power === 2 ? 'm · cm' : 'm² · cm'}}, sem er ekki ${to}.`,
      `b) Hlutfallið þarf að vera í ${power === 2 ? 'öðru' : 'þriðja'} veldi, bæði talan og einingin: {100${sup} = ${spaced(factor)}}.`,
      `{${value.text} ${from}} {× (${spaced(factor)} ${to} / 1 ${from})} {= ${spaced(right)} ${to}}`,
      `c) ${given.shape}`,
    ],
    checks: [
      { id: 'einingar', text: 'Ég skrifaði hvaða eining verður eftir hjá nemandanum.' },
      {
        id: 'veldi',
        text: `Bæði talan og einingin í hlutfallinu eru í ${power === 2 ? 'öðru' : 'þriðja'} veldi.`,
      },
      { id: 'skyring', text: 'Skýringin segir hvers vegna, ekki aðeins að það eigi að vera svo.' },
    ],
  };
};

const MISTAKE: readonly PaperTask[] = [
  mistakeTask({
    id: 'villa-flatarmal',
    what: 'Flatarmál plötu',
    value: 0.35,
    from: 'm²',
    to: 'cm²',
    power: 2,
    shape:
      'Ferningur sem er 1 m á kant er 100 cm á hvorn veg. Í hann komast 100 raðir með 100 reitum í hverri, og hver reitur er 1 cm².',
  }),
  mistakeTask({
    id: 'villa-rummal',
    what: 'Rúmmál kassa',
    value: 0.024,
    from: 'm³',
    to: 'cm³',
    power: 3,
    shape:
      'Teningur sem er 1 m á kant er 100 cm á lengd, breidd og hæð. Í hann komast {100 · 100 · 100} teningar sem eru 1 cm³ hver.',
  }),
];

export const PAPER_TASKS: readonly PaperSlot[] = [CHAIN, DENSITY, MISTAKE];
