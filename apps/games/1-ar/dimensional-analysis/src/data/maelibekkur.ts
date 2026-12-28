/**
 * Mælitilraunin: the measuring bench for the class lab "Tilraun 1 — Eðlismassi"
 * (EFNA2MH03, January). The tools, the four substances, the two tables and
 * their column names are the worksheet's own, so the screen and the paper the
 * class fills in say the same thing (`docs/game-ux-standard.md`, lab bench).
 *
 * Nothing here is a typed answer. A measurement is a written number, and every
 * answer is derived from the measurements by the rules Markverðir stafir teaches: a
 * difference keeps the fewest decimal places, a quotient the fewest significant
 * figures. That is how the copper and lead answers come to two figures.
 */
import { formatDecimal, parseStudentNumber } from '@shared/utils';

import {
  countDecimalPlaces,
  countSigFigs,
  decimalPlacesAfterAdd,
  roundToSigFigs,
  sigFigsAfterMultiply,
} from '../utils/sigfigs';

// ---------------------------------------------------------------- the tools

export type ToolId = 'reglustika' | 'litid' | 'staerra' | 'vog';

export interface Tool {
  id: ToolId;
  /** The worksheet's name for it. */
  name: string;
  /** Mælistærð: what it measures. */
  quantity: 'Lengd' | 'Rúmmál' | 'Massi';
  unit: string;
  /** Minnsta bilið sem hægt er að lesa. */
  division: number;
  /** The part of the scale drawn: from, to, and how often a line is numbered. */
  window: { from: number; to: number; labelEvery: number };
  /** What the tool shows in its picture. */
  shown: number;
}

export const TOOLS: Tool[] = [
  {
    id: 'reglustika',
    name: 'Reglustika',
    quantity: 'Lengd',
    unit: 'cm',
    division: 0.1,
    window: { from: 0, to: 6, labelEvery: 1 },
    shown: 4.3,
  },
  {
    id: 'litid',
    name: 'Mæliglas lítið',
    quantity: 'Rúmmál',
    unit: 'mL',
    division: 0.2,
    window: { from: 4, to: 8, labelEvery: 1 },
    shown: 6.4,
  },
  {
    id: 'staerra',
    name: 'Mæliglas stærra',
    quantity: 'Rúmmál',
    unit: 'mL',
    division: 1,
    window: { from: 40, to: 70, labelEvery: 10 },
    shown: 62.5,
  },
  {
    id: 'vog',
    name: 'Vog',
    quantity: 'Massi',
    unit: 'g',
    division: 0.01,
    window: { from: 0, to: 0, labelEvery: 1 },
    shown: 48.62,
  },
];

export const toolById = (id: ToolId): Tool => TOOLS.find((tool) => tool.id === id)!;

/** The worksheet's rule: "óvissa ± helmingur af minnsta bili". */
export const uncertaintyOf = (tool: Tool): number => tool.division / 2;

/** A number as the tool's scale writes it: as many decimals as its division has. */
export function written(value: number, division: number): string {
  const decimals = Math.max(0, -Math.floor(Math.log10(division) + 1e-9));
  return formatDecimal(value, decimals);
}

/** The lines of a scale, as whole steps so no float error moves one. */
export function scaleLines(tool: Tool): { value: number; numbered: boolean; half: boolean }[] {
  const { from, to, labelEvery } = tool.window;
  const steps = Math.round((to - from) / tool.division);
  const perLabel = Math.round(labelEvery / tool.division);
  return Array.from({ length: steps + 1 }, (_, i) => ({
    value: from + i * tool.division,
    numbered: i % perLabel === 0,
    half: perLabel % 2 === 0 && i % (perLabel / 2) === 0,
  }));
}

// ----------------------------------------------------- reading the cylinder

export type Eye = 'ofan' | 'sama' | 'nedan';

/** The worksheet's three words for where the eye is (question 2). */
export const EYE_LABEL: Record<Eye, string> = {
  ofan: 'Fyrir ofan',
  sama: 'Sama hæð',
  nedan: 'Fyrir neðan',
};
export const EYE_ORDER: Eye[] = ['ofan', 'sama', 'nedan'];

