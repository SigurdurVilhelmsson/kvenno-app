import { formatDecimal, formatScientific, molarMassOf, parseStudentNumber } from '@shared/utils';

import { CHEMICALS } from '../data';
import { type Chemical, type Problem } from '../types';
import { formatAnswer, formatCarried } from './validation';

/**
 * Concentration units other than molarity, from the book's ch03/m68704
 * ("Aðrar einingar fyrir styrk lausna") and, for mole fraction, ch11/m68783.
 * Year-1 plan item 15 (2026-11-15).
 *
 * Every problem is built from the masses it prints, and the answer is the
 * exact value of those masses. Each also carries the wrong routes a student
 * is likely to take, so the feedback can say which one they took; the
 * generators keep every wrong route outside the 2 % tolerance of the answer.
 */

export type UnitProblemType = 'massPercent' | 'ppm' | 'moleFraction';

const n = (value: number): string => formatDecimal(value);

/** Two significant figures, the precision a lab measurement here is quoted to. */
function twoSig(value: number): number {
  return Number.parseFloat(value.toPrecision(2));
}

function between(lo: number, hi: number): number {
  return lo + Math.random() * (hi - lo);
}

const WATER_MOLAR_MASS = Number.parseFloat(molarMassOf('H₂O').toFixed(2));

/** Solids that dissolve well enough to make a percent-strength solution. */
function percentSolutes(): Chemical[] {
  return [...CHEMICALS.simple, ...CHEMICALS.medium, ...CHEMICALS.hard].filter(
    (c) => c.form === 'solid' && c.maxMolarity >= 1
  ) as Chemical[];
}

export function generateMassPercentProblem(): Problem {
  const pool = percentSolutes();
  const chemical = pool[Math.floor(Math.random() * pool.length)];
  const water = Math.round(between(100, 400) / 10) * 10;
  // At most about 80 % of what dissolves (maxMolarity read as per litre of
  // water), and at least 8 % of the water's mass, so that dividing by the water
  // alone lands outside the tolerance.
  const ceiling = Math.min(40, 0.8 * chemical.maxMolarity * chemical.molarMass * (water / 1000));
  const solute = Math.round(between(0.08 * water, Math.max(0.08 * water, ceiling)));
  const solution = solute + water;
  const answer = (solute / solution) * 100;
  return {
    id: crypto.randomUUID(),
    type: 'massPercent',
    chemical,
    description: 'Massaprósenta',
    given: { solute, water },
    question: `Þú leysir ${formatAnswer(solute)} g af ${chemical.displayName} í ${formatAnswer(water)} g af vatni. Hver er massaprósenta ${chemical.name} í lausninni?`,
    answer,
    unit: '%',
    difficulty: 'hard',
    hints: [
      'Massaprósenta = massi efnis ÷ massi lausnar × 100 %',
      `Massi lausnar = massi efnis + massi vatns = ${formatAnswer(solute)} g + ${formatAnswer(water)} g = ${formatAnswer(solution)} g`,
      `Massaprósenta = ${formatAnswer(solute)} g ÷ ${formatAnswer(solution)} g × 100 % = ${formatAnswer(answer)} %`,
    ],
    steps: [
      {
        title: 'Gefið:',
        lines: [`Massi efnis: ${formatAnswer(solute)} g`, `Massi vatns: ${formatAnswer(water)} g`],
      },
      {
        title: 'Skref 1: Massi lausnarinnar',
        lines: [
          `Lausnin er efnið og vatnið saman: ${formatAnswer(solute)} g + ${formatAnswer(water)} g = ${formatAnswer(solution)} g`,
        ],
      },
      {
        title: 'Skref 2: Massi efnis deilt með massa lausnar',
        lines: [
          `${formatAnswer(solute)} g ÷ ${formatAnswer(solution)} g × 100 % = ${formatAnswer(answer)} %`,
        ],
      },
    ],
    wrongRoutes: [
      {
        value: (solute / water) * 100,
        message:
          'Þú deildir með massa vatnsins. Í massaprósentu er deilt með massa lausnarinnar, sem er efnið og vatnið saman.',
      },
    ],
  };
}

interface Trace {
  nom: string;
  dat: string;
  gen: string;
}

/** Trace substances in water, as the book's ppm and ppb examples have them. */
const TRACES: Trace[] = [
  { nom: 'blý', dat: 'blýi', gen: 'blýs' },
  { nom: 'kvikasilfur', dat: 'kvikasilfri', gen: 'kvikasilfurs' },
  { nom: 'flúoríð', dat: 'flúoríði', gen: 'flúoríðs' },
  { nom: 'nítrat', dat: 'nítrati', gen: 'nítrats' },
  { nom: 'arsen', dat: 'arseni', gen: 'arsens' },
];

