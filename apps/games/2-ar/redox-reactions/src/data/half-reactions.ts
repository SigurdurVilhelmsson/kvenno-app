export interface HalfReaction {
  species: string;
  speciesDisplay: string;
  product: string;
  productDisplay: string;
  electrons: number;
  isOxidation: boolean;
  coefficientSpecies: number;
  coefficientProduct: number;
  coefficientElectron: number;
}

export interface RedoxProblem {
  id: number;
  description: string;
  overallReaction: string;
  overallDisplay: string;
  oxidationHalf: HalfReaction;
  reductionHalf: HalfReaction;
  multiplierOx: number;
  multiplierRed: number;
  finalEquation: string;
  finalDisplay: string;
}

/** The steps a student answers in each problem, in order. */
export const STEPS = ['identify', 'write-ox', 'write-red', 'balance'] as const;
export type HalfReactionStep = (typeof STEPS)[number];

/**
 * The first hint of each step: how it is worked out, on any reaction. It costs nothing
 * (Siggi, 2026-12-25). It names no species and no number of electrons, so it says the same in all
 * six problems. Behind it `Sýna svarið` opens the step's own answer (`utils/step-answer.ts`).
 */
export const METHOD_HINTS: Readonly<Record<HalfReactionStep, string>> = {
  identify:
    'Berðu saman oxunartölu hvers frumefnis vinstra og hægra megin við örina. Hún hækkar þegar efnið oxast og lækkar þegar það afoxast.',
  'write-ox':
    'Berðu saman hleðsluna vinstra og hægra megin við örina. Hver rafeind er −1 og með rafeindunum á hleðslan að vera sú sama báðum megin.',
  'write-red':
    'Berðu saman hleðsluna vinstra og hægra megin við örina. Rafeindirnar bætast við vinstra megin og hver þeirra er −1. Þá á hleðslan að vera sú sama báðum megin.',
  balance:
    'Finndu minnsta samfeldi rafeindafjöldans í hálfhvörfunum tveimur. Svo margar rafeindir á hvort hálfhvarf að flytja.',
};

