/**
 * The colours of the solutions and the solids this game pours, for its drawings. The words name
 * them too wherever they matter, since pale yellow and white are hard to tell apart on a phone
 * in a lit classroom.
 */

/** The ions that colour their solution. A solution of any others is colourless. */
const COLOURED_IONS: Record<string, string> = {
  'Cu²⁺': '#5aa9e0',
  'Fe³⁺': '#dfae5b',
  'Ni²⁺': '#7fc79a',
  'CrO₄²⁻': '#f0d04a',
};

/** The solids that are not white. */
const COLOURED_SOLIDS: Record<string, string> = {
  'PbI₂': '#f4c81f',
  'Fe(OH)₃': '#a4552a',
  CuS: '#35343a',
  'Ni(OH)₂': '#a5d8ae',
  'Ag₂CrO₄': '#b4432a',
};
const WHITE_SOLID = '#eef2f5';

export const solutionColor = (ions: string[]): string | undefined =>
  ions.map((ion) => COLOURED_IONS[ion]).find(Boolean);
export const solidColor = (formula: string): string => COLOURED_SOLIDS[formula] ?? WHITE_SOLID;
