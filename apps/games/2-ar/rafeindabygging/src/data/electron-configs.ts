export interface ElectronConfigPuzzle {
  id: number;
  element: string;
  elementName_is: string;
  atomicNumber: number;
  correctConfig: string;
  orbitalOrder: string[];
  electronCounts: number[];
  explanation_is: string;
}

export const configPuzzles: ElectronConfigPuzzle[] = [
  {
    id: 1,
    element: 'H',
    elementName_is: 'Vetni',
    atomicNumber: 1,
    correctConfig: '1s¹',
    orbitalOrder: ['1s'],
    electronCounts: [1],
    explanation_is: 'Eina rafeind vetnis fer í 1s, undirhvolfið með lægstu orkuna.',
  },
  {
    id: 2,
    element: 'C',
    elementName_is: 'Kolefni',
    atomicNumber: 6,
    correctConfig: '1s² 2s² 2p²',
    orbitalOrder: ['1s', '2s', '2p'],
    electronCounts: [2, 2, 2],
    explanation_is:
      'Fjórar rafeindir fylla 1s og 2s og tvær fara í 2p. Þær fara hvor í sitt svigrúm (regla Hunds).',
  },
  {
    id: 3,
    element: 'N',
    elementName_is: 'Nitur',
    atomicNumber: 7,
    correctConfig: '1s² 2s² 2p³',
    orbitalOrder: ['1s', '2s', '2p'],
    electronCounts: [2, 2, 3],
    explanation_is: 'Þrjár rafeindir fara í 2p, ein í hvert svigrúm (regla Hunds).',
  },
  {
    id: 4,
    element: 'O',
    elementName_is: 'Súrefni',
    atomicNumber: 8,
    correctConfig: '1s² 2s² 2p⁴',
    orbitalOrder: ['1s', '2s', '2p'],
    electronCounts: [2, 2, 4],
    explanation_is:
      'Fjórar rafeindir fara í 2p. Svigrúmin þar eru þrjú, svo tvær rafeindir parast og tvær eru óparaðar.',
  },
  {
    id: 5,
    element: 'Na',
    elementName_is: 'Natríum',
    atomicNumber: 11,
    correctConfig: '1s² 2s² 2p⁶ 3s¹',
    orbitalOrder: ['1s', '2s', '2p', '3s'],
    electronCounts: [2, 2, 6, 1],
    explanation_is:
      'Tíu rafeindir fylla fyrsta og annað hvolf. Sú ellefta byrjar þriðja hvolfið og fer í 3s.',
  },
  {
    id: 6,
    element: 'Cl',
    elementName_is: 'Klór',
    atomicNumber: 17,
    correctConfig: '1s² 2s² 2p⁶ 3s² 3p⁵',
    orbitalOrder: ['1s', '2s', '2p', '3s', '3p'],
    electronCounts: [2, 2, 6, 2, 5],
    explanation_is: 'Í 3p eru fimm rafeindir. Það vantar eina til að undirhvolfið sé fullt.',
  },
  {
    id: 7,
    element: 'Fe',
    elementName_is: 'Járn',
    atomicNumber: 26,
    correctConfig: '1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d⁶',
    orbitalOrder: ['1s', '2s', '2p', '3s', '3p', '4s', '3d'],
    electronCounts: [2, 2, 6, 2, 6, 2, 6],
    explanation_is: '4s fyllist á undan 3d. Síðustu sex rafeindirnar fara í 3d.',
  },
  {
    id: 8,
    element: 'Kr',
    elementName_is: 'Krypton',
    atomicNumber: 36,
    correctConfig: '1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d¹⁰ 4p⁶',
    orbitalOrder: ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p'],
    electronCounts: [2, 2, 6, 2, 6, 2, 10, 6],
    explanation_is: 'Krypton er eðalgas. Öll undirhvolf upp í 4p eru full.',
  },
];

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
};

/**
 * Normalize config string for comparison: strip the separators a student may type between
 * subshells (spaces, commas, semicolons) and a caret before an exponent, and convert
 * superscripts to digits. `1s2, 2s2`, `1s^2 2s^2` and `1s² 2s²` are one answer
 * (decisions item 64).
 */
export function normalizeConfig(input: string): string {
  return input
    .replace(/[\s,;^]+/g, '')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => SUPERSCRIPT_MAP[c] ?? c)
    .toLowerCase();
}
