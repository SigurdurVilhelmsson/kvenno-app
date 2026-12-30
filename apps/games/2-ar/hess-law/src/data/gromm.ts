/**
 * The six problems of Frá grömmum í kJ: a mass of one substance, by way of its moles, to the heat
 * of the reaction as written. EFNA2EH05 does this from ch. 5 on (its section 5.4), and part 1
 * multiplies an equation by moles only.
 *
 * The problems are the game's own. Every ΔH comes from the book's formation enthalpies
 * (`@shared/data/thermo`) and every molar mass from the formula, so nothing here is typed as an
 * answer. Each worked step divides or multiplies the numbers it prints.
 */

import { reactionEnthalpy } from '@shared/data/thermo';
import { molarMassOf, printDecimal } from '@shared/utils';

import { kjLabel } from '../utils/kj-label';
import { fig3, type HeatProblem, type HeatSlip } from './heat-problem';

type Species = Parameters<typeof reactionEnthalpy>[0][number];

const SOURCE =
  'Gildi ΔH er reiknað úr myndunarvermi í viðauka G í kennslubókinni (Efnafræði 2e). Á jöfnublaðinu eru sum gildin önnur.';

/** ΔH of an equation to the one decimal it is printed with, so a student works with our number. */
const enthalpy = (reactants: Species[], products: Species[]) =>
  Number(reactionEnthalpy(reactants, products).toFixed(1));

/** M to the two decimals it is printed with. */
export const molarMass = (formula: string) => Math.round(molarMassOf(formula) * 100 + 1e-6) / 100;

export interface MassReaction {
  equation: string;
  /** kJ for the equation as written. */
  deltaH: number;
  /** The substance weighed, and its coefficient in the equation. */
  formula: string;
  coefficient: number;
}

/** kJ for a mass of the reaction's substance. */
export function heatOfMass(r: MassReaction, massG: number): number {
  return (massG / molarMass(r.formula)) * (r.deltaH / r.coefficient);
}

const METHANE: MassReaction = {
  equation: 'CH₄(g) + 2O₂(g) → CO₂(g) + 2H₂O(l)',
  deltaH: enthalpy(
    [
      { formula: 'CH₄', phase: 'g', coefficient: 1 },
      { formula: 'O₂', phase: 'g', coefficient: 2 },
    ],
    [
      { formula: 'CO₂', phase: 'g', coefficient: 1 },
      { formula: 'H₂O', phase: 'l', coefficient: 2 },
    ]
  ),
  formula: 'CH₄',
  coefficient: 1,
};

const HYDROGEN: MassReaction = {
  equation: '2H₂(g) + O₂(g) → 2H₂O(l)',
  deltaH: enthalpy(
    [
      { formula: 'H₂', phase: 'g', coefficient: 2 },
      { formula: 'O₂', phase: 'g', coefficient: 1 },
    ],
    [{ formula: 'H₂O', phase: 'l', coefficient: 2 }]
  ),
  formula: 'H₂',
  coefficient: 2,
};

/** The two fuels of the teaching page's strip. No problem asks about either. */
export const KANNA_FUELS = [
  { id: 'metan', name: 'Metan', ...METHANE },
  { id: 'vetni', name: 'Vetni', ...HYDROGEN },
] as const;

const perMole = (r: MassReaction) =>
  `(${kjLabel(r.deltaH)} kJ / ${r.coefficient} mól ${r.formula})`;

/** The wrong numbers a slip gives for a mass turned into kJ. */
function massSlips(r: MassReaction, massG: number): HeatSlip[] {
  const answer = heatOfMass(r, massG);
  const slips: HeatSlip[] = [
    {
      value: -answer,
      text: 'Formerkið er öfugt. ΔH er neikvætt þegar varmi losnar og jákvætt þegar hvarfið tekur til sín varma.',
    },
    {
      value: (massG * r.deltaH) / r.coefficient,
      text: 'Hér vantar mólmassann. ΔH á við mól en ekki grömm: breyttu grömmunum fyrst í mól.',
    },
  ];
  if (r.coefficient > 1) {
    slips.push({
      value: answer * r.coefficient,
      text: `ΔH á við jöfnuna eins og hún er skrifuð. Gáðu að stuðli ${r.formula} í henni.`,
    });
  }
  return slips;
}

