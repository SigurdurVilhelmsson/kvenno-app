/**
 * Tvær leiðir: lögmál Hess at the bench, with the NaOH of Varmabekkurinn.
 *
 * The same 4,10 g of solid NaOH is taken to the same salt solution by two
 * routes. Leið A has two steps: hvarf 1 dissolves it in 100 mL of water, which
 * is the first salt of Varmabekkurinn and is not measured again here, and
 * hvarf 2 neutralises that solution with 60 mL of 2,0 M saltsýra. Leið B is
 * hvarf 3: the solid goes straight into the same water and acid. The student
 * measures hvarf 2, adds its ΔH to hvarf 1's to say what hvarf 3 must give,
 * then measures hvarf 3 and compares.
 *
 * **This goes beyond the school's worksheet.** Tilraun 1 dissolves NaOH and
 * NH₄NO₃ and stops there; the two runs with acid are this game's addition, the
 * usual school experiment for the law (`docs/REVIEW-QUEUE.md` C38).
 *
 * As on Varmabekkurinn nothing here is a typed answer. The bench shows written
 * readings, and the readings are built from table values: the worksheet's
 * −44,27 kJ/mól for the dissolving and the book's formation enthalpies for
 * H⁺ + OH⁻ → H₂O. Hvarf 3 is built from their sum, since vermi is a state
 * function. What makes the two routes differ a little at the bench is the heat
 * that passes to the room, and that is an assumption in two numbers:
 * `HEAT_EXCHANGED` where a solid has to dissolve, `MIX_EXCHANGED` where two
 * solutions meet and the extreme is there at the first reading.
 */
import { reactionEnthalpy } from '@shared/data/thermo';
import { formatDecimal, parseStudentNumber } from '@shared/utils';

import {
  C_GLASS,
  C_WATER,
  HEAT_EXCHANGED,
  SERIES_SHAPE,
  SERIES_TIMES,
  degrees,
  deltaHShown as saltDeltaHShown,
  deltaT as saltDeltaT,
  endTemp as saltEndTemp,
  grams,
  joules,
  kilojoules,
  moles as saltMoles,
  molesShown as saltMolesShown,
  qTotal as saltQTotal,
  saltById,
  solutionMass as saltSolutionMass,
  waterMass,
  type Reading,
  type Verdict,
} from './varmabekkur';

const num = parseStudentNumber;
const round = (value: number, decimals: number) => Number(value.toFixed(decimals));
const d = formatDecimal;

/** The NaOH run of Varmabekkurinn: hvarf 1 is that run, and its beaker is this bench's. */
const NAOH = saltById('naoh');

// ------------------------------------------------------------- what is given

/** The tared beaker, the one hvarf 1 was run in. */
export const BEAKER = NAOH.beaker;

/** The saltsýra: 60 mL of the 2,0 M the school keeps (Tilraun 3 of the same course uses it). */
export const ACID = { millilitres: 60, molarity: 2.0 } as const;
/**
 * Those 60 mL on the balance, with the measuring cylinder tared: a reading, as
 * the other masses are. 2,0 M saltsýra is about 1,03 g/mL.
 */
export const ACID_MASS = '61,90';

/** Mólfjöldi NaOH, the same on both routes. */
export const MOLES_NAOH = saltMoles(NAOH);
/** Mólfjöldi HCl in the 60 mL. More than the NaOH, so the NaOH is used up. */
export const MOLES_ACID = (ACID.millilitres / 1000) * ACID.molarity;

/**
 * The share of the heat that has passed to the room when two solutions are
 * mixed and the highest temperature is the first one read. An assumption, as
 * `HEAT_EXCHANGED` is; half of it, since there is no minute of dissolving
 * during which the warm beaker stands open.
 */
export const MIX_EXCHANGED = 0.04;
/** Two solutions mixed: at the extreme at the first reading, then drifting back. */
const MIX_SHAPE = [1, 0.99, 0.97, 0.96, 0.94, 0.93] as const;

/** ΔH for H⁺(aq) + OH⁻(aq) → H₂O(l), kJ/mól, from the book's formation enthalpies. */
export const NEUTRALISATION = reactionEnthalpy(
  [
    { formula: 'H⁺', phase: 'aq', coefficient: 1 },
    { formula: 'OH⁻', phase: 'aq', coefficient: 1 },
  ],
  [{ formula: 'H₂O', phase: 'l', coefficient: 1 }]
);