export function generatePpmProblem(): Problem {
  const trace = TRACES[Math.floor(Math.random() * TRACES.length)];
  const sample = Math.round(between(50, 500) / 10) * 10;
  const ppb = Math.random() < 0.4;
  // The trace's mass in mg for ppm, in µg for ppb; one unit step either way.
  const unitMass = ppb ? 'µg' : 'mg';
  const toGrams = ppb ? 1e-6 : 1e-3;
  const factor = ppb ? 1e9 : 1e6;
  const target = ppb ? between(5, 800) : between(0.5, 60);
  const traceMass = twoSig((target * sample) / factor / toGrams);
  const answer = ((traceMass * toGrams) / sample) * factor;
  const unit = ppb ? 'ppb' : 'ppm';
  const power = ppb ? '10⁹' : '10⁶';
  // µg are millionths of a gram: written out, 0,86 µg is seven decimals.
  const grams = ppb ? formatScientific(traceMass * toGrams, 3) : formatAnswer(traceMass * toGrams);
  return {
    id: crypto.randomUUID(),
    type: 'ppm',
    description: ppb ? 'Milljarðshlutar (ppb)' : 'Milljónustu hlutar (ppm)',
    given: { sample, traceMass },
    question: `${formatAnswer(sample)} g sýni af vatni inniheldur ${formatAnswer(traceMass)} ${unitMass} af ${trace.dat}. Hver er styrkur ${trace.gen} í ${unit}?`,
    answer,
    unit,
    difficulty: 'hard',
    hints: [
      `${unit} = massi efnis ÷ massi lausnar × ${power} og báðir massar í sömu einingu`,
      `${formatAnswer(traceMass)} ${unitMass} = ${grams} g`,
      `${unit} = ${grams} g ÷ ${formatAnswer(sample)} g × ${power} = ${formatAnswer(answer)} ${unit}`,
    ],
    steps: [
      {
        title: 'Gefið:',
        lines: [
          `Massi sýnis: ${formatAnswer(sample)} g`,
          `Massi ${trace.gen}: ${formatAnswer(traceMass)} ${unitMass}`,
        ],
      },
      {
        title: 'Skref 1: Sama massaeining',
        lines: [`${formatAnswer(traceMass)} ${unitMass} = ${grams} g`],
      },
      {
        title: `Skref 2: Massi efnis deilt með massa lausnar, sinnum ${power}`,
        lines: [
          `${grams} g ÷ ${formatAnswer(sample)} g × ${power} = ${formatAnswer(answer)} ${unit}`,
        ],
      },
    ],
    // For ppm, forgetting mg → g and multiplying by 10⁹ both give 1000 times
    // the answer, so one message names both.
    wrongRoutes: ppb
      ? [
          {
            value: answer * 1e6,
            message: 'Massarnir verða að vera í sömu einingu: breyttu µg í g áður en þú deilir.',
          },
          {
            value: answer / 1000,
            message:
              'Þetta er svarið í ppm. Í ppb er margfaldað með 10⁹, svo talan er 1000 sinnum hærri en í ppm.',
          },
        ]
      : [
          {
            value: answer * 1000,
            message:
              'Talan er 1000 sinnum of há. Massarnir verða að vera í sömu einingu (breyttu mg í g áður en þú deilir) og ppm margfaldar með 10⁶, ekki 10⁹.',
          },
        ],
  };
}

interface MolecularSolute {
  name: string;
  /** As printed. */
  formula: string;
  /** As weighed, written without the hydroxyl group so `molarMassOf` reads it. */
  weighed: string;
  dat: string;
  gen: string;
  /** Highest moles per mole of water that dissolve; the alcohols mix freely. */
  maxRatio: number;
}

const MOLECULAR: MolecularSolute[] = [
  {
    name: 'etanól',
    formula: 'C₂H₅OH',
    weighed: 'C₂H₆O',
    dat: 'etanóli',
    gen: 'etanóls',
    maxRatio: 0.4,
  },
  {
    name: 'metanól',
    formula: 'CH₃OH',
    weighed: 'CH₄O',
    dat: 'metanóli',
    gen: 'metanóls',
    maxRatio: 0.4,
  },
  {
    name: 'glúkósi',
    formula: 'C₆H₁₂O₆',
    weighed: 'C₆H₁₂O₆',
    dat: 'glúkósa',
    gen: 'glúkósa',
    maxRatio: 0.08,
  },
  {
    name: 'glýseról',
    formula: 'C₃H₈O₃',
    weighed: 'C₃H₈O₃',
    dat: 'glýseróli',
    gen: 'glýseróls',
    maxRatio: 0.4,
  },
];

