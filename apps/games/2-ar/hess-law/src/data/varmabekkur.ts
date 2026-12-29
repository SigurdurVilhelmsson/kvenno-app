/**
 * Varmatilraunin: the bench for the class lab "Tilraun 1 — Orka í efnahvörfum"
 * (EFNA2EH05, January), its second part: NaOH and NH₄NO₃ dissolved in 100 mL of
 * water in a weighed 250 mL beaker. The two salts, the steps, the table's
 * columns, the two specific heats and the two accepted values are the
 * worksheet's own, so the screen and the paper the class fills in say the same
 * thing (`docs/game-ux-standard.md`, lab bench).
 *
 * Nothing here is a typed answer. What the bench shows is a set of written
 * readings, and every answer is worked out from them the way the worksheet has
 * the class do it. The one thing the readings are built from is the accepted
 * value itself: the temperature change is what that value gives in this beaker,
 * less the share `HEAT_EXCHANGED` that passes between the beaker and the room.
 * So the measured value comes out below the accepted one, as it does in class,
 * and the worksheet's last question has something to explain.
 */
import { printDecimal, molarMassOf, parseStudentNumber } from '@shared/utils';

import { fig3 } from './heat-problem';

/**
 * The worksheet's specific heats, J/(g·°C). The game's own problems use the
 * book's 4,184 for water; the bench keeps the worksheet's number, since the
 * class calculates with it.
 */
export const C_WATER = 4.18;
export const C_GLASS = 0.84;

/**
 * The share of the heat that has passed between the beaker and the room by the
 * time the extreme temperature is read. An assumption, not a measurement: an
 * open, uninsulated beaker loses a few percent in the minute or two a salt
 * takes to dissolve.
 */
export const HEAT_EXCHANGED = 0.08;

export type SaltId = 'naoh' | 'nh4no3';

export interface Salt {
  id: SaltId;
  /** As printed. */
  formula: string;
  /** As `molarMassOf` reads it. */
  plain: string;
  /** The dissolving, as the worksheet writes it. */
  equation: string;
  /** Viðurkennt gildi for the dissolving, kJ/mól, from the worksheet. */
  accepted: number;
  /** How much the worksheet says to weigh out, in its words: "u.þ.b. 4 g". */
  about: string;
  /** The readings, as the balance and the thermometer show them. */
  beaker: string;
  withWater: string;
  saltMass: string;
  startTemp: string;
}

export const SALTS: Salt[] = [
  {
    id: 'naoh',
    formula: 'NaOH',
    plain: 'NaOH',
    equation: 'NaOH(s) → Na⁺(aq) + OH⁻(aq)',
    accepted: -44.27,
    about: '4 g',
    beaker: '112,45',
    withWater: '212,05',
    saltMass: '4,10',
    startTemp: '21,5',
  },
  {
    id: 'nh4no3',
    formula: 'NH₄NO₃',
    plain: 'N2H4O3',
    equation: 'NH₄NO₃(s) → NH₄⁺(aq) + NO₃⁻(aq)',
    accepted: 25.69,
    about: '10,0 g',
    beaker: '108,92',
    withWater: '208,60',
    saltMass: '10,02',
    startTemp: '21,3',
  },
];

export const saltById = (id: SaltId): Salt => SALTS.find((salt) => salt.id === id)!;

const num = parseStudentNumber;
const round = (value: number, decimals: number) => Number(value.toFixed(decimals));

// ------------------------------------------------- what the readings give

/** Mólmassi, g/mól, to the two decimals the screen prints and the class uses. */
export const molarMass = (salt: Salt): number => round(molarMassOf(salt.plain), 2);

/** Massi vatns: the beaker with water, less the beaker. */
export const waterMass = (salt: Salt): number => round(num(salt.withWater) - num(salt.beaker), 2);

/** Massi lausnar: the water and the salt together. */
export const solutionMass = (salt: Salt): number => round(waterMass(salt) + num(salt.saltMass), 2);

export const moles = (salt: Salt): number => num(salt.saltMass) / molarMass(salt);

