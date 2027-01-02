import type { PaperSlot, PaperTask } from '@shared/components/PaperTasks';
import { elementAt } from '@shared/data/periodic-table';

/**
 * The three places of Leystu á blaði (`@shared/components/PaperTasks`). The atoms are this game's
 * own, and every count is worked out from Z, A and the charge. Never take a task or a number from
 * a class test, which is confidential.
 */

// --------------------------------------------------- 1. counting the particles

/** An atom or an ion: atomic number, mass number, charge. */
type Nuclide = readonly [z: number, a: number, charge: number];

const digits = (n: number, set: string) => [...String(n)].map((d) => set[Number(d)]).join('');
const up = (n: number) => digits(n, '⁰¹²³⁴⁵⁶⁷⁸⁹');
const chargeText = (charge: number) =>
  charge === 0
    ? ''
    : `${Math.abs(charge) === 1 ? '' : up(Math.abs(charge))}${charge > 0 ? '⁺' : '⁻'}`;
const written = ([z, a, charge]: Nuclide) => `${up(a)}${elementAt(z).symbol}${chargeText(charge)}`;

const countTask = (id: string, known: readonly [Nuclide, Nuclide], hidden: Nuclide): PaperTask => {
  const [z, a, charge] = hidden;
  const line = (nuclide: Nuclide) => {
    const [protons, mass, q] = nuclide;
    return `{${written(nuclide)}}: ${protons} róteindir, {${mass} − ${protons} = ${mass - protons}} nifteindir og ${
      q === 0
        ? `${protons} rafeindir, því atómið er óhlaðið`
        : `{${protons} ${q > 0 ? '−' : '+'} ${Math.abs(q)} = ${protons - q}} rafeindir`
    }.`;
  };
  return {
    id,
    heading: 'Teldu eindirnar',
    task: [
      'Hér eru þrjár jónir. Talan uppi vinstra megin er massatalan. Sætistöluna finnur þú í lotukerfinu.',
      `Um þriðju jónina er aðeins vitað að í henni eru ${z} róteindir, ${a - z} nifteindir og ${z - charge} rafeindir.`,
    ],
    parts: [
      `Hve margar róteindir, nifteindir og rafeindir eru í {${written(known[0])}} og {${written(known[1])}}?`,
      'Hvert er tákn þriðju jónarinnar, með massatölu og hleðslu?',
      'Hvað af þessu þrennu ræður því hvaða frumefni jónin er af? Útskýrðu.',
    ],
    solution: [
      `a) ${line(known[0])}`,
      line(known[1]),
      `b) Frumefni ${z} er ${elementAt(z).name}. Massatalan er {${z} + ${a - z} = ${a}}. Hleðslan er fjöldi róteinda mínus fjöldi rafeinda, {${z} − ${z - charge}}. Táknið er {${written(hidden)}}.`,
      'c) Fjöldi róteinda. Ef nifteindum fjölgar verður til önnur samsæta af sama frumefni. Ef rafeindum fjölgar eða fækkar verður til jón af sama frumefni.',
    ],
    checks: [
      { id: 'nifteindir', text: 'Ég dró sætistöluna frá massatölunni til að finna nifteindirnar.' },
      {
        id: 'hledsla',
        text: 'Rafeindirnar eru færri en róteindirnar í jákvæðri jón og fleiri í neikvæðri.',
      },
      { id: 'takn', text: 'Massatala og hleðsla eru báðar á tákninu í b).' },
      { id: 'skyring', text: 'Ég skrifaði hvað breytist þegar nifteindum eða rafeindum fjölgar.' },
    ],
  };
};

const COUNT: readonly PaperTask[] = [
  countTask(
    'talning-1',
    [
      [30, 66, 2],
      [34, 80, -2],
    ],
    [19, 41, 1]
  ),
  countTask(
    'talning-2',
    [
      [13, 27, 3],
      [35, 79, -1],
    ],
    [12, 26, 2]
  ),
  countTask(
    'talning-3',
    [
      [47, 107, 1],
      [16, 34, -2],
    ],
    [9, 19, -1]
  ),
];

// ----------------------------------------- 2. mass number against atomic mass