/** The water in the large cylinder for the reading item. */
export const READING_LEVEL = toolById('staerra').shown;

/**
 * Where the water seems to stand from each height. The scale is on the front
 * of the glass and the lowest part of the surface is at its middle, so a line
 * of sight from above meets the scale higher than the surface is: the reading
 * comes out too high. From below it comes out too low. Two lines is the size
 * drawn, not a measurement.
 */
export function apparentLevel(level: number, eye: Eye, division: number): number {
  const shift = eye === 'ofan' ? 2 : eye === 'nedan' ? -2 : 0;
  return level + shift * division;
}

// ------------------------------------------------------------ the substances

export interface Sample {
  id: 'vatn' | 'al' | 'kopar' | 'bly';
  /** As the worksheet's table names it. */
  name: string;
  /** Genitive, for "eðlismassi áls". */
  nameGenitive: string;
  /** Skráður eðlismassi, as the worksheet prints it. */
  listed: string;
  /** Massi íláts, as the balance shows it. */
  container: string;
  /** Massi efnis og íláts. */
  total: string;
  /** Water is read straight off the cylinder; a metal is sunk in it. */
  volume:
    { kind: 'direct'; reading: string } | { kind: 'displacement'; before: string; after: string };
}

/**
 * Measurements a careful pair would get, each a little off the listed value
 * as real ones are. Written as the tools show them: two decimals on the
 * balance, one on the cylinder.
 */
export const SAMPLES: Sample[] = [
  {
    id: 'vatn',
    name: 'Vatn',
    nameGenitive: 'vatns',
    listed: '1,00',
    container: '48,62',
    total: '98,37',
    volume: { kind: 'direct', reading: '50,0' },
  },
  {
    id: 'al',
    name: 'Ál',
    nameGenitive: 'áls',
    listed: '2,70',
    container: '1,24',
    total: '28,04',
    volume: { kind: 'displacement', before: '50,0', after: '60,0' },
  },
  {
    id: 'kopar',
    name: 'Kopar',
    nameGenitive: 'kopars',
    listed: '8,92',
    container: '1,24',
    total: '45,55',
    volume: { kind: 'displacement', before: '50,0', after: '55,0' },
  },
  {
    id: 'bly',
    name: 'Blý',
    nameGenitive: 'blýs',
    listed: '11,3',
    container: '1,24',
    total: '58,14',
    volume: { kind: 'displacement', before: '50,0', after: '55,0' },
  },
];

const num = (literal: string): number => parseStudentNumber(literal);

/** Massi efnis: the difference, to the decimals the balance gives. */
export function massOf(sample: Sample): string {
  const decimals = decimalPlacesAfterAdd([sample.total, sample.container]);
  return formatDecimal(num(sample.total) - num(sample.container), decimals);
}

/** Rúmmál: the reading, or the rise of the water. */
export function volumeOf(sample: Sample): string {
  if (sample.volume.kind === 'direct') return sample.volume.reading;
  const { before, after } = sample.volume;
  return formatDecimal(num(after) - num(before), decimalPlacesAfterAdd([after, before]));
}

/** Reiknaður eðlismassi, to the figures the measurements carry. */
export function densityOf(sample: Sample): string {
  const mass = massOf(sample);
  const volume = volumeOf(sample);
  return roundToSigFigs(num(mass) / num(volume), sigFigsAfterMultiply([mass, volume]));
}

/** The worksheet's formula, in percent. Negative when the result is below the listed value. */
export function errorOf(sample: Sample): number {
  const listed = num(sample.listed);
  return ((num(densityOf(sample)) - listed) / listed) * 100;
}

// ------------------------------------------------------------------ grading

export type Written = 'right' | 'value' | 'figures' | 'unreadable';

/**
 * Grade a written number against an exact value and the precision it must be
 * written to. The value is compared at the precision the student wrote, so
 * `8,862` is the right value written to too many figures and not a wrong
 * value, and `11` is right for 11,38 to two figures.
 *
 *   `figures`  — the value is right and the precision is not;
 *   `value`    — the value is wrong.
 */
