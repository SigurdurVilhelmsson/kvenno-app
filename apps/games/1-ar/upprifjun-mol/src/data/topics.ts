import { anyTask, equationTask, type ReviewTopic } from '@shared/components/Sections';

import {
  combustion,
  dilution,
  empirical,
  gramsForSolution,
  gramsToGrams,
  ionConcentration,
  leftOver,
  massPercent,
  molarityFromMass,
  molecular,
  moleculesToGrams,
  molesToGrams,
  mostAtoms,
  mostProduct,
  netIonic,
  percentYield,
  precipitate,
} from './make';
import { PRACTISED } from './practised';

export const MID_TITLE = 'Fyrir æfingaprófið';
export const FINAL_TITLE = 'Fyrir lokaprófið';

const balance = (id: string, left: string[], right: string[], coefficients: number[]) =>
  anyTask(
    equationTask({
      id,
      prompt: 'Stilltu jöfnuna með lægstu heilu tölunum.',
      left,
      right,
      coefficients,
    })
  );

const BALANCE: ReviewTopic = {
  id: 'balance',
  practised: PRACTISED.balance,
  variants: [
    balance('stilla-al', ['Al', 'HCl'], ['AlCl₃', 'H₂'], [2, 6, 2, 3]),
    balance('stilla-nh3', ['NH₃', 'O₂'], ['NO', 'H₂O'], [4, 5, 4, 6]),
    balance('stilla-fe', ['Fe₂O₃', 'C'], ['Fe', 'CO₂'], [2, 3, 4, 3]),
  ],
};
const EMPIRICAL: ReviewTopic = {
  id: 'empirical',
  practised: PRACTISED.empirical,
  variants: [
    empirical('reynslu-p', 'P₂O₅'),
    empirical('reynslu-s', 'Na₂S₂O₃'),
    empirical('reynslu-n', 'NH₂'),
  ],
};
const IRON = {
  left: [
    ['Fe₂O₃', 1],
    ['Al', 2],
  ],
  right: [
    ['Fe', 2],
    ['Al₂O₃', 1],
  ],
} as const;
const CHLORATE = {
  left: [['KClO₃', 2]],
  right: [
    ['KCl', 2],
    ['O₂', 3],
  ],
} as const;
const PROPANE = {
  left: [
    ['C₃H₈', 1],
    ['O₂', 5],
  ],
  right: [
    ['CO₂', 3],
    ['H₂O', 4],
  ],
} as const;
const GRAMS: ReviewTopic = {
  id: 'grams',
  practised: PRACTISED.massToMass,
  variants: [
    gramsToGrams('gromm-fe', IRON, 25, IRON.left[0], IRON.right[0]),
    gramsToGrams('gromm-o2', CHLORATE, 15, CHLORATE.left[0], CHLORATE.right[1]),
    gramsToGrams('gromm-co2', PROPANE, 12, PROPANE.left[0], PROPANE.right[0]),
  ],
};