/** True for the salt whose solution warms. */
export const warms = (salt: Salt): boolean => salt.accepted < 0;

/**
 * The temperature change at the extreme, to the thermometer's 0,1 °C: the
 * accepted heat for this much salt, less the share exchanged with the room,
 * spread over the solution and the glass.
 */
export function peakChange(salt: Salt): number {
  const heat = -salt.accepted * 1000 * moles(salt) * (1 - HEAT_EXCHANGED);
  const capacity = C_WATER * solutionMass(salt) + C_GLASS * num(salt.beaker);
  return round(heat / capacity, 1);
}

/** Seconds after the salt went in at which the thermometer is read. */
export const SERIES_TIMES = [30, 60, 90, 120, 150, 180] as const;
/**
 * How far along the change the solution is at each of those times: it climbs to
 * the extreme while the salt dissolves and then drifts back toward the room.
 */
export const SERIES_SHAPE = [0.52, 0.86, 1, 0.99, 0.96, 0.93] as const;

export interface Reading {
  /** Seconds after the salt went in; 0 is the reading before it. */
  time: number;
  temp: number;
}

/** The thermometer read every half minute, the starting temperature first. */
export function temperatureSeries(salt: Salt): Reading[] {
  const start = num(salt.startTemp);
  const peak = peakChange(salt);
  return [
    { time: 0, temp: start },
    ...SERIES_TIMES.map((time, i) => ({ time, temp: round(start + peak * SERIES_SHAPE[i], 1) })),
  ];
}

/** Lokahiti: the highest temperature reached, or the lowest where the solution cools. */
export function endTemp(salt: Salt): number {
  const temps = temperatureSeries(salt).map((reading) => reading.temp);
  return warms(salt) ? Math.max(...temps) : Math.min(...temps);
}

/** ΔT = lokahiti − upphafshiti. */
export const deltaT = (salt: Salt): number => round(endTemp(salt) - num(salt.startTemp), 1);

/** q(lausn) = c(vatn) × m(lausn) × ΔT, in whole J, as the screen prints it. */
export const qSolution = (salt: Salt): number =>
  Math.round(C_WATER * solutionMass(salt) * deltaT(salt));

/** q(gler) = c(gler) × m(bikarglas) × ΔT, in whole J. */
export const qGlass = (salt: Salt): number => Math.round(C_GLASS * num(salt.beaker) * deltaT(salt));

/** q(heild): the two printed parts added, so the sum on screen adds up. */
export const qTotal = (salt: Salt): number => qSolution(salt) + qGlass(salt);

/** Mældur upplausnarvermi, kJ/mól: the heat the dissolving gave off or took up, per mole. */
export const deltaH = (salt: Salt): number => -qTotal(salt) / 1000 / moles(salt);

/** That value as the screen prints it, to three figures. */
export const deltaHShown = (salt: Salt): number => Number(deltaH(salt).toPrecision(3));

/**
 * Munur, in percent, by the worksheet's comparison with the accepted value.
 * Worked from the printed ΔH, so the line on screen can be redone by hand.
 * Negative where the measured value is the smaller in size.
 */
export const difference = (salt: Salt): number =>
  ((deltaHShown(salt) - salt.accepted) / salt.accepted) * 100;

// ------------------------------------------------------------------ printing

const d = printDecimal;
export const grams = (value: number): string => d(value, 2);
export const degrees = (value: number): string => d(value, 1);
export const joules = (value: number): string => d(Math.round(value), 0);
/** Whole joules as kJ, to the joule. */
export const kilojoules = (joulesValue: number): string => d(joulesValue / 1000, 3);
/** A number that may be negative, in brackets where it follows an operator. */
const bracketed = (text: string): string => (text.startsWith('−') ? `(${text})` : text);
/** Mólfjöldi to four figures. */
export const molesShown = (salt: Salt): string => d(Number(moles(salt).toPrecision(4)), 4);
export const acceptedShown = (salt: Salt): string =>
  `${salt.accepted > 0 ? '+' : ''}${d(salt.accepted, 2)}`;