export function gradeWritten(
  typed: string,
  exact: number,
  precision: { decimals: number } | { figures: number }
): Written {
  const value = parseStudentNumber(typed);
  if (!Number.isFinite(value)) return 'unreadable';
  let literal = typed.trim().replace(',', '.');
  // A unit typed after the number is not part of how it is written.
  literal = literal.replace(/[^\d.+\-eE].*$/, '');
  let shown: number;
  let precise: boolean;
  try {
    if ('decimals' in precision) {
      const decimals = countDecimalPlaces(literal);
      shown = Number(exact.toFixed(Math.min(decimals, 10)));
      precise = decimals === precision.decimals;
    } else {
      const figures = countSigFigs(literal);
      shown = Number(exact.toPrecision(Math.min(Math.max(figures, 1), 15)));
      precise = figures === precision.figures;
    }
  } catch {
    return 'unreadable';
  }
  const close = Math.abs(value - shown) <= 1e-9 * Math.max(1, Math.abs(shown));
  if (!close) return 'value';
  return precise ? 'right' : 'figures';
}

const sameNumber = (typed: string, target: number): boolean => {
  const value = parseStudentNumber(typed);
  return Number.isFinite(value) && Math.abs(value - target) <= 1e-9 * Math.max(1, Math.abs(target));
};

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

/** The reading counts only with the eye level, and within the tool's uncertainty. */
export function judgeReading(eye: Eye, typed: string): Verdict {
  const tool = toolById('staerra');
  const value = parseStudentNumber(typed);
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  if (eye !== 'sama') {
    return wrong(
      'Augað er ekki í sömu hæð og vatnsyfirborðið, svo að aflesturinn skekkist. Færðu augað fyrst.'
    );
  }
  if (Math.abs(value - READING_LEVEL) <= uncertaintyOf(tool) + 1e-9) return RIGHT;
  // Not the size of a division: that is asked for further on.
  return wrong(
    'Augað er í réttri hæð. Lestu af þar sem neðsti hluti vatnsborðsins liggur og teldu strikin frá næstu tölu á kvarðanum.'
  );
}

export function judgeTool(tool: Tool, division: string, uncertainty: string): Verdict {
  if (![division, uncertainty].every((typed) => Number.isFinite(parseStudentNumber(typed)))) {
    return ask(UNREADABLE);
  }
  if (!sameNumber(division, tool.division)) {
    return wrong(
      tool.id === 'vog'
        ? 'Skoðaðu aftasta tölustafinn á skjá vogarinnar: hann sýnir minnsta bilið.'
        : 'Teldu bilin á milli tveggja tölusettra strika. Minnsta bilið er fjarlægðin á milli þeirra deilt með fjölda bila.'
    );
  }
  if (!sameNumber(uncertainty, uncertaintyOf(tool))) {
    return wrong('Minnsta bilið er rétt. Óvissan er helmingur af minnsta bilinu.');
  }
  return RIGHT;
}

export interface SampleEntry {
  mass: string;
  volume: string;
  density: string;
}

