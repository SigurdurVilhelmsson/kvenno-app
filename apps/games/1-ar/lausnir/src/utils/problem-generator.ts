import { threeFigures } from '@shared/components/Sections';
import { formatDecimal } from '@shared/utils';

import { CHEMICALS } from '../data';
import { Problem, Difficulty, ProblemType, Chemical } from '../types';
import { formatAnswer, formatCarried, ML_SLIP } from './validation';

export function generateProblem(difficulty: Difficulty): Problem {
  const problemTypes: ProblemType[] = [
    'dilution',
    'molarity',
    'mixing',
    'molarityFromMass',
    'massFromMolarity',
  ];

  const availableTypes =
    difficulty === 'easy'
      ? ['dilution', 'molarity', 'molarityFromMass' as ProblemType]
      : problemTypes;

  const type = availableTypes[Math.floor(Math.random() * availableTypes.length)];

  // Get appropriate chemical
  const chemicalSet =
    difficulty === 'easy'
      ? CHEMICALS.simple
      : difficulty === 'medium'
        ? CHEMICALS.medium
        : CHEMICALS.hard;

  // 'molarity' and 'molarityFromMass' both open "Þú leysir ... af X" — they
  // instruct the student to measure out the pure substance and dissolve it.
  // Only a solid can be handled that way. The liquids and the one gas arrive as
  // bought stock solutions, so they stay in dilution, mixing and
  // massFromMolarity, which ask what a solution contains rather than telling the
  // student to make one from the pure substance.
  const dissolvesPureSubstance = type === 'molarity' || type === 'molarityFromMass';
  // Both restrictions apply to the same two types. molarityFromMass prints the
  // mass outright; molarity states the same quantity in moles — "Þú leysir
  // 0.00079 mól af Ca(OH)₂" is 58 mg on the balance, no more carryable out for
  // being unprinted.
  const pool = chemicalSet.filter(
    (c) => !dissolvesPureSubstance || (c.form === 'solid' && canBeWeighedOut(c))
  );
  const chemical = pool[Math.floor(Math.random() * pool.length)];
  if (!chemical) {
    // Unreachable with the shipped data — every difficulty keeps at least two
    // qualifying solids, which weighable-substances.test.ts asserts directly.
    // Failing here makes a future data edit that empties a pool obvious, rather
    // than rendering "Þú leysir undefined g" to a student.
    throw new Error(`Enginn hentugur efnaskostur fyrir ${type} (${difficulty})`);
  }

  switch (type) {
    case 'dilution':
      return generateDilutionProblem(difficulty, chemical);
    case 'molarity':
      return generateMolarityProblem(difficulty, chemical);
    case 'molarityFromMass':
      return generateMolarityFromMassProblem(difficulty, chemical);
    case 'massFromMolarity':
      return generateMassFromMolarityProblem(difficulty, chemical);
    case 'mixing':
      return generateMixingProblem(difficulty, chemical);
    default:
      return generateDilutionProblem(difficulty, chemical);
  }
}

/**
 * Smallest mass worth putting in front of a student. A school balance reads to
 * 0.01 g, so below about this the measurement is mostly its own error.
 */
const MIN_WEIGHABLE_G = 0.1;

/**
 * Can this substance yield a weighable mass across the whole range
 * generateMolarityFromMassProblem draws from?
 *
 * Derived rather than hand-flagged, so lowering a `maxMolarity` later drops the
 * substance out of the mass problems by itself instead of quietly asking for
 * milligrams. The worst case is the generator's lowest molarity — `drawMolarity`
 * floors at a fifth of the ceiling — at its smallest volume, 50 mL.
 */
function canBeWeighedOut(chemical: Chemical): boolean {
  const lowestMolarity = Math.min(0.2, Math.min(4, chemical.maxMolarity) * 0.2);
  return lowestMolarity * 0.05 * chemical.molarMass >= MIN_WEIGHABLE_G;
}