const MASS: PaperTask = {
  id: 'massatala',
  heading: 'Massatala eða atómmassi?',
  task: [
    'Í lotukerfinu stendur 63,55 við kopar. Nemandi segir: „Í koparatómi eru þá 34,55 nifteindir, því 63,55 − 29 = 34,55.“',
  ],
  parts: [
    'Hvað er rangt við þetta?',
    'Útskýrðu muninn á sætistölu, massatölu og atómmassa.',
    'Í náttúrunni eru tvær samsætur kopars, ⁶³Cu og ⁶⁵Cu. Af hvorri er meira? Hvernig sést það á tölunni 63,55?',
  ],
  solution: [
    'a) Nifteindir eru heilar eindir, svo í hverju atómi er heil tala af þeim. 63,55 er meðaltal margra atóma en ekki massatala eins þeirra.',
    'b) Sætistalan er fjöldi róteinda og er alltaf sú sama fyrir sama frumefni. Massatalan er fjöldi róteinda og nifteinda í einu atómi og er alltaf heil tala. Atómmassinn er meðalmassi atóma frumefnisins eins og þau eru í náttúrunni, þar sem algengari samsætur vega þyngra.',
    'c) Meira er af ⁶³Cu. Ef jafn mikið væri af báðum væri meðaltalið 64. Talan 63,55 er nær 63, svo léttari samsætan er algengari.',
  ],
  checks: [
    { id: 'heil', text: 'Ég skrifaði að fjöldi nifteinda í atómi er alltaf heil tala.' },
    { id: 'medaltal', text: 'Ég skrifaði að atómmassinn er meðaltal samsætna.' },
    { id: 'thrennt', text: 'Skýringin nær yfir allar þrjár tölurnar.' },
    { id: 'samanburdur', text: 'Í c) bar ég 63,55 saman við 63 og 65, eða við meðaltalið 64.' },
  ],
};

// --------------------------------------------- 3. the group and the ion's charge

const ionTask = (given: {
  id: string;
  metal: { z: number; group: string; charge: number };
  nonmetal: { z: number; group: string; charge: number };
}): PaperTask => {
  const metal = elementAt(given.metal.z);
  const other = elementAt(given.nonmetal.z);
  const loses = given.metal.charge;
  const gains = -given.nonmetal.charge;
  const ion = (symbol: string, charge: number) => `${symbol}${chargeText(charge)}`;
  const words = ['', 'eina', 'tvær', 'þrjár'];
  const count = (n: number) => `${words[n]} ${n === 1 ? 'rafeind' : 'rafeindir'}`;
  const noble = (z: number, charge: number) => elementAt(z - charge).name;
  return {
    id: given.id,
    heading: 'Frá sæti í lotukerfinu til jónar',
    task: [`Finndu ${metal.symbol} og ${other.symbol} í lotukerfinu.`],
    parts: [
      'Hvað heita frumefnin, í hvaða flokki og lotu eru þau og hvað kallast flokkarnir?',
      'Hvaða jón myndar hvort frumefni? Útskýrðu með fjölda gildisrafeinda.',
      'Hver er formúla efnisins sem jónirnar mynda?',
    ],
    solution: [
      `a) ${metal.symbol} er ${metal.name}, í flokki ${metal.group} og lotu ${metal.period}. Flokkurinn heitir ${given.metal.group}.`,
      `${other.symbol} er ${other.name}, í flokki ${other.group} og lotu ${other.period}. Flokkurinn heitir ${given.nonmetal.group}.`,
      `b) ${metal.symbol} hefur ${count(loses)} á ysta hvolfi, gefur frá sér ${count(loses)} og verður {${ion(metal.symbol, loses)}}. Jónin hefur jafn margar rafeindir og ${noble(metal.z, loses)}.`,
      `${other.symbol} hefur ${['', '', '', '', '', 'fimm', 'sex', 'sjö'][8 - gains]} rafeindir á ysta hvolfi, tekur við ${n(gains)} og verður {${ion(other.symbol, -gains)}}. Jónin hefur jafn margar rafeindir og ${noble(other.z, -gains)}.`,
      `c) {${formula(metal.symbol, loses, other.symbol, gains)}}. Samanlögð hleðsla jónanna er þá núll.`,
    ],
    checks: [
      { id: 'flokkur', text: 'Flokkarnir eru nefndir með heiti og númeri.' },
      { id: 'gildi', text: 'Ég notaði fjölda gildisrafeinda til að skýra hleðsluna.' },
      { id: 'edalgas', text: 'Ég nefndi eðalgasið sem hefur jafn margar rafeindir og jónin.' },
      { id: 'nulli', text: 'Ég gáði hvort hleðslurnar í formúlunni leggjast saman í núll.' },
    ],
  };
};

/** `einni rafeind`, after `tekur við`. */
const n = (count: number) => ['', 'einni rafeind', 'tveimur rafeindum', 'þremur rafeindum'][count];

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
function formula(metal: string, plus: number, other: string, minus: number): string {
  const by = gcd(plus, minus);
  const sub = (count: number) => (count === 1 ? '' : digits(count, '₀₁₂₃₄₅₆₇₈₉'));
  return metal + sub(minus / by) + other + sub(plus / by);
}

const ION: readonly PaperTask[] = [
  ionTask({
    id: 'jon-1',
    metal: { z: 38, group: 'jarðalkalímálmar', charge: 2 },
    nonmetal: { z: 35, group: 'halógenar', charge: -1 },
  }),
  ionTask({
    id: 'jon-2',
    metal: { z: 37, group: 'alkalímálmar', charge: 1 },
    nonmetal: { z: 53, group: 'halógenar', charge: -1 },
  }),
];

export const PAPER_TASKS: readonly PaperSlot[] = [COUNT, MASS, ION];