export function judgeSample(sample: Sample, entry: SampleEntry): Verdict {
  const mass = massOf(sample);
  const volume = volumeOf(sample);
  const massGrade = gradeWritten(entry.mass, num(sample.total) - num(sample.container), {
    decimals: countDecimalPlaces(mass.replace(',', '.')),
  });
  const exactVolume =
    sample.volume.kind === 'direct'
      ? num(sample.volume.reading)
      : num(sample.volume.after) - num(sample.volume.before);
  const volumeGrade = gradeWritten(entry.volume, exactVolume, {
    decimals: countDecimalPlaces(volume.replace(',', '.')),
  });
  const densityGrade = gradeWritten(entry.density, num(mass) / num(volume), {
    figures: sigFigsAfterMultiply([mass, volume]),
  });
  // A field that is not a number is asked for again before any other is marked.
  if ([massGrade, volumeGrade, densityGrade].includes('unreadable')) return ask(UNREADABLE);

  if (massGrade === 'value') {
    return wrong('Massi efnis er massi efnis og íláts að frádregnum massa ílátsins.');
  }
  if (massGrade === 'figures') {
    return wrong(
      'Massinn er rétt reiknaður, en skráðu hann með tveimur aukastöfum, eins og vogin sýnir.'
    );
  }

  if (volumeGrade === 'value') {
    return wrong(
      sample.volume.kind === 'direct'
        ? 'Massinn er réttur. Rúmmál vatnsins er aflesturinn á mæliglasinu.'
        : 'Massinn er réttur. Rúmmál málmsins er hækkunin á vatnsborðinu: aflestur á eftir að frádregnum aflestri á undan.'
    );
  }
  if (volumeGrade === 'figures') {
    return wrong(
      'Rúmmálið er rétt, en skráðu það með einum aukastaf, eins og aflestrarnir af mæliglasinu.'
    );
  }

  if (densityGrade === 'value') {
    return wrong('Massi og rúmmál eru rétt. Eðlismassi = massi / rúmmál.');
  }
  if (densityGrade === 'figures') {
    return wrong(
      'Eðlismassinn er rétt reiknaður, en fjöldi markverðra stafa er ekki réttur. Svarið má ekki hafa fleiri markverða stafi en sú mæling sem hefur fæsta.'
    );
  }
  return RIGHT;
}

/** Skekkja, either sign, within a tenth of its size: `−0,74`, `0,7` and `-0,7` all pass. */
export function judgeError(sample: Sample, typed: string): Verdict {
  const value = parseStudentNumber(typed);
  if (!Number.isFinite(value)) return ask(UNREADABLE);
  const target = Math.abs(errorOf(sample));
  if (Math.abs(Math.abs(value) - target) <= 0.1 * target) return RIGHT;
  return wrong(
    'Dragðu uppgefna eðlismassann frá þeim reiknaða, deildu með uppgefna eðlismassanum og margfaldaðu með 100.'
  );
}

export interface Conversion {
  id: 'vatn-g-L' | 'al-kg-m3';
  /** Genitive, for "eðlismassi vatns". */
  substance: string;
  /** As the worksheet writes question 5. */
  from: string;
  toUnit: string;
  answer: number;
  /** The factors needed, given after a first wrong try. */
  factors: string;
  /** The chain, printed with the answer. */
  chain: string;
}

/** Worksheet question 5: "Muna að nota einingagreiningu." */
export const CONVERSIONS: Conversion[] = [
  {
    id: 'vatn-g-L',
    substance: 'vatns',
    from: '1,0 g/cm³',
    toUnit: 'g/L',
    answer: 1000,
    factors: '1 L = 1000 cm³.',
    chain: '1,0 g/cm³ × (1000 cm³ / 1 L) = 1000 g/L',
  },
  {
    id: 'al-kg-m3',
    substance: 'áls',
    from: '2,7 g/cm³',
    toUnit: 'kg/m³',
    answer: 2700,
    factors: '1 kg = 1000 g og 1 m³ = 10⁶ cm³.',
    chain: '2,7 g/cm³ × (1 kg / 1000 g) × (10⁶ cm³ / 1 m³) = 2700 kg/m³',
  },
];

export function judgeConversion(conversion: Conversion, typed: string): Verdict {
  const value = parseStudentNumber(typed);
  if (!Number.isFinite(value)) {
    return ask('Ég gat ekki lesið töluna. Skrifaðu hana án veldis, til dæmis 1500.');
  }
  const near = (candidate: number) =>
    Math.abs(candidate - conversion.answer) <= 0.01 * conversion.answer;
  if (near(value)) return RIGHT;
  // The book writes thousands with a full stop; a field reads a lone `d.ddd`
  // as a decimal (decisions item 5), so say which it was read as.
  if (/\.\d{3}(?!\d)/.test(typed) && near(value * 1000)) {
    return wrong(
      `Hér er punktur lesinn sem komma, svo að svarið var lesið sem ${formatDecimal(value)}. Skrifaðu töluna án punkts.`
    );
  }
  return wrong('Notaðu umreikningsstuðla og gættu þess að einingarnar styttist út.');
}

