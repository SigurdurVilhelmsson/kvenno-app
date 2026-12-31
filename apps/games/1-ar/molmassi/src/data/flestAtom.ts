/**
 * Hvar eru flest atóm?: four samples, each given in its own way, and the student says which one
 * holds the most atoms and how many moles of atoms that is. The class's group work and spring
 * exams ask it every year; the substances and amounts here are the game's own.
 *
 * A sample is a formula and an amount. The moles of atoms, the right one, the slips and the
 * working are all worked out, so none can disagree with another (`flest-atom.test.ts`).
 */
import { formatDecimal, formatScientific } from '@shared/utils';
import { fixed, judgeTarget, share, type Target, type Verdict } from '@shared/utils/labRun';

import { atomWord } from './atomWords';
import { AVOGADRO, COMPOUNDS, STANDARD_MOLAR_VOLUME, STP_LABEL, type Compound } from './compounds';

export const FLEST_TITLE = 'Hvar eru flest atóm?';

export type AmountUnit = 'mol' | 'g' | 'count' | 'L';

export interface Sample {
  id: string;
  compound: Compound;
  unit: AmountUnit;
  amount: number;
  /** The amount as the screen gives it, to two figures or more. */
  given: string;
  /** Moles of the substance, and of the atoms asked about. */
  moles: number;
  atomMoles: number;
  /** How many of those atoms one formula holds. */
  perFormula: number;
}

export interface FlestProblem {
  id: string;
  prompt: string;
  /** The element asked about; all atoms when left out. */
  symbol?: string;
  samples: readonly Sample[];
  /** The numbers the samples are turned to moles with. */
  facts: readonly string[];
}

/** How far from the worked number the typed one may be. */
export const TOLERANCE = 0.03;

const compoundOf = (formula: string): Compound => {
  const found = COMPOUNDS.find((compound) => compound.formula === formula);
  if (!found) throw new Error(`${formula} is not in compounds.ts`);
  return found;
};

const molesOf = (compound: Compound, unit: AmountUnit, amount: number): number => {
  if (unit === 'mol') return amount;
  if (unit === 'g') return amount / compound.molarMass;
  if (unit === 'count') return amount / AVOGADRO;
  if (compound.state !== 'gas') throw new Error(`${compound.formula} is no gas at STP`);
  return amount / STANDARD_MOLAR_VOLUME;
};

/** Two figures, so that a whole number of moles is not read as an exact one. */
const digitsOf = (amount: number): string =>
  formatDecimal(amount, amount < 1 ? 2 : amount < 10 ? 1 : 0);

const amountText = (unit: AmountUnit, amount: number): string => {
  const digits = digitsOf(amount);
  if (unit === 'mol') return `${digits} mól af`;
  if (unit === 'g') return `${digits} g af`;
  if (unit === 'L') return `${digits} L af`;
  return `${formatScientific(amount)} sameindir af`;
};

type Written = [formula: string, unit: AmountUnit, amount: number];

function problem(
  id: string,
  prompt: string,
  written: readonly Written[],
  symbol?: string
): FlestProblem {
  const samples = written.map(([formula, unit, amount]): Sample => {
    const compound = compoundOf(formula);
    const perFormula = compound.elements
      .filter((element) => symbol === undefined || element.symbol === symbol)
      .reduce((sum, { count }) => sum + count, 0);
    const moles = molesOf(compound, unit, amount);
    return {
      id: formula,
      compound,
      unit,
      amount,
      given: `${amountText(unit, amount)} ${formula}`,
      moles,
      atomMoles: moles * perFormula,
      perFormula,
    };
  });
  const units = new Set(samples.map(({ unit }) => unit));
  const weighed = samples.filter(({ unit }) => unit === 'g');
  const facts = [
    ...(weighed.length > 0
      ? [
          `Mólmassi (g/mól): ${weighed
            .map(({ compound }) => `{${compound.formula} ${formatDecimal(compound.molarMass, 2)}}`)
            .join(', ')}`,
        ]
      : []),
    ...(units.has('count')
      ? [`Í einu móli eru {${formatScientific(AVOGADRO, 4)}} sameindir.`]
      : []),
    ...(units.has('L')
      ? [`Eitt mól af gasi er {${formatDecimal(STANDARD_MOLAR_VOLUME, 1)} L} við {${STP_LABEL}}.`]
      : []),
  ];
  return { id, prompt, symbol, samples, facts };
}