/** The three reactions as the screen writes them. Hvarf 1 is the worksheet's line. */
export const EQUATIONS = {
  1: NAOH.equation,
  2: 'H⁺(aq) + OH⁻(aq) → H₂O(l)',
  3: 'NaOH(s) + H⁺(aq) → Na⁺(aq) + H₂O(l)',
} as const;

/** Table values, kJ per mole of NaOH: what a closed, insulated calorimeter would give. */
export const TABLE = {
  1: NAOH.accepted,
  2: NEUTRALISATION,
  3: NAOH.accepted + NEUTRALISATION,
} as const;

export type RunId = 'hvarf2' | 'hvarf3';

/** A run measured on this bench. */
export interface Run {
  id: RunId;
  number: 2 | 3;
  equation: string;
  /** The table value its readings are built from, kJ per mole of NaOH. */
  accepted: number;
  /** The share of the heat exchanged with the room by the highest reading. */
  exchanged: number;
  shape: readonly number[];
  /** The beaker with its liquid on the balance, before anything goes in. */
  liquid: string;
  /** What goes into that liquid, on the second balance. */
  added: string;
  startTemp: string;
}

export const RUNS: Run[] = [
  {
    id: 'hvarf2',
    number: 2,
    equation: EQUATIONS[2],
    accepted: TABLE[2],
    exchanged: MIX_EXCHANGED,
    shape: MIX_SHAPE,
    // The solution hvarf 1 left: the beaker with its water, and the NaOH.
    liquid: grams(num(NAOH.withWater) + num(NAOH.saltMass)),
    added: ACID_MASS,
    startTemp: '21,4',
  },
  {
    id: 'hvarf3',
    number: 3,
    equation: EQUATIONS[3],
    accepted: TABLE[3],
    exchanged: HEAT_EXCHANGED,
    shape: SERIES_SHAPE,
    // The same water and the same acid, so both routes end in the same solution.
    liquid: grams(num(BEAKER) + waterMass(NAOH) + num(ACID_MASS)),
    added: NAOH.saltMass,
    startTemp: '21,6',
  },
];

export const runById = (id: RunId): Run => RUNS.find((run) => run.id === id)!;
const [RUN2, RUN3] = RUNS;

// ------------------------------------------------- what the readings give

/** Hvarf 1, as Varmabekkurinn measured it. */
export const FIRST = {
  solutionMass: saltSolutionMass(NAOH),
  startTemp: NAOH.startTemp,
  endTemp: saltEndTemp(NAOH),
  deltaT: saltDeltaT(NAOH),
  qTotal: saltQTotal(NAOH),
  deltaHShown: saltDeltaHShown(NAOH),
} as const;

/** The liquid in the beaker before anything goes in. */
export const liquidMass = (run: Run): number => round(num(run.liquid) - num(BEAKER), 2);

/** Massi lausnar: everything in the beaker once the two are together. */
export const solutionMass = (run: Run): number => round(liquidMass(run) + num(run.added), 2);

/** The temperature change at the extreme, to the thermometer's 0,1 °C. */
export function peakChange(run: Run): number {
  const heat = -run.accepted * 1000 * MOLES_NAOH * (1 - run.exchanged);
  const capacity = C_WATER * solutionMass(run) + C_GLASS * num(BEAKER);
  return round(heat / capacity, 1);
}

/** The thermometer read every half minute, the starting temperature first. */
export function temperatureSeries(run: Run): Reading[] {
  const start = num(run.startTemp);
  const peak = peakChange(run);
  return [
    { time: 0, temp: start },
    ...SERIES_TIMES.map((time, i) => ({ time, temp: round(start + peak * run.shape[i], 1) })),
  ];
}

/** Lokahiti: the highest temperature reached. Both runs warm. */
export const endTemp = (run: Run): number =>
  Math.max(...temperatureSeries(run).map((reading) => reading.temp));

export const deltaT = (run: Run): number => round(endTemp(run) - num(run.startTemp), 1);