/** Round to a precision that stays readable for 29 g and for 0.37 g alike. */
function roundQuantity(value: number): number {
  if (value >= 10) return Math.round(value);
  if (value >= 1) return parseFloat(value.toFixed(1));
  return parseFloat(value.toPrecision(2));
}

/**
 * Round a quantity DOWN at the same precision. Used where the quantity is what
 * determines the molarity: rounding to two significant figures can round up, and
 * a value already at the ceiling then crosses it by a few percent.
 */
function floorQuantity(value: number): number {
  if (value >= 10) return Math.floor(value);
  if (value >= 1) return Math.floor(value * 10) / 10;
  if (value <= 0) return 0;
  const magnitude = Math.pow(10, Math.ceil(-Math.log10(value)) + 1);
  return Math.floor(value * magnitude) / magnitude;
}

/** A value printed as written, with the decimal comma. */
const n = (value: number): string => formatDecimal(value);

/** A given amount with three figures, since the answers are printed with three. */
const three = (value: number): string => threeFigures(value).text;

/** A volume in mL as litres: 250 mL is 0,250 L. */
const litres = (mL: number): string => three(mL / 1000);

/** What a solution of the substance is called: `NaCl-lausn`, `glúkósalausn`. */
export function solutionName(chemical: Chemical): string {
  return /^[A-Z]/.test(chemical.name) ? `${chemical.name}-lausn` : `${chemical.name}lausn`;
}

/**
 * Draw a molarity this substance can actually reach.
 *
 * Every generator used to draw its concentrations from a fixed range with no
 * reference to what dissolves, so the game asked students to work out the
 * concentration of solutions that cannot exist: up to 54 M HCl against a real
 * limit of 12 M, and any molarity at all of Ca(OH)2, which saturates at 0.022 M.
 * The requested band is kept where the ceiling allows it and compressed under
 * the ceiling where it does not.
 */
function drawMolarity(chemical: Chemical, lo: number, hi: number): number {
  const top = Math.min(hi, chemical.maxMolarity);
  const bottom = Math.min(lo, top * 0.2);
  return roundQuantity(bottom + Math.random() * (top - bottom));
}

