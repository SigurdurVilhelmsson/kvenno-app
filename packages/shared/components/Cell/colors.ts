/**
 * The colours electrodes, ions and solutions are drawn in, one place for every picture of a cell
 * (`2-ar/redox-reactions`, `3-ar/galvaniker`). They are the substances' own: Cu²⁺ is what makes a
 * solution blue, Ni²⁺ green, Fe²⁺ a pale green and Fe³⁺ yellow. The other ions have no colour, so
 * their balls are pale and their solutions are drawn without one.
 */

/**
 * Oxun is orange and afoxun blue in every box and label, and the anóða and the katóða with them
 * (`docs/game-ux-standard.md`, "What means what"). Never red or green, which are a verdict's.
 * Drawn through `HalfBox`.
 */
export const HALF_STYLE = {
  oxun: {
    box: 'border-orange-200 bg-orange-50',
    heading: 'text-orange-800',
    text: 'text-orange-950',
    line: '#c2410c',
  },
  afoxun: {
    box: 'border-blue-200 bg-blue-50',
    heading: 'text-blue-800',
    text: 'text-blue-950',
    line: '#1d4ed8',
  },
} as const;
export type Half = keyof typeof HALF_STYLE;

/** An electron is blue in every game. */
export const ELECTRON_COLOR = '#3b82f6';

export const METAL_COLOR = {
  Zn: '#94a3b8',
  Cu: '#c2622d',
  Mg: '#c3cad1',
  Al: '#ccd4da',
  Fe: '#8b8f94',
  Ni: '#b3ab95',
  Sn: '#b9c0c4',
  Pb: '#6b7280',
  Ag: '#d5dbe0',
  Pt: '#a8adb5',
} as const;

export const ION_COLOR = {
  'Cu²⁺': '#2563eb',
  'Zn²⁺': '#a3b1c6',
  'Mg²⁺': '#e2d9c8',
  'Fe²⁺': '#a7c796',
  'Ag⁺': '#d8d4e6',
  'SO₄²⁻': '#f1efec',
} as const;

/**
 * A colourless solution. Paler than the shared `WATER`, which is a pale blue: in these pictures
 * the question is whether a solution is blue.
 */
export const CLEAR_SOLUTION = '#deecf0';
/** A solution holding Cu²⁺ at its strongest here. */
export const COPPER_SOLUTION = '#4a9fdd';