/** q(lausn) and q(gler) in whole J, as the screen prints them, and their sum. */
export const qSolution = (run: Run): number =>
  Math.round(C_WATER * solutionMass(run) * deltaT(run));
export const qGlass = (run: Run): number => Math.round(C_GLASS * num(BEAKER) * deltaT(run));
export const qTotal = (run: Run): number => qSolution(run) + qGlass(run);

/** Mældur hvarfvermi, kJ per mole of NaOH. */
export const deltaH = (run: Run): number => -qTotal(run) / 1000 / MOLES_NAOH;
/** That value to the three figures the screen prints. */
export const deltaHShown = (run: Run): number => Number(deltaH(run).toPrecision(3));

/**
 * What lögmál Hess says hvarf 3 gives: the two measured values of Leið A added,
 * as printed, so the line on screen can be redone by hand.
 */
export const hessSum = (): number => round(FIRST.deltaHShown + deltaHShown(RUN2), 1);

/**
 * Munur, in percent, between hvarf 3 as measured and that sum. Negative where
 * the direct value is the smaller in size.
 */
export const comparison = (): number => ((deltaHShown(RUN3) - hessSum()) / hessSum()) * 100;
/** The same difference reckoned on the direct value, which is as fair a base. */
export const comparisonOnDirect = (): number =>
  ((deltaHShown(RUN3) - hessSum()) / deltaHShown(RUN3)) * 100;

// ------------------------------------------------------------------ printing

/** A ΔH to one decimal, which is what three figures come to for every value here. */
const kj = (value: number): string => d(value, 1);
const bracketed = (text: string): string => (text.startsWith('-') ? `(${text})` : text);

export const molesNaohShown = (): string => saltMolesShown(NAOH);
export const molesAcidShown = (): string => d(MOLES_ACID, 2);
export const firstDeltaHText = (): string => kj(FIRST.deltaHShown);
export const deltaHText = (run: Run): string => kj(deltaHShown(run));
export const hessSumText = (): string => kj(hessSum());
export const comparisonText = (): string => d(comparison(), 1);
export const tableText = (reaction: 1 | 2 | 3): string => d(TABLE[reaction], 2);
/** The two warmings of Leið A added, which is not what hvarf 3 warms by. */
export const addedWarmings = (): number => round(FIRST.deltaT + deltaT(RUN2), 1);

// -------------------------------------------------------------------- items

export type ItemType = 'masses' | 'temperature' | 'enthalpy' | 'hess' | 'compare';

export interface BenchItem {
  type: ItemType;
  /** The run the item measures. The two that measure nothing stand with hvarf 3. */
  run: Run;
}

export const BENCH_ITEMS: BenchItem[] = [
  { type: 'masses', run: RUN2 },
  { type: 'temperature', run: RUN2 },
  { type: 'enthalpy', run: RUN2 },
  { type: 'hess', run: RUN3 },
  { type: 'masses', run: RUN3 },
  { type: 'temperature', run: RUN3 },
  { type: 'enthalpy', run: RUN3 },
  { type: 'compare', run: RUN3 },
];

/** Where an item stands in the sequence. */
export const itemIndex = (run: RunId, type: ItemType): number =>
  BENCH_ITEMS.findIndex((item) => item.run.id === run && item.type === type);

/** The two predictions, each before the readings it bears on. Neither is counted. */
export interface Prediction {
  id: 'blondun' | 'hitabreyting';
  before: number;
  run: Run;
  question: string;
  options: { id: string; label: string }[];
  outcome: string;
  explanation: string;
}