function generateDilutionProblem(difficulty: Difficulty, chemical: Chemical): Problem {
  if (difficulty === 'easy') {
    const M1 = drawMolarity(chemical, 1, 5);
    const V1 = Math.round(Math.random() * 90 + 10);
    const V2 = Math.round(Math.random() * 380 + 120);
    const M2 = (M1 * V1) / V2;

    return {
      id: crypto.randomUUID(),
      type: 'dilution',
      chemical,
      description: 'Þynning',
      given: { M1, V1, V2 },
      question: `Þú ert með ${three(V1)} mL af ${three(M1)} M ${solutionName(chemical)}. Þú bætir vatni við þar til rúmmálið verður ${three(V2)} mL. Hver verður mólstyrkurinn?`,
      answer: M2,
      unit: 'M',
      difficulty: 'easy',
      hints: [
        'Vatnið bætir engum mólum við, svo M₁ × V₁ = M₂ × V₂.',
        `M₂ = M₁ × V₁ ÷ V₂ = ${three(M1)} M × ${three(V1)} mL ÷ ${three(V2)} mL`,
        `M₂ = ${formatAnswer(M2)} M`,
      ],
      steps: [
        {
          title: 'Gefið:',
          lines: [`M₁ = ${three(M1)} M, V₁ = ${three(V1)} mL, V₂ = ${three(V2)} mL`],
        },
        {
          title: 'Skref 1: Mólin eru jafnmörg fyrir og eftir',
          lines: ['Mól = M × V, svo M₁ × V₁ = M₂ × V₂'],
        },
        {
          title: 'Skref 2: M₂ einangrað og tölurnar settar inn',
          lines: [
            'M₂ = M₁ × V₁ ÷ V₂',
            `M₂ = ${three(M1)} M × ${three(V1)} mL ÷ ${three(V2)} mL = ${formatAnswer(M2)} M`,
          ],
        },
      ],
    };
  } else {
    const M1 = drawMolarity(chemical, 0.5, 5);
    const V1 = Math.round(Math.random() * 45 + 5);
    const V2 = Math.round(Math.random() * 440 + 60);
    // The question prints M₂ rounded, so the answer is worked back from the
    // printed value. Grading against the V₁ it was drawn from marked a correct
    // calculation wrong whenever the rounding moved it past 2 %. Three
    // significant figures rather than three decimals, which printed a sparingly
    // soluble substance's M₂ as 0,000.
    const M2 = parseFloat(((M1 * V1) / V2).toPrecision(3));
    const volume1 = (M2 * V2) / M1;

    return {
      id: crypto.randomUUID(),
      type: 'dilution',
      chemical,
      description: 'Rúmmál stofnlausnar',
      given: { M1, M2, V2 },
      question: `Þú þarft að útbúa ${three(V2)} mL af ${three(M2)} M ${solutionName(chemical)} með því að þynna ${three(M1)} M stofnlausn. Hve marga mL þarftu af stofnlausninni?`,
      answer: volume1,
      unit: 'mL',
      difficulty: difficulty,
      hints: [
        'Vatnið bætir engum mólum við, svo M₁ × V₁ = M₂ × V₂.',
        `V₁ = M₂ × V₂ ÷ M₁ = ${three(M2)} M × ${three(V2)} mL ÷ ${three(M1)} M`,
        `V₁ = ${formatAnswer(volume1)} mL`,
      ],
      steps: [
        {
          title: 'Gefið:',
          lines: [`M₁ = ${three(M1)} M, M₂ = ${three(M2)} M, V₂ = ${three(V2)} mL`],
        },
        {
          title: 'Skref 1: Mólin eru jafnmörg fyrir og eftir',
          lines: ['Mól = M × V, svo M₁ × V₁ = M₂ × V₂'],
        },
        {
          title: 'Skref 2: V₁ einangrað og tölurnar settar inn',
          lines: [
            'V₁ = M₂ × V₂ ÷ M₁',
            `V₁ = ${three(M2)} M × ${three(V2)} mL ÷ ${three(M1)} M = ${formatAnswer(volume1)} mL`,
          ],
        },
      ],
    };
  }
}

function generateMolarityProblem(difficulty: Difficulty, chemical: Chemical): Problem {
  const volume = parseFloat((Math.random() * 0.9 + 0.1).toFixed(2));
  const moles = floorQuantity(drawMolarity(chemical, 0.1, 5) * volume);
  const molarity = moles / volume;

  return {
    id: crypto.randomUUID(),
    type: 'molarity',
    chemical,
    description: 'Mólstyrkur',
    given: { moles, volume },
    question: `Þú leysir ${three(moles)} mól af ${chemical.name} í vatni svo að lausnin verður ${three(volume)} L. Hver er mólstyrkur hennar?`,
    answer: molarity,
    unit: 'M',
    difficulty: difficulty,
    hints: [
      'M = mól ÷ L',
      `M = ${three(moles)} mól ÷ ${three(volume)} L`,
      `M = ${formatAnswer(molarity)} M`,
    ],
    steps: [
      {
        title: 'Gefið:',
        lines: [`${three(moles)} mól af ${chemical.name}, ${three(volume)} L af lausn`],
      },
      {
        title: 'Skref 1: Mólum deilt með lítrum',
        lines: [
          'M = mól ÷ L',
          `M = ${three(moles)} mól ÷ ${three(volume)} L = ${formatAnswer(molarity)} M`,
        ],
      },
    ],
  };
}

