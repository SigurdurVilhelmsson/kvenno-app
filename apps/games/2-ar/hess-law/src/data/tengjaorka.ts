/**
 * The six problems of Tengjaorka, every one from the book's ch07/m68741: its two worked
 * reactions with methanol and ethanol, and four of the exercises after the chapter.
 *
 * The first problem used to be H₂ + Cl₂ → 2HCl, whose answer the teaching page works out. It is
 * the same reaction with bromine since 2026-12-28, when the bond energies got a card of their
 * own and four problems in place of that one.
 */

import { reactionEnthalpy } from '@shared/data/thermo';
import { printDecimal } from '@shared/utils';

import { BOND_ENERGY, bondEnthalpy, type Bond } from '../engine/varmi';
import { fromBook, type HeatProblem, type HeatSlip } from './heat-problem';

type Bonds = readonly (readonly [Bond, number])[];

const SRC_7_5 = 'kafli 7, „Styrkur jóna- og samgildra tengja“';
const SRC_EXERCISES = `${SRC_7_5}, æfingadæmin um áætlaða vermibreytingu`;

/** ΔH in whole kJ, always with its sign. */
const signed = (kJ: number) => `${kJ > 0 ? '+' : ''}${printDecimal(kJ)}`;

const sumText = (list: Bonds) =>
  list.map(([b, n]) => `${n === 1 ? '' : `${n} × `}${BOND_ENERGY[b]}`).join(' + ');
const names = (list: Bonds) => list.map(([b, n]) => `${n === 1 ? 'eitt' : n} ${b}`).join(', ');

interface BondReaction {
  id: string;
  name: string;
  equation: string;
  broken: Bonds;
  formed: Bonds;
  slips: HeatSlip[];
  /** A last line under the working, where the estimate needs a word. */
  note?: string;
  source: string;
}

function bondProblem({
  id,
  name,
  equation,
  broken,
  formed,
  slips,
  note,
  source,
}: BondReaction): HeatProblem {
  const dH = bondEnthalpy(broken, formed);
  const used = [...new Set([...broken, ...formed].map(([b]) => b))];
  return {
    id,
    topic: 'tengi',
    name,
    setting: equation,
    given: used.map((b) => `D(${b}) = ${BOND_ENERGY[b]} kJ/mól`),
    question: 'Hvert er ΔH, í kJ, metið út frá tengjaorku?',
    unit: 'kJ',
    answer: dH,
    answerText: signed(dH),
    steps: [
      `Rofin tengi: ${names(broken)}. Mynduð tengi: ${names(formed)}.`,
      `ΔH = Σ D(rofin) − Σ D(mynduð) = (${sumText(broken)}) − (${sumText(formed)})`,
      `ΔH = ${signed(dH)} kJ`,
      ...(note ? [note] : []),
    ],
    slips: [
      {
        value: -dH,
        text: 'Formerkið er öfugt. Að rjúfa tengi kostar orku (+), að mynda tengi losar orku (−).',
      },
      ...slips,
    ],
    source,
  };
}

function hydrogenBromide(): HeatProblem {
  const broken: Bonds = [
    ['H–H', 1],
    ['Br–Br', 1],
  ];
  return bondProblem({
    id: 'hbr',
    name: 'Vetnisbrómíð myndast',
    equation: 'H₂(g) + Br₂(g) → 2HBr(g)',
    broken,
    formed: [['H–Br', 2]],
    slips: [
      {
        value: bondEnthalpy(broken, [['H–Br', 1]]),
        text: 'Tvær HBr-sameindir myndast, svo tvö H–Br-tengi.',
      },
    ],
    source: fromBook(SRC_EXERCISES),
  });
}

function ethane(): HeatProblem {
  const broken: Bonds = [
    ['C=C', 1],
    ['H–H', 1],
  ];
  return bondProblem({
    id: 'etan',
    name: 'Etan úr etýleni og vetni',
    equation: 'C₂H₄(g) + H₂(g) → C₂H₆(g)',
    broken,
    formed: [
      ['C–C', 1],
      ['C–H', 2],
    ],
    slips: [
      {
        value: bondEnthalpy(broken, [['C–H', 2]]),
        text: 'Í etani er eintengi milli kolefnisatómanna. Það telst með tengjunum sem myndast þegar tvítengið er talið rofið.',
      },
      {
        value: bondEnthalpy(broken, [
          ['C–C', 1],
          ['C–H', 1],
        ]),
        text: 'Tvö vetnisatóm bætast við, svo tvö C–H-tengi myndast.',
      },
    ],
    source: fromBook(SRC_EXERCISES),
  });
}