export const PREDICTIONS: Prediction[] = [
  {
    id: 'blondun',
    before: itemIndex('hvarf2', 'temperature'),
    run: RUN2,
    question:
      'NaOH-lausnin og saltsýran eru báðar við stofuhita. Þú hellir sýrunni út í lausnina og hrærir. Hvað gerist með hitastigið?',
    options: [
      { id: 'haekkar', label: 'Það hækkar' },
      { id: 'obreytt', label: 'Það breytist ekki' },
      { id: 'laekkar', label: 'Það lækkar' },
    ],
    outcome: 'haekkar',
    explanation:
      'Hitastigið hækkar, þótt hvorug lausnin hafi verið heit. Þegar H⁺ og OH⁻ mynda vatn losnar varmi, og hann hitar lausnina.',
  },
  {
    id: 'hitabreyting',
    before: itemIndex('hvarf3', 'temperature'),
    run: RUN3,
    question: `Í hvarfi 1 hitnaði lausnin um ${degrees(FIRST.deltaT)} °C og í hvarfi 2 um ${degrees(deltaT(RUN2))} °C. Nú gerist hvort tveggja í einu, í jafnmikilli lausn og í hvarfi 2. Hvað hitnar lausnin mikið?`,
    options: [
      { id: 'summa', label: `Um ${degrees(addedWarmings())} °C, summuna` },
      { id: 'minna', label: `Minna en ${degrees(addedWarmings())} °C` },
      { id: 'meira', label: `Meira en ${degrees(addedWarmings())} °C` },
    ],
    outcome: 'minna',
    explanation: `Hún hitnar minna en um ${degrees(addedWarmings())} °C. Varminn úr hvörfunum tveimur leggst saman, en hitabreytingarnar ekki: í hvarfi 1 hitaði varminn ${grams(FIRST.solutionMass)} g af lausn, en hér þarf hann að hita ${grams(solutionMass(RUN3))} g.`,
  },
];

// ------------------------------------------------------------------ grading

/**
 * How far a calculated answer may be from the bench's. The nearest wrong
 * methods are q(lausn) taken for q(heild), 12 % off, and the acid's moles
 * taken for the NaOH's, 15 % off. `tvaer-leidir.test.ts` holds both sides.
 */
export const TOLERANCE = 0.02;

const RIGHT: Verdict = { right: true, hint: '' };
const wrong = (hint: string): Verdict => ({ right: false, hint });
/** Not a number: asked for again under the fields, and no try is used. */
const ask = (hint: string): Verdict => ({ right: false, hint, ask: true });
const UNREADABLE = 'Ég gat ekki lesið töluna. Skrifaðu hana með kommu, til dæmis 2,5.';

const near = (value: number, target: number, tolerance = TOLERANCE): boolean =>
  Number.isFinite(value) && Math.abs(value - target) <= Math.abs(target) * tolerance;
/** A reading or a sum of readings: right to half its last digit. */
const same = (value: number, target: number, decimals: number): boolean =>
  Number.isFinite(value) && Math.abs(value - target) <= 0.5 * 10 ** -decimals + 1e-9;

/** What to say where the liquid alone was taken for the solution. */
const ADDED: Record<RunId, { alone: string; missing: string }> = {
  hvarf2: {
    alone: 'Þetta er NaOH-lausnin ein.',
    missing: 'Saltsýran er líka hluti af lausninni: bættu massa hennar við.',
  },
  hvarf3: {
    alone: 'Þetta er þynnta sýran ein.',
    missing: 'NaOH er líka hluti af lausninni: bættu massa þess við.',
  },
};

export function judgeMasses(run: Run, typed: string): Verdict {
  const value = num(typed);
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  if (same(value, solutionMass(run), 2)) return RIGHT;
  if (same(value, liquidMass(run), 2)) {
    return wrong(`${ADDED[run.id].alone} ${ADDED[run.id].missing}`);
  }
  if (same(value, num(run.liquid) + num(run.added), 2) || same(value, num(run.liquid), 2)) {
    return wrong('Hér er bikarglasið talið með. Dragðu massa tóma bikarglassins frá.');
  }
  return wrong(
    'Massi lausnar er allt sem er í bikarglasinu: vigtunin með bikarglasinu að frádregnum massa tóma bikarglassins, að viðbættu því sem fer út í.'
  );
}

export interface TemperatureEntry {
  end: string;
  deltaT: string;
}

export function judgeTemperature(run: Run, entry: TemperatureEntry): Verdict {
  const end = num(entry.end);
  const change = num(entry.deltaT);
  if (!Number.isFinite(end) || !Number.isFinite(change)) return ask(UNREADABLE);
  if (!same(end, endTemp(run), 1)) {
    return wrong('Lokahitinn er hæsta hitastigið sem lausnin nær, áður en hún fer að kólna aftur.');
  }
  const target = deltaT(run);
  if (!same(change, target, 1)) {
    return wrong(
      same(-change, target, 1)
        ? 'Lokahitinn er réttur. ΔT = lokahiti − upphafshiti, og lausnin hitnaði, svo að ΔT er jákvætt.'
        : 'Lokahitinn er réttur. ΔT = lokahiti − upphafshiti.'
    );
  }
  return RIGHT;
}