function generateMolarityFromMassProblem(difficulty: Difficulty, chemical: Chemical): Problem {
  const volumeInML = Math.round(Math.random() * 450 + 50);
  const volumeInL = volumeInML / 1000;
  const massInGrams = floorQuantity(
    drawMolarity(chemical, 0.2, 4) * volumeInL * chemical.molarMass
  );
  const moles = massInGrams / chemical.molarMass;
  const molarity = moles / volumeInL;
  const carried = formatCarried(moles, molarity, (printed) => printed / volumeInL);
  const L = litres(volumeInML);

  return {
    id: crypto.randomUUID(),
    type: 'molarityFromMass',
    chemical,
    description: 'Mólstyrkur út frá massa',
    given: { massInGrams, molarMass: chemical.molarMass, volumeInML },
    question: `Þú leysir ${three(massInGrams)} g af ${chemical.displayName} í vatni svo að lausnin verður ${three(volumeInML)} mL. Mólmassi ${chemical.name} er ${n(chemical.molarMass)} g/mól. Hver er mólstyrkur lausnarinnar?`,
    answer: molarity,
    unit: 'M',
    difficulty: difficulty,
    hints: [
      'Fyrst mól = massi ÷ mólmassi, svo M = mól ÷ L.',
      `mól = ${three(massInGrams)} g ÷ ${n(chemical.molarMass)} g/mól = ${carried} mól og ${three(volumeInML)} mL = ${L} L`,
      `M = ${carried} mól ÷ ${L} L = ${formatAnswer(molarity)} M`,
    ],
    steps: [
      {
        title: 'Gefið:',
        lines: [
          `${three(massInGrams)} g af ${chemical.name}, ${n(chemical.molarMass)} g/mól, ${three(volumeInML)} mL af lausn`,
        ],
      },
      {
        title: 'Skref 1: Mól úr massa',
        lines: [
          'mól = massi ÷ mólmassi',
          `mól = ${three(massInGrams)} g ÷ ${n(chemical.molarMass)} g/mól = ${carried} mól`,
        ],
      },
      { title: 'Skref 2: mL í L', lines: [`${three(volumeInML)} mL ÷ 1000 = ${L} L`] },
      {
        title: 'Skref 3: Mólum deilt með lítrum',
        lines: ['M = mól ÷ L', `M = ${carried} mól ÷ ${L} L = ${formatAnswer(molarity)} M`],
      },
    ],
    // Divided by the mL.
    wrongRoutes: [{ value: molarity / 1000, message: ML_SLIP }],
  };
}

function generateMassFromMolarityProblem(difficulty: Difficulty, chemical: Chemical): Problem {
  const molarity = drawMolarity(chemical, 0.5, 2.5);
  const volumeInML = Math.round(Math.random() * 400 + 100);
  const volumeInL = volumeInML / 1000;
  const moles = molarity * volumeInL;
  // Unrounded. It used to be rounded to two significant figures — up to 5 %
  // from the value — and graded at 2 %, so about one massFromMolarity problem
  // in eight marked the exact answer wrong.
  const mass = moles * chemical.molarMass;
  const carried = formatCarried(moles, mass, (printed) => printed * chemical.molarMass);
  const L = litres(volumeInML);

  return {
    id: crypto.randomUUID(),
    type: 'massFromMolarity',
    chemical,
    description: 'Massi út frá mólstyrk',
    given: { molarity, volumeInML, molarMass: chemical.molarMass },
    question: `Þú ert með ${three(volumeInML)} mL af ${three(molarity)} M ${solutionName(chemical)}. Hve mörg grömm af ${chemical.name} eru í henni? Mólmassi ${chemical.name} er ${n(chemical.molarMass)} g/mól.`,
    answer: mass,
    unit: 'g',
    difficulty: difficulty,
    hints: [
      'Fyrst mól = M × L, svo massi = mól × mólmassi.',
      `${three(volumeInML)} mL = ${L} L, svo mól = ${three(molarity)} M × ${L} L = ${carried} mól`,
      `massi = ${carried} mól × ${n(chemical.molarMass)} g/mól = ${formatAnswer(mass)} g`,
    ],
    steps: [
      {
        title: 'Gefið:',
        lines: [
          `${three(volumeInML)} mL af ${three(molarity)} M ${solutionName(chemical)}, ${n(chemical.molarMass)} g/mól`,
        ],
      },
      { title: 'Skref 1: mL í L', lines: [`${three(volumeInML)} mL ÷ 1000 = ${L} L`] },
      {
        title: 'Skref 2: Mól úr mólstyrk',
        lines: ['mól = M × L', `mól = ${three(molarity)} M × ${L} L = ${carried} mól`],
      },
      {
        title: 'Skref 3: Massi úr mólum',
        lines: [
          'massi = mól × mólmassi',
          `massi = ${carried} mól × ${n(chemical.molarMass)} g/mól = ${formatAnswer(mass)} g`,
        ],
      },
    ],
    // Multiplied by the mL. From 1 g up the field refuses it as too high.
    wrongRoutes: [{ value: mass * 1000, message: ML_SLIP }],
  };
}