export const deltaHText = (salt: Salt): string => fig3(deltaHShown(salt), true);
export const differenceText = (salt: Salt): string => d(difference(salt), 1);

// -------------------------------------------------------------------- items

/** What the student is asked at the bench for one salt, in the worksheet's order. */
export type ItemType = 'masses' | 'temperature' | 'heat' | 'enthalpy' | 'difference';

export interface BenchItem {
  type: ItemType;
  salt: Salt;
}

const ITEM_ORDER: ItemType[] = ['masses', 'temperature', 'heat', 'enthalpy', 'difference'];

export const BENCH_ITEMS: BenchItem[] = SALTS.flatMap((salt) =>
  ITEM_ORDER.map((type) => ({ type, salt }))
);

const indexOf = (salt: SaltId, type: ItemType): number =>
  BENCH_ITEMS.findIndex((item) => item.salt.id === salt && item.type === type);

/**
 * The three predictions, each before the item it bears on. None is counted.
 * `outcome` is the option that happens.
 */
export interface Prediction {
  id: 'naoh-stefna' | 'opid-bikarglas' | 'nh4no3-stefna';
  /** The item this prediction stands before. */
  before: number;
  salt: Salt;
  question: string;
  options: { id: string; label: string }[];
  outcome: string;
  explanation: string;
}

const DIRECTION_OPTIONS = [
  { id: 'haekkar', label: 'Það hækkar' },
  { id: 'obreytt', label: 'Það breytist ekki' },
  { id: 'laekkar', label: 'Það lækkar' },
];

export const PREDICTIONS: Prediction[] = [
  {
    id: 'naoh-stefna',
    before: indexOf('naoh', 'temperature'),
    salt: saltById('naoh'),
    question: 'Þú hellir NaOH í vatnið og hrærir. Hvað verður um hitastig vatnsins?',
    options: DIRECTION_OPTIONS,
    outcome: 'haekkar',
    explanation:
      'Hitastigið hækkar. Þegar NaOH leysist upp losnar varmi og hann fer í að hita lausnina og bikarglasið.',
  },
  {
    id: 'opid-bikarglas',
    before: indexOf('naoh', 'difference'),
    salt: saltById('naoh'),
    question:
      'Bikarglasið er opið og óeinangrað. Hvernig heldurðu að mælda gildið sé miðað við viðurkennda gildið?',
    options: [
      { id: 'staerra', label: 'Stærra að tölugildi' },
      { id: 'jafnt', label: 'Jafnstórt' },
      { id: 'minna', label: 'Minna að tölugildi' },
    ],
    outcome: 'minna',
    explanation:
      'Mælda gildið er minna að tölugildi. Hluti varmans fer úr heitu bikarglasinu út í loftið og borðið áður en hæsta hitastigi er náð, svo að ΔT mælist minna en það ætti að vera.',
  },
  {
    id: 'nh4no3-stefna',
    before: indexOf('nh4no3', 'temperature'),
    salt: saltById('nh4no3'),
    question: 'Þú hellir NH₄NO₃ í vatnið og hrærir. Hvað verður um hitastig vatnsins?',
    options: DIRECTION_OPTIONS,
    outcome: 'laekkar',
    explanation:
      'Hitastigið lækkar. Þegar NH₄NO₃ leysist upp tekur upplausnin til sín varma og hann kemur úr lausninni og bikarglasinu.',
  },
];

// ------------------------------------------------------------------ grading

/**
 * How far a calculated answer may be from the bench's. ΔT is read to two
 * figures, so a student who rounds each step to two figures is as right as one
 * who keeps them all, and on these readings that moves an answer by up to
 * 1,6 %. The nearest wrong method, the water's mass used for the solution's, is
 * 3,9 % off. `varmabekkur.test.ts` holds both.
 */
export const TOLERANCE = 0.02;
/** Munur is a small difference of two close numbers, so it is graded in percentage points. */
export const DIFFERENCE_POINTS = 1.5;