// ------------------------------------------------------------------ the run

export type BenchItem =
  | { type: 'reading'; id: 'aflestur' }
  | { type: 'tool'; id: string; tool: Tool }
  | { type: 'sample'; id: string; sample: Sample }
  | { type: 'error'; id: string; sample: Sample }
  | { type: 'convert'; id: string; conversion: Conversion };

/** The sample whose Skekkja is asked for: one of the four, the worksheet asks for all. */
export const ERROR_SAMPLE = SAMPLES.find((sample) => sample.id === 'al')!;

/** In the worksheet's order: read, estimate the uncertainties, measure, then the questions. */
export const BENCH_ITEMS: BenchItem[] = [
  { type: 'reading', id: 'aflestur' },
  ...TOOLS.map((tool): BenchItem => ({ type: 'tool', id: `ovissa-${tool.id}`, tool })),
  ...SAMPLES.map((sample): BenchItem => ({ type: 'sample', id: `efni-${sample.id}`, sample })),
  { type: 'error', id: 'skekkja', sample: ERROR_SAMPLE },
  ...CONVERSIONS.map((conversion): BenchItem => ({
    type: 'convert',
    id: conversion.id,
    conversion,
  })),
];

/** The two predictions, each shown before the item whose index it names. */
export const PREDICT_MENISCUS_BEFORE = 0;
export const PREDICT_ZERO_BEFORE = BENCH_ITEMS.findIndex((item) => item.type === 'sample');

/** The balance's error in the zeroing prediction. */
export const ZERO_OFFSET = '0,35';

const signed = (value: number, decimals: number): string =>
  `${value < 0 ? '−' : ''}${formatDecimal(Math.abs(value), decimals)}`;

/** The answer, printed after a second wrong try and with a right one. */
export function answerText(item: BenchItem): string {
  switch (item.type) {
    case 'reading': {
      const tool = toolById('staerra');
      const half = uncertaintyOf(tool);
      return `Aflesturinn er ${formatDecimal(READING_LEVEL, 1)} mL: neðsti hluti vatnsborðsins liggur mitt á milli tveggja strika. Allt frá ${formatDecimal(READING_LEVEL - half, 1)} til ${formatDecimal(READING_LEVEL + half, 1)} mL er innan óvissunnar.`;
    }
    case 'tool': {
      const { tool } = item;
      const half = uncertaintyOf(tool);
      return `Minnsta bilið er ${written(tool.division, tool.division)} ${tool.unit}. Óvissan er helmingur af því: ± ${written(half, half)} ${tool.unit}.`;
    }
    case 'sample': {
      const { sample } = item;
      const mass = massOf(sample);
      const volume = volumeOf(sample);
      const figures = sigFigsAfterMultiply([mass, volume]);
      const limited =
        countSigFigs(volume.replace(',', '.')) < countSigFigs(mass.replace(',', '.'))
          ? ` Rúmmálið hefur aðeins ${figures === 2 ? 'tvo' : 'þrjá'} markverða stafi, svo að eðlismassinn hefur það líka.`
          : '';
      return `Massi efnis: ${sample.total} g − ${sample.container} g = ${mass} g. Rúmmál: ${volume} cm³. Eðlismassi: ${mass} g / ${volume} cm³ = ${densityOf(sample)} g/cm³.${limited}`;
    }
    case 'error': {
      const { sample } = item;
      const error = errorOf(sample);
      return `(${densityOf(sample)} − ${sample.listed}) / ${sample.listed} × 100 % = ${signed(error, 1)} %. ${error < 0 ? 'Mínusinn sýnir að reiknaða gildið er lægra en það uppgefna.' : 'Reiknaða gildið er hærra en það uppgefna.'}`;
    }
    case 'convert':
      return `${item.conversion.chain}.`;
  }
}