function massProblem(p: {
  id: string;
  name: string;
  setting: string;
  massG: number;
  massText: string;
  question: string;
  reaction: MassReaction;
}): HeatProblem {
  const { reaction: r, massG } = p;
  const answer = heatOfMass(r, massG);
  const M = printDecimal(molarMass(r.formula), 2);
  const moles = massG / molarMass(r.formula);
  return {
    id: p.id,
    topic: 'massi',
    name: p.name,
    setting: p.setting,
    given: [
      r.equation,
      `ΔH = ${kjLabel(r.deltaH)} kJ`,
      `m(${r.formula}) = ${p.massText} g, M = ${M} g/mól`,
    ],
    question: p.question,
    unit: 'kJ',
    answer,
    answerText: fig3(answer, true),
    steps: [
      `n(${r.formula}) = ${p.massText} g / ${M} g/mól = ${fig3(moles)} mól`,
      r.coefficient === 1
        ? `Í jöfnunni fylgja ${kjLabel(r.deltaH)} kJ hverju móli af ${r.formula}.`
        : `Í jöfnunni fylgja ${kjLabel(r.deltaH)} kJ hverjum ${r.coefficient} mólum af ${r.formula}.`,
      `ΔH = ${fig3(moles)} mól × ${perMole(r)} = ${fig3(answer, true)} kJ`,
    ],
    slips: massSlips(r, massG),
    source: SOURCE,
  };
}

const sulfur = () =>
  massProblem({
    id: 'brennisteinn',
    name: 'Brennisteinn brennur',
    setting: 'Brennisteinn brennur með bláum loga og verður að brennisteinsdíoxíði.',
    massG: 20,
    massText: '20,0',
    question: 'Hvert er ΔH þegar 20,0 g af brennisteini brenna, í kJ, með formerki?',
    reaction: {
      equation: 'S(s) + O₂(g) → SO₂(g)',
      deltaH: enthalpy(
        [
          { formula: 'S', phase: 's', coefficient: 1 },
          { formula: 'O₂', phase: 'g', coefficient: 1 },
        ],
        [{ formula: 'SO₂', phase: 'g', coefficient: 1 }]
      ),
      formula: 'S',
      coefficient: 1,
    },
  });

const aluminium = () =>
  massProblem({
    id: 'flugeldar',
    name: 'Ál í flugeldum',
    setting: 'Hvítu blossarnir í flugeldum eru oft álduft sem brennur.',
    massG: 15,
    massText: '15,0',
    question: 'Hvert er ΔH þegar 15,0 g af áli brenna, í kJ, með formerki?',
    reaction: {
      equation: '4Al(s) + 3O₂(g) → 2Al₂O₃(s)',
      deltaH: enthalpy(
        [
          { formula: 'Al', phase: 's', coefficient: 4 },
          { formula: 'O₂', phase: 'g', coefficient: 3 },
        ],
        [{ formula: 'Al₂O₃', phase: 's', coefficient: 2 }]
      ),
      formula: 'Al',
      coefficient: 4,
    },
  });

const limestone = () =>
  massProblem({
    id: 'kalksteinn',
    name: 'Kalksteinn hitaður',
    setting: 'Kalksteinn (kalsíumkarbónat) er hitaður í ofni og klofnar.',
    massG: 250,
    massText: '250',
    question: 'Hvert er ΔH þegar 250 g af CaCO₃ klofna, í kJ, með formerki?',
    reaction: {
      equation: 'CaCO₃(s) → CaO(s) + CO₂(g)',
      deltaH: enthalpy(
        [{ formula: 'CaCO₃', phase: 's', coefficient: 1 }],
        [
          { formula: 'CaO', phase: 's', coefficient: 1 },
          { formula: 'CO₂', phase: 'g', coefficient: 1 },
        ]
      ),
      formula: 'CaCO₃',
      coefficient: 1,
    },
  });

/** The mass of a product: the ratio is read off the other side of the equation. */
const thermite = () =>
  massProblem({
    id: 'jarn-ur-oxidi',
    name: 'Bráðið járn úr járnoxíði',
    setting: 'Ál tekur súrefnið af járn(III)oxíði. Hvarfið er svo heitt að járnið bráðnar.',
    massG: 28,
    massText: '28,0',
    question: 'Hvert er ΔH þegar 28,0 g af járni myndast, í kJ, með formerki?',
    reaction: {
      equation: '2Al(s) + Fe₂O₃(s) → Al₂O₃(s) + 2Fe(s)',
      deltaH: enthalpy(
        [
          { formula: 'Al', phase: 's', coefficient: 2 },
          { formula: 'Fe₂O₃', phase: 's', coefficient: 1 },
        ],
        [
          { formula: 'Al₂O₃', phase: 's', coefficient: 1 },
          { formula: 'Fe', phase: 's', coefficient: 2 },
        ]
      ),
      formula: 'Fe',
      coefficient: 2,
    },
  });