export const problems: RedoxProblem[] = [
  {
    id: 1,
    description: 'Sink og kopar(II)jónir',
    overallReaction: 'Zn + Cu²⁺ → Zn²⁺ + Cu',
    overallDisplay: 'Zn + Cu²⁺ → Zn²⁺ + Cu',
    oxidationHalf: {
      species: 'Zn',
      speciesDisplay: 'Zn',
      product: 'Zn²⁺',
      productDisplay: 'Zn²⁺',
      electrons: 2,
      isOxidation: true,
      coefficientSpecies: 1,
      coefficientProduct: 1,
      coefficientElectron: 2,
    },
    reductionHalf: {
      species: 'Cu²⁺',
      speciesDisplay: 'Cu²⁺',
      product: 'Cu',
      productDisplay: 'Cu',
      electrons: 2,
      isOxidation: false,
      coefficientSpecies: 1,
      coefficientProduct: 1,
      coefficientElectron: 2,
    },
    multiplierOx: 1,
    multiplierRed: 1,
    finalEquation: 'Zn + Cu²⁺ → Zn²⁺ + Cu',
    finalDisplay: 'Zn + Cu²⁺ → Zn²⁺ + Cu',
  },
  {
    id: 2,
    description: 'Járn og silfurjónir',
    overallReaction: 'Fe + Ag⁺ → Fe²⁺ + Ag',
    overallDisplay: 'Fe + Ag⁺ → Fe²⁺ + Ag',
    oxidationHalf: {
      species: 'Fe',
      speciesDisplay: 'Fe',
      product: 'Fe²⁺',
      productDisplay: 'Fe²⁺',
      electrons: 2,
      isOxidation: true,
      coefficientSpecies: 1,
      coefficientProduct: 1,
      coefficientElectron: 2,
    },
    reductionHalf: {
      species: 'Ag⁺',
      speciesDisplay: 'Ag⁺',
      product: 'Ag',
      productDisplay: 'Ag',
      electrons: 1,
      isOxidation: false,
      coefficientSpecies: 1,
      coefficientProduct: 1,
      coefficientElectron: 1,
    },
    multiplierOx: 1,
    multiplierRed: 2,
    finalEquation: 'Fe + 2Ag⁺ → Fe²⁺ + 2Ag',
    finalDisplay: 'Fe + 2Ag⁺ → Fe²⁺ + 2Ag',
  },
  {
    id: 3,
    description: 'Ál og vetnisjónir',
    overallReaction: 'Al + H⁺ → Al³⁺ + H₂',
    overallDisplay: 'Al + H⁺ → Al³⁺ + H₂',
    oxidationHalf: {
      species: 'Al',
      speciesDisplay: 'Al',
      product: 'Al³⁺',
      productDisplay: 'Al³⁺',
      electrons: 3,
      isOxidation: true,
      coefficientSpecies: 1,
      coefficientProduct: 1,
      coefficientElectron: 3,
    },
    reductionHalf: {
      species: 'H⁺',
      speciesDisplay: '2H⁺',
      product: 'H₂',
      productDisplay: 'H₂',
      electrons: 2,
      isOxidation: false,
      coefficientSpecies: 2,
      coefficientProduct: 1,
      coefficientElectron: 2,
    },
    multiplierOx: 2,
    multiplierRed: 3,
    finalEquation: '2Al + 6H⁺ → 2Al³⁺ + 3H₂',
    finalDisplay: '2Al + 6H⁺ → 2Al³⁺ + 3H₂',
  },
  {
    id: 4,
    description: 'Magnesíum og súrefni',
    overallReaction: 'Mg + O₂ → MgO',
    overallDisplay: 'Mg + O₂ → MgO',
    oxidationHalf: {
      species: 'Mg',
      speciesDisplay: 'Mg',
      product: 'Mg²⁺',
      productDisplay: 'Mg²⁺',
      electrons: 2,
      isOxidation: true,
      coefficientSpecies: 1,
      coefficientProduct: 1,
      coefficientElectron: 2,
    },
    reductionHalf: {
      species: 'O₂',
      speciesDisplay: 'O₂',
      product: 'O²⁻',
      productDisplay: '2O²⁻',
      electrons: 4,
      isOxidation: false,
      coefficientSpecies: 1,
      coefficientProduct: 2,
      coefficientElectron: 4,
    },
    multiplierOx: 2,
    multiplierRed: 1,
    finalEquation: '2Mg + O₂ → 2MgO',
    finalDisplay: '2Mg + O₂ → 2MgO',
  },
  {
    id: 5,
    description: 'Klór og kalíumbrómíð',
    overallReaction: 'Cl₂ + Br⁻ → Cl⁻ + Br₂',
    overallDisplay: 'Cl₂ + Br⁻ → Cl⁻ + Br₂',
    oxidationHalf: {
      species: 'Br⁻',
      speciesDisplay: '2Br⁻',
      product: 'Br₂',
      productDisplay: 'Br₂',
      electrons: 2,
      isOxidation: true,
      coefficientSpecies: 2,
      coefficientProduct: 1,
      coefficientElectron: 2,
    },
    reductionHalf: {
      species: 'Cl₂',
      speciesDisplay: 'Cl₂',
      product: 'Cl⁻',
      productDisplay: '2Cl⁻',
      electrons: 2,
      isOxidation: false,
      coefficientSpecies: 1,
      coefficientProduct: 2,
      coefficientElectron: 2,
    },
    multiplierOx: 1,
    multiplierRed: 1,
    finalEquation: 'Cl₂ + 2Br⁻ → 2Cl⁻ + Br₂',
    finalDisplay: 'Cl₂ + 2Br⁻ → 2Cl⁻ + Br₂',
  },
  {
    id: 6,
    description: 'Járn(III)jónir og tin(II)jónir',
    overallReaction: 'Fe³⁺ + Sn²⁺ → Fe²⁺ + Sn⁴⁺',
    overallDisplay: 'Fe³⁺ + Sn²⁺ → Fe²⁺ + Sn⁴⁺',
    oxidationHalf: {
      species: 'Sn²⁺',
      speciesDisplay: 'Sn²⁺',
      product: 'Sn⁴⁺',
      productDisplay: 'Sn⁴⁺',
      electrons: 2,
      isOxidation: true,
      coefficientSpecies: 1,
      coefficientProduct: 1,
      coefficientElectron: 2,
    },
    reductionHalf: {
      species: 'Fe³⁺',
      speciesDisplay: 'Fe³⁺',
      product: 'Fe²⁺',
      productDisplay: 'Fe²⁺',
      electrons: 1,
      isOxidation: false,
      coefficientSpecies: 1,
      coefficientProduct: 1,
      coefficientElectron: 1,
    },
    multiplierOx: 1,
    multiplierRed: 2,
    finalEquation: '2Fe³⁺ + Sn²⁺ → 2Fe²⁺ + Sn⁴⁺',
    finalDisplay: '2Fe³⁺ + Sn²⁺ → 2Fe²⁺ + Sn⁴⁺',
  },
];
