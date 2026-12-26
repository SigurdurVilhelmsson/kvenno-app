/**
 * The colours this game draws metals, ions and solutions in, one place for all its pictures.
 * They are the substances' own: Cu²⁺ is what makes a solution blue, Fe²⁺ a pale green, and
 * the other ions have no colour, so their balls are pale and their solutions are drawn without one.
 */
import { mix } from '@shared/components';

export const METAL_COLOR = {
  Zn: '#94a3b8',
  Cu: '#c2622d',
  Mg: '#c3cad1',
  Fe: '#8b8f94',
  Ag: '#d5dbe0',
} as const;

export const ION_COLOR = {
  'Cu²⁺': '#2563eb',
  'Zn²⁺': '#cbd5e1',
  'Mg²⁺': '#e2d9c8',
  'Fe²⁺': '#a7c796',
  'Ag⁺': '#d8d4e6',
  'SO₄²⁻': '#f1efec',
} as const;

/**
 * A colourless solution. Paler than the shared `WATER`, which is a pale blue: here the question is
 * whether a solution is blue.
 */
export const CLEAR = '#deecf0';
/** A solution holding Cu²⁺ at its strongest here. */
export const COPPER_BLUE = '#4a9fdd';

/** The solution when this share of the Cu²⁺ is left, 0 to 1. */
export const copperSolution = (share: number) => mix(CLEAR, COPPER_BLUE, share);