export interface EnthalpyEntry {
  q: string;
  deltaH: string;
}

export function judgeEnthalpy(run: Run, entry: EnthalpyEntry): Verdict {
  const q = num(entry.q);
  const value = num(entry.deltaH);
  if (!Number.isFinite(q) || !Number.isFinite(value)) return ask(UNREADABLE);

  const total = qTotal(run);
  if (!near(q, total)) {
    if (near(-q, total)) {
      return wrong(
        'Tölugildið er rétt en formerkið ekki. Lausnin og bikarglasið hitnuðu, svo að q(heild) er jákvætt.'
      );
    }
    if (near(q * 1000, total)) return wrong('q(heild) er rétt í kJ. Skráðu það í J.');
    if (near(q, qSolution(run))) {
      return wrong('Þetta er q(lausn). Bikarglasið hitnaði líka: bættu q(gler) við.');
    }
    const firstCapacity = C_WATER * FIRST.solutionMass + C_GLASS * num(BEAKER);
    if (near(q, firstCapacity * deltaT(run))) {
      return wrong(
        'Þú notaðir massa lausnarinnar úr hvarfi 1. Hér er meira í bikarglasinu: notaðu massa lausnar úr þessu hvarfi.'
      );
    }
    return wrong('q(heild) = q(lausn) + q(gler), þar sem hvort um sig er c × m × ΔT.');
  }

  const target = deltaH(run);
  if (!near(value, target)) {
    if (near(-value, target)) {
      return wrong(
        'q(heild) er rétt og tölugildi ΔH líka, en formerkið ekki. Lausnin hitnaði, svo að hvarfið gaf frá sér varma: það er útvermið.'
      );
    }
    if (near(Math.abs(value), Math.abs(target) * 1000)) {
      return wrong('q(heild) er rétt. ΔH er rétt í J/mól: skráðu það í kJ/mól.');
    }
    if (near(Math.abs(value), total / 1000 / MOLES_ACID)) {
      return wrong(
        'q(heild) er rétt. Saltsýran er í umframmagni, svo að hún hvarfast ekki öll. Deildu með mólfjölda NaOH, sem klárast.'
      );
    }
    if (near(Math.abs(value), total / 1000)) {
      return wrong(
        'q(heild) er rétt. Þetta er varminn í tilrauninni: deildu með mólfjölda NaOH til að fá varmann á hvert mól.'
      );
    }
    return wrong('q(heild) er rétt. ΔH = −q(heild) / mólfjöldi NaOH, í kJ/mól.');
  }
  return RIGHT;
}

export function judgeHess(typed: string): Verdict {
  const value = num(typed);
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  const target = hessSum();
  if (near(value, target)) return RIGHT;
  if (near(-value, target)) {
    return wrong(
      'Tölugildið er rétt en formerkið ekki. Bæði hvörfin eru útvermin, svo að summan er neikvæð.'
    );
  }
  const first = FIRST.deltaHShown;
  const second = deltaHShown(RUN2);
  if (near(Math.abs(value), Math.abs(first - second), 0.05)) {
    return wrong(
      'Þetta er mismunurinn. Hvörfin tvö eru lögð saman til að fá hvarf 3 og hvorugu er snúið við, svo að ΔH-gildin eru líka lögð saman.'
    );
  }
  if (near(value, (first + second) / 2)) {
    return wrong(
      'Þetta er meðaltalið. Hvörfin gerast hvort á eftir öðru, svo að ΔH-gildin eru lögð saman.'
    );
  }
  if (near(value, first) || near(value, second)) {
    return wrong('Þetta er ΔH fyrir annað hvarfið. Hvarf 3 er bæði hvörfin, hvort á eftir öðru.');
  }
  return wrong(
    'Hvarf 3 er summa hvarfs 1 og hvarfs 2. Samkvæmt lögmáli Hess er þá ΔH₃ = ΔH₁ + ΔH₂.'
  );
}