export interface Verdict {
  right: boolean;
  /** Said after a first wrong try: what to look at, never the answer. */
  hint: string;
  /**
   * The entry is not a number, so it cannot be marked at all. The bench asks
   * for it again with `hint` under the fields, and no try is used.
   */
  ask?: boolean;
}

const RIGHT: Verdict = { right: true, hint: '' };
const wrong = (hint: string): Verdict => ({ right: false, hint });
const ask = (hint: string): Verdict => ({ right: false, hint, ask: true });
const UNREADABLE = 'Ég gat ekki lesið töluna. Skrifaðu hana með kommu, til dæmis 2,5.';

const near = (value: number, target: number, tolerance = TOLERANCE): boolean =>
  Number.isFinite(value) && Math.abs(value - target) <= Math.abs(target) * tolerance;
/** A reading or a sum of readings: right to half its last digit. */
const same = (value: number, target: number, decimals: number): boolean =>
  Number.isFinite(value) && Math.abs(value - target) <= 0.5 * 10 ** -decimals + 1e-9;

export interface MassesEntry {
  water: string;
  solution: string;
}

export function judgeMasses(salt: Salt, entry: MassesEntry): Verdict {
  const water = num(entry.water);
  const solution = num(entry.solution);
  if (!Number.isFinite(water) || !Number.isFinite(solution)) return ask(UNREADABLE);
  if (!same(water, waterMass(salt), 2)) {
    return wrong(
      same(water, num(salt.withWater), 2)
        ? 'Þetta er massi bikarglassins með vatninu. Dragðu massa tóma bikarglassins frá.'
        : 'Massi vatns er massi bikarglassins með vatni að frádregnum massa tóma bikarglassins.'
    );
  }
  if (!same(solution, solutionMass(salt), 2)) {
    return wrong(
      same(solution, waterMass(salt), 2)
        ? 'Massi vatns er réttur. Lausnin er vatnið og saltið saman, svo að massi saltsins bætist við.'
        : 'Massi vatns er réttur. Massi lausnar er massi vatns að viðbættum massa saltsins.'
    );
  }
  return RIGHT;
}

export interface TemperatureEntry {
  end: string;
  deltaT: string;
}

export function judgeTemperature(salt: Salt, entry: TemperatureEntry): Verdict {
  const end = num(entry.end);
  const change = num(entry.deltaT);
  if (!Number.isFinite(end) || !Number.isFinite(change)) return ask(UNREADABLE);
  if (!same(end, endTemp(salt), 1)) {
    return wrong(
      warms(salt)
        ? 'Lokahitinn er hæsta hitastigið sem lausnin nær, áður en hún fer að kólna aftur.'
        : 'Lausnin kólnar, svo að lokahitinn er lægsta hitastigið sem hún nær, áður en hún fer að hitna aftur.'
    );
  }
  const target = deltaT(salt);
  if (!same(change, target, 1)) {
    if (same(-change, target, 1)) {
      return wrong(
        warms(salt)
          ? 'Lokahitinn er réttur. ΔT = lokahiti − upphafshiti. Lausnin hitnaði, svo að ΔT er jákvætt.'
          : 'Lokahitinn er réttur. ΔT = lokahiti − upphafshiti. Lausnin kólnaði, svo að ΔT er neikvætt.'
      );
    }
    return wrong('Lokahitinn er réttur. ΔT = lokahiti − upphafshiti.');
  }
  return RIGHT;
}

export interface HeatEntry {
  solution: string;
  glass: string;
  total: string;
}

const SIGN_OF_Q = (salt: Salt): string =>
  warms(salt)
    ? 'Tölugildið er rétt en formerkið ekki. Lausnin og bikarglasið hitnuðu, svo að ΔT og q eru jákvæð.'
    : 'Tölugildið er rétt en formerkið ekki. Lausnin og bikarglasið kólnuðu, svo að ΔT og q eru neikvæð.';