export function generateMoleFractionProblem(): Problem {
  const solute = MOLECULAR[Math.floor(Math.random() * MOLECULAR.length)];
  const molarMass = Number.parseFloat(molarMassOf(solute.weighed).toFixed(2));
  const water = Math.round(between(50, 200) / 10) * 10;
  const nWater = water / WATER_MOLAR_MASS;
  // Moles of solute at least 5 % of the water's, so that dividing by the
  // water's moles alone lands outside the tolerance, and no more than dissolves
  // (glucose, about 90 g in 100 g of water at room temperature).
  const ratio = between(0.05, solute.maxRatio);
  const mass = Math.max(1, Math.round(ratio * nWater * molarMass));
  const nSolute = mass / molarMass;
  const answer = nSolute / (nSolute + nWater);
  // Both amounts to as many figures as it takes for the two printed numbers to give the answer
  // printed. Where the answer lies close to a rounding step, the water's needs more than four.
  const fromPrinted = (solutes: number, waters: number) => solutes / (solutes + waters);
  let printedWater = nWater;
  let molSolute = '';
  for (let figures = 4; figures < 9; figures++) {
    printedWater = Number.parseFloat(nWater.toPrecision(figures));
    molSolute = formatCarried(nSolute, answer, (p) => fromPrinted(p, printedWater));
    const carried = fromPrinted(parseStudentNumber(molSolute), printedWater);
    if (formatAnswer(carried) === formatAnswer(answer)) break;
  }
  const molWater = n(printedWater);
  const total = n(Number.parseFloat((parseStudentNumber(molSolute) + printedWater).toPrecision(8)));
  return {
    id: crypto.randomUUID(),
    type: 'moleFraction',
    description: 'Mólhlutfall',
    given: { mass, molarMass, water },
    question: `Lausn er búin til úr ${formatAnswer(mass)} g af ${solute.dat} (${solute.formula}, mólmassi ${n(molarMass)} g/mól) og ${formatAnswer(water)} g af vatni (mólmassi ${n(WATER_MOLAR_MASS)} g/mól). Hvert er mólhlutfall ${solute.gen}?`,
    answer,
    unit: '',
    difficulty: 'hard',
    hints: [
      'Mólhlutfall = mól efnis ÷ mól allra efna í lausninni',
      `Mól ${solute.gen}: ${formatAnswer(mass)} g ÷ ${n(molarMass)} g/mól = ${molSolute} mól. Mól vatns: ${formatAnswer(water)} g ÷ ${n(WATER_MOLAR_MASS)} g/mól = ${molWater} mól`,
      `Mólhlutfall = ${molSolute} ÷ (${molSolute} + ${molWater}) = ${formatAnswer(answer)}`,
    ],
    steps: [
      {
        title: 'Gefið:',
        lines: [
          `${formatAnswer(mass)} g af ${solute.dat}, ${n(molarMass)} g/mól`,
          `${formatAnswer(water)} g af vatni, ${n(WATER_MOLAR_MASS)} g/mól`,
        ],
      },
      {
        title: 'Skref 1: Mól hvors efnis',
        lines: [
          `Mól ${solute.gen}: ${formatAnswer(mass)} g ÷ ${n(molarMass)} g/mól = ${molSolute} mól`,
          `Mól vatns: ${formatAnswer(water)} g ÷ ${n(WATER_MOLAR_MASS)} g/mól = ${molWater} mól`,
        ],
      },
      {
        title: 'Skref 2: Mól efnis deilt með mólum allra efna',
        lines: [
          `Alls: ${molSolute} mól + ${molWater} mól = ${total} mól`,
          `Mólhlutfall = ${molSolute} mól ÷ ${total} mól = ${formatAnswer(answer)}`,
          'Mólhlutfall hefur enga einingu.',
        ],
      },
    ],
    wrongRoutes: [
      {
        value: mass / (mass + water),
        message:
          'Þú notaðir grömm. Mólhlutfall er reiknað úr mólum: breyttu hvorum massa í mól fyrst.',
      },
      {
        value: nSolute / nWater,
        message:
          'Þú deildir með mólum vatnsins. Í mólhlutfalli er deilt með heildarfjölda móla, efnisins og vatnsins saman.',
      },
    ],
  };
}

export function generateUnitProblem(type: UnitProblemType): Problem {
  switch (type) {
    case 'massPercent':
      return generateMassPercentProblem();
    case 'ppm':
      return generatePpmProblem();
    case 'moleFraction':
      return generateMoleFractionProblem();
  }
}
