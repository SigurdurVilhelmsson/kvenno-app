/**
 * Part 2: eight reactions, each asked about four ways (what is oxidised, what is reduced, which
 * is the oxidising agent, which the reducing agent). The reason under a verdict is worked out
 * from `species` (`utils/slips.ts`), so it cannot disagree with the numbers in the picture.
 */

export interface RedoxReaction {
  id: number;
  equation: string;
  equationDisplay: string;
  species: { name: string; before: number; after: number }[];
  oxidized: string;
  reduced: string;
  oxidizingAgent: string;
  reducingAgent: string;
}

export const reactions: RedoxReaction[] = [
  {
    id: 1,
    equation: '2Na + Cl2 → 2NaCl',
    equationDisplay: '2Na + Cl₂ → 2NaCl',
    species: [
      { name: 'Na', before: 0, after: 1 },
      { name: 'Cl', before: 0, after: -1 },
    ],
    oxidized: 'Na',
    reduced: 'Cl',
    oxidizingAgent: 'Cl₂',
    reducingAgent: 'Na',
  },
  {
    id: 2,
    equation: 'Fe + CuSO4 → FeSO4 + Cu',
    equationDisplay: 'Fe + CuSO₄ → FeSO₄ + Cu',
    species: [
      { name: 'Fe', before: 0, after: 2 },
      { name: 'Cu', before: 2, after: 0 },
    ],
    oxidized: 'Fe',
    reduced: 'Cu',
    oxidizingAgent: 'Cu²⁺',
    reducingAgent: 'Fe',
  },
  {
    id: 3,
    equation: 'Zn + 2HCl → ZnCl2 + H2',
    equationDisplay: 'Zn + 2HCl → ZnCl₂ + H₂',
    species: [
      { name: 'Zn', before: 0, after: 2 },
      { name: 'H', before: 1, after: 0 },
    ],
    oxidized: 'Zn',
    reduced: 'H',
    oxidizingAgent: 'H⁺',
    reducingAgent: 'Zn',
  },
  {
    id: 4,
    equation: '2Mg + O2 → 2MgO',
    equationDisplay: '2Mg + O₂ → 2MgO',
    species: [
      { name: 'Mg', before: 0, after: 2 },
      { name: 'O', before: 0, after: -2 },
    ],
    oxidized: 'Mg',
    reduced: 'O',
    oxidizingAgent: 'O₂',
    reducingAgent: 'Mg',
  },
  {
    id: 5,
    equation: 'Cu + 2AgNO3 → Cu(NO3)2 + 2Ag',
    equationDisplay: 'Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag',
    species: [
      { name: 'Cu', before: 0, after: 2 },
      { name: 'Ag', before: 1, after: 0 },
    ],
    oxidized: 'Cu',
    reduced: 'Ag',
    oxidizingAgent: 'Ag⁺',
    reducingAgent: 'Cu',
  },
  {
    id: 6,
    equation: '2Fe2O3 + 3C → 4Fe + 3CO2',
    equationDisplay: '2Fe₂O₃ + 3C → 4Fe + 3CO₂',
    species: [
      { name: 'Fe', before: 3, after: 0 },
      { name: 'C', before: 0, after: 4 },
    ],
    oxidized: 'C',
    reduced: 'Fe',
    oxidizingAgent: 'Fe₂O₃',
    reducingAgent: 'C',
  },
  {
    id: 7,
    equation: 'Cl2 + 2KBr → 2KCl + Br2',
    equationDisplay: 'Cl₂ + 2KBr → 2KCl + Br₂',
    species: [
      { name: 'Cl', before: 0, after: -1 },
      { name: 'Br', before: -1, after: 0 },
    ],
    oxidized: 'Br',
    reduced: 'Cl',
    oxidizingAgent: 'Cl₂',
    reducingAgent: 'Br⁻',
  },
  {
    id: 8,
    equation: '2Al + 3CuO → Al2O3 + 3Cu',
    equationDisplay: '2Al + 3CuO → Al₂O₃ + 3Cu',
    species: [
      { name: 'Al', before: 0, after: 3 },
      { name: 'Cu', before: 2, after: 0 },
    ],
    oxidized: 'Al',
    reduced: 'Cu',
    oxidizingAgent: 'CuO',
    reducingAgent: 'Al',
  },
];

export type QuestionType = 'oxidized' | 'reduced' | 'oxidizing-agent' | 'reducing-agent';

export interface Question {
  type: QuestionType;
  label: string;
  hint: string;
}

export const questionTypes: Question[] = [
  {
    type: 'oxidized',
    label: 'Hvaða frumefni oxast?',
    hint: 'Frumefni sem oxast tapar rafeindum og oxunartala þess hækkar.',
  },
  {
    type: 'reduced',
    label: 'Hvaða frumefni afoxast?',
    hint: 'Frumefni sem afoxast tekur við rafeindum og oxunartala þess lækkar.',
  },
  {
    type: 'oxidizing-agent',
    label: 'Hvaða efni er oxarinn?',
    hint: 'Oxarinn tekur rafeindir frá hinu efninu og afoxast sjálfur.',
  },
  {
    type: 'reducing-agent',
    label: 'Hvaða efni er afoxarinn?',
    hint: 'Afoxarinn gefur hinu efninu rafeindir og oxast sjálfur.',
  },
];