/** The equation is given one way and asked about the other, with part 1's first rule. */
function ammonia(): HeatProblem {
  const forward = enthalpy(
    [
      { formula: 'N₂', phase: 'g', coefficient: 1 },
      { formula: 'H₂', phase: 'g', coefficient: 3 },
    ],
    [{ formula: 'NH₃', phase: 'g', coefficient: 2 }]
  );
  const turned: MassReaction = {
    equation: '2NH₃(g) → N₂(g) + 3H₂(g)',
    deltaH: -forward,
    formula: 'NH₃',
    coefficient: 2,
  };
  const problem = massProblem({
    id: 'ammoniak',
    name: 'Ammóníak klofnar',
    setting: 'Gefin er jafnan fyrir myndun ammóníaks en spurt er um öfuga hvarfið.',
    massG: 60,
    massText: '60,0',
    question: 'Hvert er ΔH þegar 60,0 g af NH₃ klofna í N₂ og H₂, í kJ, með formerki?',
    reaction: turned,
  });
  return {
    ...problem,
    given: [
      'N₂(g) + 3H₂(g) → 2NH₃(g)',
      `ΔH = ${kjLabel(forward)} kJ`,
      problem.given[problem.given.length - 1],
    ],
    steps: [`Jöfnunni er snúið við: ΔH = ${kjLabel(-forward)} kJ fyrir ${turned.equation}`].concat(
      problem.steps
    ),
    slips: [
      {
        value: -problem.answer,
        text: 'Jafnan sem er gefin sýnir myndun ammóníaks. Hér klofnar það, svo að snúa þarf jöfnunni við.',
      },
      ...problem.slips.slice(1),
    ],
  };
}

/** The other way round: from the kJ to the mass. */
function ethanol(): HeatProblem {
  const r: MassReaction = {
    equation: 'C₂H₅OH(l) + 3O₂(g) → 2CO₂(g) + 3H₂O(l)',
    deltaH: enthalpy(
      [
        { formula: 'C₂H₅OH', phase: 'l', coefficient: 1 },
        { formula: 'O₂', phase: 'g', coefficient: 3 },
      ],
      [
        { formula: 'CO₂', phase: 'g', coefficient: 2 },
        { formula: 'H₂O', phase: 'l', coefficient: 3 },
      ]
    ),
    formula: 'C₂H₅OH',
    coefficient: 1,
  };
  const released = 500;
  const M = molarMass(r.formula);
  const moles = released / -r.deltaH;
  const mass = moles * M;
  return {
    id: 'etanol-massi',
    topic: 'massi',
    name: 'Etanól í prímus',
    setting: 'Það þarf 500 kJ til að hita vatn á prímus sem brennir etanóli.',
    given: [
      r.equation,
      `ΔH = ${kjLabel(r.deltaH)} kJ`,
      `M(${r.formula}) = ${printDecimal(M, 2)} g/mól`,
    ],
    question: 'Hve mörg grömm af etanóli þurfa að brenna til að 500 kJ losni?',
    unit: 'g',
    answer: mass,
    answerText: fig3(mass),
    steps: [
      `Eitt mól af etanóli gefur frá sér ${printDecimal(-r.deltaH, 1)} kJ.`,
      `n = 500 kJ / ${printDecimal(-r.deltaH, 1)} kJ/mól = ${fig3(moles)} mól`,
      `m = ${fig3(moles)} mól × ${printDecimal(M, 2)} g/mól = ${fig3(mass)} g`,
    ],
    slips: [
      { value: moles, text: 'Þetta er fjöldi móla. Spurt er um grömm.' },
      {
        value: (-r.deltaH / released) * M,
        text: 'Hlutfallið snýr öfugt. 500 kJ er minna en eitt mól gefur frá sér.',
      },
    ],
    source: SOURCE,
  };
}

export const GROMM_PROBLEMS: HeatProblem[] = [
  sulfur(),
  aluminium(),
  limestone(),
  thermite(),
  ammonia(),
  ethanol(),
];
