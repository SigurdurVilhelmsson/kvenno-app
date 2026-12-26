export interface PeriodicConfigPuzzle {
  id: number;
  element: string;
  elementName_is: string;
  atomicNumber: number;
  nobleGasCore: string;
  fullShorthand: string;
  isException: boolean;
  exceptionExplanation_is?: string;
  options: string[];
}

export const periodicPuzzles: PeriodicConfigPuzzle[] = [
  {
    id: 1,
    element: 'Ca',
    elementName_is: 'Kalsíum',
    atomicNumber: 20,
    nobleGasCore: '[Ar]',
    fullShorthand: '[Ar] 4s²',
    isException: false,
    options: ['[Ar] 3d²', '[Ne] 3s² 3p⁶ 4s²', '[Ar] 4s²', '[Ar] 4s¹ 3d¹'],
  },
  {
    id: 2,
    element: 'Ti',
    elementName_is: 'Títan',
    atomicNumber: 22,
    nobleGasCore: '[Ar]',
    fullShorthand: '[Ar] 4s² 3d²',
    isException: false,
    options: ['[Ar] 4s² 3d²', '[Ar] 3d⁴', '[Ar] 4s¹ 3d³', '[Kr] 4s²'],
  },
  {
    id: 3,
    element: 'Cr',
    elementName_is: 'Króm',
    atomicNumber: 24,
    nobleGasCore: '[Ar]',
    fullShorthand: '[Ar] 4s¹ 3d⁵',
    isException: true,
    exceptionExplanation_is:
      'Króm er undantekning. Aufbau-röðin gefur [Ar] 4s² 3d⁴, en hálffullt 3d (3d⁵) er sérlega stöðugt. Þess vegna er ein rafeind í 3d í stað 4s.',
    options: ['[Ar] 4s² 3d⁴', '[Ar] 3d⁶', '[Ar] 4s² 3d³ 4p¹', '[Ar] 4s¹ 3d⁵'],
  },
  {
    id: 4,
    element: 'Cu',
    elementName_is: 'Kopar',
    atomicNumber: 29,
    nobleGasCore: '[Ar]',
    fullShorthand: '[Ar] 4s¹ 3d¹⁰',
    isException: true,
    exceptionExplanation_is:
      'Kopar er undantekning. Aufbau-röðin gefur [Ar] 4s² 3d⁹, en fullt 3d (3d¹⁰) er sérlega stöðugt. Þess vegna er ein rafeind í 3d í stað 4s.',
    options: ['[Ar] 4s² 3d⁹', '[Ar] 4s¹ 3d¹⁰', '[Ar] 3d¹¹', '[Kr] 4s¹'],
  },
  {
    id: 5,
    element: 'Br',
    elementName_is: 'Bróm',
    atomicNumber: 35,
    nobleGasCore: '[Ar]',
    fullShorthand: '[Ar] 4s² 3d¹⁰ 4p⁵',
    isException: false,
    options: ['[Kr] 4p⁵', '[Ar] 4s² 3d¹⁰ 4p⁶', '[Ar] 4s² 3d¹⁰ 4p⁵', '[Ar] 4s² 3d⁹ 4p⁶'],
  },
  {
    id: 6,
    element: 'Sr',
    elementName_is: 'Strontíum',
    atomicNumber: 38,
    nobleGasCore: '[Kr]',
    fullShorthand: '[Kr] 5s²',
    isException: false,
    options: ['[Kr] 4d²', '[Ar] 4s² 3d¹⁰ 4p⁶ 5s²', '[Kr] 5s¹ 4d¹', '[Kr] 5s²'],
  },
  {
    id: 7,
    element: 'Fe',
    elementName_is: 'Járn',
    atomicNumber: 26,
    nobleGasCore: '[Ar]',
    fullShorthand: '[Ar] 4s² 3d⁶',
    isException: false,
    options: ['[Ar] 3d⁸', '[Ar] 4s² 3d⁶', '[Ar] 4s¹ 3d⁷', '[Kr] 3d⁶'],
  },
  {
    id: 8,
    element: 'Se',
    elementName_is: 'Selen',
    atomicNumber: 34,
    nobleGasCore: '[Ar]',
    fullShorthand: '[Ar] 4s² 3d¹⁰ 4p⁴',
    isException: false,
    options: ['[Ar] 4s² 3d¹⁰ 4p⁴', '[Kr] 4p⁴', '[Ar] 4s² 3d¹⁰ 4p⁶', '[Ar] 4s² 3d⁸ 4p⁶'],
  },
];