/** Balancing, moles and formulas: what is taught before the practice exam. */
export const MID_TOPICS: readonly ReviewTopic[] = [
  BALANCE,
  {
    id: 'combustion',
    practised: PRACTISED.combustion,
    variants: [
      combustion('bruni-pentan', 'Pentan', 'C₅H₁₂'),
      combustion('bruni-butan', 'Bútan', 'C₄H₁₀'),
      combustion('bruni-propanon', 'Própanon', 'C₃H₆O'),
    ],
  },
  {
    id: 'percent',
    practised: PRACTISED.molarMass,
    variants: [
      massPercent('prosenta-n', 'CO(NH₂)₂', 'N', 'niturs'),
      massPercent('prosenta-ca', 'CaCO₃', 'Ca', 'kalsíums'),
      massPercent('prosenta-k', 'KNO₃', 'K', 'kalíums'),
    ],
  },
  {
    id: 'moles',
    practised: PRACTISED.moles,
    variants: [
      molesToGrams('mol-soda', 0.45, 'Na₂CO₃'),
      molesToGrams('mol-sykur', 0.125, 'C₁₂H₂₂O₁₁'),
      molesToGrams('mol-kopar', 0.3, 'CuSO₄'),
    ],
  },
  {
    id: 'molecules',
    practised: PRACTISED.chains,
    variants: [
      moleculesToGrams('sameindir-co2', 15, 'CO₂'),
      moleculesToGrams('sameindir-vatn', 9, 'H₂O'),
      moleculesToGrams('sameindir-glukosi', 4.5, 'C₆H₁₂O₆'),
    ],
  },
  {
    id: 'atoms',
    practised: PRACTISED.mostAtoms,
    variants: [
      mostAtoms('atom-1', [
        { amount: 2, unit: 'mól', formula: 'NH₃' },
        { amount: 2, unit: 'mól', formula: 'CO₂' },
        { amount: 45, unit: 'g', formula: 'H₂O' },
        { amount: 96, unit: 'g', formula: 'O₂' },
      ]),
      mostAtoms('atom-2', [
        { amount: 1, unit: 'mól', formula: 'C₂H₆' },
        { amount: 3, unit: 'mól', formula: 'N₂' },
        { amount: 40, unit: 'g', formula: 'CH₄' },
        { amount: 80, unit: 'g', formula: 'Ca' },
      ]),
      mostAtoms('atom-3', [
        { amount: 2.5, unit: 'mól', formula: 'SO₂' },
        { amount: 1, unit: 'mól', formula: 'C₂H₅OH' },
        { amount: 34, unit: 'g', formula: 'NH₃' },
        { amount: 56, unit: 'g', formula: 'Fe' },
      ]),
    ],
  },
  EMPIRICAL,
  {
    id: 'molecular',
    practised: PRACTISED.molecular,
    variants: [
      molecular('sameind-ribosi', 'CH₂O', 5, 'C₅H₁₀O₅'),
      molecular('sameind-c-vitamin', 'C₃H₄O₃', 2, 'C₆H₈O₆'),
      molecular('sameind-fosfor', 'P₂O₅', 2, 'P₄O₁₀'),
    ],
  },
  GRAMS,
];

const RUST = {
  left: [
    ['Fe', 4],
    ['O₂', 3],
  ],
  right: [['Fe₂O₃', 2]],
} as const;
const SULFIDE = {
  left: [
    ['H₂S', 2],
    ['O₂', 3],
  ],
  right: [
    ['SO₂', 2],
    ['H₂O', 2],
  ],
} as const;
const CHLORIDE = {
  left: [
    ['Fe', 2],
    ['Cl₂', 3],
  ],
  right: [['FeCl₃', 2]],
} as const;
const COPPER = {
  left: [
    ['Cu', 2],
    ['O₂', 1],
  ],
  right: [['CuO', 2]],
} as const;
const ZINC = {
  left: [
    ['Zn', 1],
    ['S', 1],
  ],
  right: [['ZnS', 1]],
} as const;
const LIME = {
  left: [
    ['Ca', 2],
    ['O₂', 1],
  ],
  right: [['CaO', 2]],
} as const;