export const FLEST_PROBLEMS: readonly FlestProblem[] = [
  problem('mol', 'Í hvaða sýni eru flest atóm?', [
    ['O₂', 'mol', 2.0],
    ['NH₃', 'mol', 1.2],
    ['HCl', 'mol', 2.2],
    ['CO₂', 'mol', 1.5],
  ]),
  problem(
    'surefni',
    'Í hvaða sýni eru flest súrefnisatóm?',
    [
      ['C₂H₅OH', 'mol', 3.0],
      ['H₂SO₄', 'mol', 0.9],
      ['MgSO₄', 'mol', 0.8],
      ['H₂O₂', 'mol', 1.4],
    ],
    'O'
  ),
  problem('jafnthung', 'Öll sýnin eru jafn þung. Í hverju þeirra eru flest atóm?', [
    ['CO₂', 'g', 10],
    ['N₂', 'g', 10],
    ['CH₄', 'g', 10],
    ['H₂O', 'g', 10],
  ]),
  problem(
    'vetni',
    'Í hvaða sýni eru flest vetnisatóm?',
    [
      ['H₂SO₄', 'g', 60],
      ['H₂O', 'g', 36],
      ['HCl', 'g', 40],
      ['C₃H₈', 'g', 26],
    ],
    'H'
  ),
  problem('fjoldi', 'Sum sýnin eru gefin í mólum og önnur í sameindum. Hvar eru flest atóm?', [
    ['HCl', 'mol', 2.5],
    ['N₂', 'count', 1.8e24],
    ['C₂H₆', 'mol', 0.8],
    ['H₂O', 'count', 9.0e23],
  ]),
  problem(
    'kolefni',
    'Í hvaða sýni eru flest kolefnisatóm?',
    [
      ['CaCO₃', 'g', 80],
      ['CO₂', 'count', 7.0e23],
      ['C₆H₁₂O₆', 'g', 45],
      ['C₂H₆', 'g', 20],
    ],
    'C'
  ),
  problem('gas', 'Öll sýnin eru gas við STP. Í hverju þeirra eru flest atóm?', [
    ['O₂', 'L', 18],
    ['CO₂', 'L', 14],
    ['CH₄', 'L', 10],
    ['C₂H₆', 'L', 8.0],
  ]),
  problem('blandad', 'Sýnin eru gefin á ferns konar hátt. Í hverju þeirra eru flest atóm?', [
    ['O₂', 'mol', 3.1],
    ['CO₂', 'count', 1.2e24],
    ['C₂H₆', 'L', 20],
    ['CH₄', 'g', 24],
  ]),
];

/** `atóm` or `vetnisatóm`: what the problem asks about. The dative after `mól af` adds `-um`. */
export const atomsAsked = ({ symbol }: FlestProblem): string =>
  symbol ? atomWord(symbol) : 'atóm';

export const mostAtoms = ({ samples }: FlestProblem): Sample =>
  samples.reduce((most, sample) => (sample.atomMoles > most.atomMoles ? sample : most));

/** One sample's working, in one line. */
export function working(sample: Sample): string {
  const { compound, unit, amount, moles, perFormula, atomMoles } = sample;
  const digits = digitsOf(amount);
  const substance = formatDecimal(moles, 2);
  const step = {
    mol: '',
    g: `{${digits} g ÷ ${formatDecimal(compound.molarMass, 2)} g/mól} = `,
    L: `{${digits} L ÷ ${formatDecimal(STANDARD_MOLAR_VOLUME, 1)} L/mól} = `,
    count: `{${formatScientific(amount)} ÷ (${formatScientific(AVOGADRO, 4)})} = `,
  }[unit];
  return `${compound.formula}: ${step}{${substance} mól}, {${substance} × ${perFormula} = ${formatDecimal(atomMoles, 1)} mól}`;
}

/** The number for one sample, with what each known slip is told. Never the answer. */
export function targetOf(sample: Sample, atoms: string): Target {
  const printed = fixed(sample.atomMoles, 1);
  const slips = [
    ...(sample.perFormula > 1
      ? [
          {
            value: sample.moles,
            text: `Þetta eru mól af efninu sjálfu. Hve mörg ${atoms} eru í hverri formúlu?`,
          },
        ]
      : []),
    // A sample given in moles has no step to leave out before the atoms are counted.
    ...(sample.unit !== 'mol'
      ? [
          {
            value: sample.amount * sample.perFormula,
            text: 'Breyttu magninu fyrst í mól af efninu og margfaldaðu svo.',
          },
          {
            value: sample.amount,
            text: 'Þetta er talan sem var gefin. Breyttu henni í mól og margfaldaðu svo.',
          },
        ]
      : []),
  ];
  return {
    raw: sample.atomMoles,
    printed,
    accepts: share(sample.atomMoles, printed, TOLERANCE),
    coarse: 'Skrifaðu töluna með einum aukastaf.',
    slips,
    general: 'Finndu fyrst mól af efninu og margfaldaðu með fjölda atóma í formúlunni.',
  };
}

export const judgeSample = (problemAsked: FlestProblem, id: string, typed: string): Verdict =>
  judgeTarget(
    targetOf(
      problemAsked.samples.find((sample) => sample.id === id)!,
      atomsAsked(problemAsked)
    ),
    typed
  );

/** What a first wrong try is told: about the sample picked and the number typed for it. */
export function slipText(asked: FlestProblem, id: string, typed: string): string {
  const picked = asked.samples.find((sample) => sample.id === id)!;
  const verdict = judgeSample(asked, id, typed);
  if (picked === mostAtoms(asked)) return `Sýnið er rétt valið en talan ekki. ${verdict.hint}`;
  if (verdict.right) {
    return `Talan er rétt fyrir þetta sýni, en í öðru sýni eru fleiri ${atomsAsked(asked)}.`;
  }
  const most = (of: (sample: Sample) => number) =>
    asked.samples.every((sample) => of(sample) <= of(picked));
  const grams = asked.samples.every(({ unit }) => unit === 'g');
  if (most(({ moles }) => moles)) {
    return 'Hér eru flest mól af efninu, en fjöldi atóma fer líka eftir formúlunni.';
  }
  if (
    grams &&
    most(({ amount }) => amount) &&
    !asked.samples.every((s) => s.amount === picked.amount)
  ) {
    return 'Þetta sýni er þyngst, en massinn einn segir ekki hve mörg atómin eru.';
  }
  return `Í öðru sýni eru fleiri. ${verdict.hint}`;
}