function generateMixingProblem(difficulty: Difficulty, chemical: Chemical): Problem {
  const M1 = drawMolarity(chemical, 1, 5);
  const V1 = Math.round(Math.random() * 90 + 10);
  const M2 = drawMolarity(chemical, 1, 5);
  const V2 = Math.round(Math.random() * 90 + 10);

  // Printed whole: a molarity has at most four decimals here and a volume in litres three, so
  // each product has seven at most. Rounding to nine only drops what the computer adds.
  const whole = (value: number) => Number.parseFloat(value.toFixed(9));
  const moles1 = whole((M1 * V1) / 1000);
  const moles2 = whole((M2 * V2) / 1000);
  const totalMoles = whole(moles1 + moles2);
  const finalMolarity = (M1 * V1 + M2 * V2) / (V1 + V2);
  const totalLitres = litres(V1 + V2);

  return {
    id: crypto.randomUUID(),
    type: 'mixing',
    chemical,
    description: 'Tveimur lausnum blandað saman',
    given: { M1, V1, M2, V2 },
    question: `Þú blandar ${three(V1)} mL af ${three(M1)} M ${solutionName(chemical)} saman við ${three(V2)} mL af ${three(M2)} M ${solutionName(chemical)}. Hver er mólstyrkur blöndunnar?`,
    answer: finalMolarity,
    unit: 'M',
    difficulty: difficulty,
    hints: [
      'Leggðu saman mólin úr báðum lausnunum og deildu með heildarrúmmálinu.',
      `M = (${three(M1)} × ${V1} + ${three(M2)} × ${V2}) ÷ (${V1} + ${V2})`,
      `M = ${formatAnswer(finalMolarity)} M`,
    ],
    steps: [
      {
        title: 'Gefið:',
        lines: [
          `Lausn 1: ${three(M1)} M, ${three(V1)} mL = ${litres(V1)} L`,
          `Lausn 2: ${three(M2)} M, ${three(V2)} mL = ${litres(V2)} L`,
        ],
      },
      {
        title: 'Skref 1: Mól í hvorri lausn og alls',
        lines: [
          `Lausn 1: ${three(M1)} M × ${litres(V1)} L = ${n(moles1)} mól`,
          `Lausn 2: ${three(M2)} M × ${litres(V2)} L = ${n(moles2)} mól`,
          `Alls: ${n(moles1)} + ${n(moles2)} = ${n(totalMoles)} mól`,
        ],
      },
      {
        title: 'Skref 2: Heildarrúmmálið',
        lines: [`${litres(V1)} L + ${litres(V2)} L = ${totalLitres} L`],
      },
      {
        title: 'Skref 3: Mólum deilt með lítrum',
        lines: [`M = ${n(totalMoles)} mól ÷ ${totalLitres} L = ${formatAnswer(finalMolarity)} M`],
      },
    ],
  };
}