/**
 * Munur between the two routes. The size counts and either sign is taken, on
 * either base, to the 0,1 % it is printed to. The difference in kJ/mól is 2,3
 * and the percentage 2,4, so nothing wider would tell the two apart.
 */
export function judgeCompare(typed: string): Verdict {
  const value = Math.abs(num(typed));
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  const targets = [Math.abs(comparison()), Math.abs(comparisonOnDirect())];
  if (targets.some((target) => same(value, target, 1))) return RIGHT;
  if (targets.some((target) => same(value * 100, target, 1))) {
    return wrong('Þetta er hlutfallið. Margfaldaðu með 100 til að fá prósentur.');
  }
  if (same(value, Math.abs(deltaHShown(RUN3) - hessSum()), 1)) {
    return wrong('Þetta er munurinn í kJ/mól. Deildu með summunni og margfaldaðu með 100.');
  }
  if (targets.some((target) => value === Math.round(target))) {
    return wrong('Munurinn er of gróft námundaður. Skráðu hann með einum aukastaf.');
  }
  return wrong('Munur = (ΔH₃ mælt − summan) / summan × 100 %, þar sem summan er ΔH₁ + ΔH₂.');
}

// ---------------------------------------------------------- worked answers

/** What the feedback prints once an item is right, or after the second wrong try. */
export function answerText(item: BenchItem): string {
  const { run } = item;
  const change = degrees(deltaT(run));
  switch (item.type) {
    case 'masses':
      return run.id === 'hvarf2'
        ? `NaOH-lausnin: ${run.liquid} g − ${BEAKER} g = ${grams(liquidMass(run))} g. Massi lausnar: ${grams(liquidMass(run))} g + ${run.added} g = ${grams(solutionMass(run))} g.`
        : `Þynnta sýran: ${run.liquid} g − ${BEAKER} g = ${grams(liquidMass(run))} g. Massi lausnar: ${grams(liquidMass(run))} g + ${run.added} g = ${grams(solutionMass(run))} g, jafnmikið og í hvarfi 2.`;
    case 'temperature':
      return `Hæsta hitastigið er ${degrees(endTemp(run))} °C og það er lokahitinn. ΔT = ${degrees(endTemp(run))} °C − ${run.startTemp} °C = ${change} °C.${
        run.id === 'hvarf2'
          ? ' Lausnin er heitust strax við fyrsta aflestur: hvarfið gerist um leið og lausnirnar blandast.'
          : ''
      }`;
    case 'enthalpy':
      return `q(lausn) = ${d(C_WATER, 2)} × ${grams(solutionMass(run))} × ${change} = ${joules(qSolution(run))} J og q(gler) = ${d(C_GLASS, 2)} × ${BEAKER} × ${change} = ${joules(qGlass(run))} J, svo að q(heild) = ${joules(qTotal(run))} J = ${kilojoules(qTotal(run))} kJ. ΔH = −q(heild) / mólfjöldi NaOH = −${kilojoules(qTotal(run))} kJ / ${molesNaohShown()} mól = ${deltaHText(run)} kJ/mól. Neikvætt: hvarfið er útvermið.`;
    case 'hess':
      return `Þegar hvarf 1 og hvarf 2 eru lögð saman styttist OH⁻ út, því að það myndast í hvarfi 1 og eyðist í hvarfi 2. Eftir stendur hvarf 3. Samkvæmt lögmáli Hess er því ΔH₃ = ΔH₁ + ΔH₂ = ${firstDeltaHText()} + ${bracketed(deltaHText(RUN2))} = ${hessSumText()} kJ/mól.`;
    case 'compare':
      return `Munur = (${deltaHText(RUN3)} − ${bracketed(hessSumText())}) / ${bracketed(hessSumText())} × 100 % = ${comparisonText()} %. Leiðirnar tvær gefa nánast sama ΔH, eins og lögmál Hess segir. Litli munurinn er varmatap: í hvarfi 2 var lausnin heitust strax, en fast NaOH er lengur að leysast upp og á meðan fer varmi út í loftið.`;
  }
}

/** How many moles of HCl the acid holds, as the calculation items show it. */
export const ACID_AMOUNT = `${d(ACID.millilitres / 1000, 3)} L × ${d(ACID.molarity, 1)} mól/L = ${d(MOLES_ACID, 2)} mól`;