export function judgeHeat(salt: Salt, entry: HeatEntry): Verdict {
  const solution = num(entry.solution);
  const glass = num(entry.glass);
  const total = num(entry.total);
  if (![solution, glass, total].every(Number.isFinite)) return ask(UNREADABLE);
  const change = deltaT(salt);

  const qs = qSolution(salt);
  if (!near(solution, qs)) {
    if (near(-solution, qs)) return wrong(SIGN_OF_Q(salt));
    if (near(solution * 1000, qs)) return wrong('q(lausn) er rétt í kJ. Skráðu það í J.');
    if (near(solution, C_WATER * waterMass(salt) * change)) {
      return wrong(
        'Þú notaðir massa vatnsins. Saltið er hluti af lausninni: notaðu massa lausnar í q(lausn).'
      );
    }
    return wrong('q(lausn) = c(vatn) × m(lausn) × ΔT, með c(vatn) = 4,18 J/(g·°C).');
  }

  const qg = qGlass(salt);
  if (!near(glass, qg)) {
    if (near(-glass, qg)) return wrong(`q(lausn) er rétt. ${SIGN_OF_Q(salt)}`);
    if (near(glass * 1000, qg))
      return wrong('q(lausn) er rétt og q(gler) er rétt í kJ. Skráðu það í J.');
    if (near(glass, C_GLASS * solutionMass(salt) * change)) {
      return wrong(
        'q(lausn) er rétt. Í q(gler) á massi tóma bikarglassins að standa, ekki massi lausnarinnar.'
      );
    }
    if (near(glass, C_WATER * num(salt.beaker) * change)) {
      return wrong('q(lausn) er rétt. Í q(gler) er eðlisvarmi glers notaður: 0,84 J/(g·°C).');
    }
    return wrong(
      'q(lausn) er rétt. q(gler) = c(gler) × m(bikarglas) × ΔT, með c(gler) = 0,84 J/(g·°C).'
    );
  }

  if (!near(total, qTotal(salt))) {
    return wrong('q(lausn) og q(gler) eru rétt. q(heild) er summa þeirra.');
  }
  return RIGHT;
}

export interface EnthalpyEntry {
  moles: string;
  deltaH: string;
}

export function judgeEnthalpy(salt: Salt, entry: EnthalpyEntry): Verdict {
  const amount = num(entry.moles);
  const value = num(entry.deltaH);
  if (!Number.isFinite(amount) || !Number.isFinite(value)) return ask(UNREADABLE);

  const n = moles(salt);
  if (!near(amount, n)) {
    const coarse = [1, 2].some((figures) => amount === Number(n.toPrecision(figures)));
    if (coarse) {
      return wrong(
        'Mólfjöldinn er of gróft námundaður. Skráðu hann með að minnsta kosti þremur markverðum stöfum.'
      );
    }
    if (near(amount, num(salt.saltMass) * molarMass(salt))) {
      return wrong('Mólfjöldi er massi deilt með mólmassa, ekki margfaldað með honum.');
    }
    return wrong('Mólfjöldi er massi saltsins deilt með mólmassa þess.');
  }

  const target = deltaH(salt);
  if (!near(value, target)) {
    if (near(-value, target)) {
      return wrong(
        warms(salt)
          ? 'Mólfjöldinn er réttur og tölugildi ΔH líka, en formerkið ekki. Lausnin hitnaði, svo að upplausnin gaf frá sér varma: hún er útvermin.'
          : 'Mólfjöldinn er réttur og tölugildi ΔH líka, en formerkið ekki. Lausnin kólnaði, svo að upplausnin tók til sín varma: hún er innvermin.'
      );
    }
    if (near(Math.abs(value), Math.abs(target) * 1000)) {
      return wrong('Mólfjöldinn er réttur. ΔH er rétt í J/mól: skráðu það í kJ/mól.');
    }
    if (near(Math.abs(value), Math.abs(qSolution(salt)) / 1000 / n)) {
      return wrong(
        'Mólfjöldinn er réttur. Hitastig bikarglassins breyttist líka: notaðu q(heild), ekki q(lausn).'
      );
    }
    if (near(Math.abs(value), Math.abs(qTotal(salt)) / 1000)) {
      return wrong(
        'Mólfjöldinn er réttur. Þetta er varminn í tilrauninni: deildu með mólfjöldanum til að fá varmann á hvert mól.'
      );
    }
    return wrong('Mólfjöldinn er réttur. ΔH = −q(heild) / mólfjöldi, í kJ/mól.');
  }
  return RIGHT;
}