function methanol(): HeatProblem {
  const formed: Bonds = [
    ['C–H', 3],
    ['C–O', 1],
    ['O–H', 1],
  ];
  return bondProblem({
    id: 'metanol',
    name: 'Metanól úr kolmónoxíði og vetni',
    equation: 'CO(g) + 2H₂(g) → CH₃OH(g)',
    broken: [
      ['C≡O', 1],
      ['H–H', 2],
    ],
    formed,
    slips: [
      {
        value: bondEnthalpy(
          [
            ['C=O', 1],
            ['H–H', 2],
          ],
          formed
        ),
        text: 'Í kolmónoxíði er þrítengi milli C og O, ekki tvítengi: notaðu D(C≡O).',
      },
    ],
    source: fromBook(`${SRC_7_5}, dæmið um að reikna áætlaðar vermibreytingar út frá tengjaorku`),
  });
}

function ethanol(): HeatProblem {
  const formed: Bonds = [
    ['C–C', 1],
    ['C–H', 1],
    ['C–O', 1],
  ];
  return bondProblem({
    id: 'etanol',
    name: 'Etanól úr etýleni og vatni',
    equation: 'C₂H₄(g) + H₂O(g) → CH₃CH₂OH(g)',
    broken: [
      ['C=C', 1],
      ['O–H', 1],
    ],
    formed,
    slips: [
      {
        value: bondEnthalpy(
          [
            ['C–C', 1],
            ['O–H', 1],
          ],
          formed
        ),
        text: 'Í etýleni er tvítengi milli kolefnisatómanna: þar rofnar C=C, svo notaðu D(C=C).',
      },
    ],
    source: fromBook(`${SRC_7_5}, „Prófaðu þekkingu þína“ eftir dæmið um metanól`),
  });
}

function methaneIodine(): HeatProblem {
  const formed: Bonds = [
    ['C–I', 1],
    ['H–I', 1],
  ];
  return bondProblem({
    id: 'metan-jod',
    name: 'Metan og joð',
    equation: 'CH₄(g) + I₂(g) → CH₃I(g) + HI(g)',
    broken: [
      ['C–H', 1],
      ['I–I', 1],
    ],
    formed,
    slips: [
      {
        value: bondEnthalpy(
          [
            ['C–H', 4],
            ['I–I', 1],
          ],
          formed
        ),
        text: 'Þrjú af fjórum C–H-tengjum metans eru enn í CH₃I. Aðeins eitt rofnar.',
      },
    ],
    source: fromBook(SRC_EXERCISES),
  });
}

/** What the formation enthalpies give for the burning of ethene, kJ. */
export const ETHENE_FROM_FORMATION = reactionEnthalpy(
  [
    { formula: 'C₂H₄', phase: 'g', coefficient: 1 },
    { formula: 'O₂', phase: 'g', coefficient: 3 },
  ],
  [
    { formula: 'CO₂', phase: 'g', coefficient: 2 },
    { formula: 'H₂O', phase: 'g', coefficient: 2 },
  ]
);

function etheneBurns(): HeatProblem {
  const broken: Bonds = [
    ['C=C', 1],
    ['C–H', 4],
    ['O=O', 3],
  ];
  return bondProblem({
    id: 'etylen-bruni',
    name: 'Etýlen brennur',
    equation: 'C₂H₄(g) + 3O₂(g) → 2CO₂(g) + 2H₂O(g)',
    broken,
    formed: [
      ['C=O', 4],
      ['O–H', 4],
    ],
    slips: [
      {
        value: bondEnthalpy(broken, [
          ['C=O', 2],
          ['O–H', 4],
        ]),
        text: 'Í hverri CO₂-sameind eru tvö C=O-tengi og sameindirnar eru tvær.',
      },
      {
        value: bondEnthalpy(broken, [
          ['C=O', 4],
          ['O–H', 2],
        ]),
        text: 'Í hverri H₂O-sameind eru tvö O–H-tengi og sameindirnar eru tvær.',
      },
    ],
    note: `Úr myndunarvermi fæst ${signed(Math.round(ETHENE_FROM_FORMATION))} kJ. Tengin í CO₂ eru sterkari en meðalgildið fyrir C=O, svo matið víkur hér talsvert frá.`,
    source: fromBook(SRC_EXERCISES),
  });
}

export const TENGJAORKA_PROBLEMS: HeatProblem[] = [
  hydrogenBromide(),
  ethane(),
  methanol(),
  ethanol(),
  methaneIodine(),
  etheneBurns(),
];