/** The whole course, with most weight on what comes after the practice exam. */
export const FINAL_TOPICS: readonly ReviewTopic[] = [
  BALANCE,
  EMPIRICAL,
  GRAMS,
  {
    id: 'limiting',
    practised: PRACTISED.limiting,
    variants: [
      mostProduct('mest-ryd', { ...RUST, start: [5, 3] }, RUST.right[0]),
      mostProduct('mest-so2', { ...SULFIDE, start: [3, 3.6] }, SULFIDE.right[0]),
      mostProduct('mest-fecl3', { ...CHLORIDE, start: [1.4, 1.8] }, CHLORIDE.right[0]),
    ],
  },
  {
    id: 'left',
    practised: PRACTISED.limiting,
    variants: [
      leftOver('afgangur-ryd', { ...RUST, start: [2, 2.5] }),
      leftOver('afgangur-h2s', { ...SULFIDE, start: [4, 4.5] }),
      leftOver('afgangur-gas', { ...PROPANE, start: [0.6, 2] }),
    ],
  },
  {
    id: 'yield',
    practised: PRACTISED.yield,
    variants: [
      percentYield('heimtur-cu', COPPER, 8, 8.5, COPPER.left[0], COPPER.right[0]),
      percentYield('heimtur-zn', ZINC, 13, 14.7, ZINC.left[0], ZINC.right[0]),
      percentYield('heimtur-ca', LIME, 10, 11.2, LIME.left[0], LIME.right[0]),
    ],
  },
  {
    id: 'precipitate',
    practised: PRACTISED.precipitate,
    variants: [
      precipitate({
        id: 'botnfall-agcl',
        salts: ['AgNO₃', 'NaCl'],
        products: ['AgCl', 'NaNO₃'],
        falls: 'AgCl',
        why: 'Klóríð eru auðleyst, en ekki klóríð silfurs. Nítrat og natríumsölt eru auðleyst.',
      }),
      precipitate({
        id: 'botnfall-baso4',
        salts: ['BaCl₂', 'Na₂SO₄'],
        products: ['BaSO₄', 'NaCl'],
        falls: 'BaSO₄',
        why: 'Flest súlföt eru auðleyst, en BaSO₄ er torleyst. Natríumsölt eru auðleyst.',
      }),
      precipitate({
        id: 'botnfall-ekkert',
        salts: ['KNO₃', 'NaCl'],
        products: ['KCl', 'NaNO₃'],
        falls: null,
        why: 'KCl og NaNO₃ eru bæði auðleyst, svo allar jónirnar haldast í lausninni.',
      }),
    ],
  },
  {
    id: 'netionic',
    practised: PRACTISED.netIonic,
    variants: [
      netIonic({
        id: 'netto-pbi2',
        salts: ['Pb(NO₃)₂', 'KI'],
        cation: 'Pb²⁺',
        anion: 'I⁻',
        anions: 2,
        solid: 'PbI₂',
        spectators: '2K⁺ + 2NO₃⁻',
        whole: 'Pb(NO₃)₂ + 2KI → PbI₂ + 2KNO₃',
      }),
      netIonic({
        id: 'netto-caco3',
        salts: ['CaCl₂', 'Na₂CO₃'],
        cation: 'Ca²⁺',
        anion: 'CO₃²⁻',
        anions: 1,
        solid: 'CaCO₃',
        spectators: '2Na⁺ + 2Cl⁻',
        whole: 'CaCl₂ + Na₂CO₃ → CaCO₃ + 2NaCl',
      }),
      netIonic({
        id: 'netto-mgoh2',
        salts: ['MgCl₂', 'NaOH'],
        cation: 'Mg²⁺',
        anion: 'OH⁻',
        anions: 2,
        solid: 'Mg(OH)₂',
        spectators: '2Na⁺ + 2Cl⁻',
        whole: 'MgCl₂ + 2NaOH → Mg(OH)₂ + 2NaCl',
      }),
    ],
  },
  {
    id: 'ion',
    practised: PRACTISED.ions,
    variants: [
      ionConcentration('jon-na', 'Na₃PO₄', 0.25, 'Na⁺', 3, 1),
      ionConcentration('jon-cl', 'CaCl₂', 0.35, 'Cl⁻', 2, 1),
      ionConcentration('jon-so4', 'Al₂(SO₄)₃', 0.15, 'SO₄²⁻', 3, 2),
    ],
  },
  {
    id: 'dilution',
    practised: PRACTISED.solutions,
    variants: [
      dilution('thynning-hcl', 'HCl', 6, 40, 500),
      dilution('thynning-naoh', 'NaOH', 1.5, 50, 300),
      dilution('thynning-cuso4', 'CuSO₄', 0.8, 25, 250),
    ],
  },
  {
    id: 'molarity',
    practised: PRACTISED.solutions,
    variants: [
      molarityFromMass('styrkur-nacl', 14, 'NaCl', 400),
      molarityFromMass('styrkur-naoh', 6, 'NaOH', 250),
      molarityFromMass('styrkur-kno3', 18, 'KNO₃', 750),
    ],
  },
  {
    id: 'weigh',
    practised: PRACTISED.solutions,
    variants: [
      gramsForSolution('vigta-kcl', 300, 0.4, 'KCl'),
      gramsForSolution('vigta-na2co3', 250, 0.12, 'Na₂CO₃'),
      gramsForSolution('vigta-glukosi', 150, 0.6, 'C₆H₁₂O₆'),
    ],
  },
];