/** The size of the difference counts; either sign is taken. */
export function judgeDifference(salt: Salt, typed: string): Verdict {
  const value = Math.abs(num(typed));
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  const target = Math.abs(difference(salt));
  if (Math.abs(value - target) <= DIFFERENCE_POINTS) return RIGHT;
  if (Math.abs(value * 100 - target) <= DIFFERENCE_POINTS) {
    return wrong('Þetta er hlutfallið. Margfaldaðu með 100 til að fá prósentur.');
  }
  if (near(value, Math.abs(deltaHShown(salt) - salt.accepted), 0.05)) {
    return wrong(
      'Þetta er munurinn í kJ/mól. Deildu með viðurkennda gildinu og margfaldaðu með 100.'
    );
  }
  return wrong('Munur = (mælt gildi − viðurkennt gildi) / viðurkennt gildi × 100 %.');
}

// ---------------------------------------------------------- worked answers

/** What the feedback prints once an item is right, or after the second wrong try. */
export function answerText(item: BenchItem): string {
  const { salt } = item;
  const change = degrees(deltaT(salt));
  switch (item.type) {
    case 'masses':
      return `Massi vatns: ${salt.withWater} g − ${salt.beaker} g = ${grams(waterMass(salt))} g. Massi lausnar: ${grams(waterMass(salt))} g + ${salt.saltMass} g = ${grams(solutionMass(salt))} g.`;
    case 'temperature':
      return warms(salt)
        ? `Hæsta hitastigið er ${degrees(endTemp(salt))} °C og það er lokahitinn. ΔT = ${degrees(endTemp(salt))} °C − ${salt.startTemp} °C = ${change} °C.`
        : `Lægsta hitastigið er ${degrees(endTemp(salt))} °C og það er lokahitinn. ΔT = ${degrees(endTemp(salt))} °C − ${salt.startTemp} °C = ${change} °C, neikvætt því að lausnin kólnaði.`;
    case 'heat':
      return `q(lausn) = ${d(C_WATER, 2)} × ${grams(solutionMass(salt))} × ${bracketed(change)} = ${joules(qSolution(salt))} J. q(gler) = ${d(C_GLASS, 2)} × ${salt.beaker} × ${bracketed(change)} = ${joules(qGlass(salt))} J. q(heild) = ${joules(qSolution(salt))} + ${bracketed(joules(qGlass(salt)))} = ${joules(qTotal(salt))} J.`;
    case 'enthalpy':
      return `Mólfjöldi: ${salt.saltMass} g / ${d(molarMass(salt), 2)} g/mól = ${molesShown(salt)} mól. q(heild) = ${joules(qTotal(salt))} J = ${kilojoules(qTotal(salt))} kJ. ΔH = −q(heild) / mólfjöldi = −${bracketed(kilojoules(qTotal(salt)))} kJ / ${molesShown(salt)} mól = ${deltaHText(salt)} kJ/mól. ${
        warms(salt)
          ? 'Neikvætt: upplausnin er útvermin og gaf frá sér varmann sem hitaði lausnina og bikarglasið.'
          : 'Jákvætt: upplausnin er innvermin og tók til sín varma úr lausninni og bikarglasinu.'
      }`;
    case 'difference':
      return `Munur = (${d(deltaHShown(salt))} − ${bracketed(d(salt.accepted, 2))}) / ${bracketed(d(salt.accepted, 2))} × 100 % = ${differenceText(salt)} %. Mælda gildið er minna að tölugildi en viðurkennda gildið. ${
        warms(salt)
          ? 'Hluti varmans fór út í loftið og borðið áður en hæsta hitastigi var náð.'
          : 'Varmi barst úr loftinu og borðinu í kalda lausnina, svo að hún kólnaði minna en hún hefði annars gert.'
      }`;
  }
}
