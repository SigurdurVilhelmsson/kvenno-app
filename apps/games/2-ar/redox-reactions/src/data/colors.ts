/**
 * The colours this game draws metals, ions and solutions in. They are the shared ones
 * (`@shared/components`, `Cell/colors.ts`), so that a cell looks the same in every game.
 */
import { CLEAR_SOLUTION, COPPER_SOLUTION, mix } from '@shared/components';

export {
  CLEAR_SOLUTION as CLEAR,
  COPPER_SOLUTION as COPPER_BLUE,
  ELECTRON_COLOR,
  HALF_STYLE,
  ION_COLOR,
  METAL_COLOR,
  type Half,
} from '@shared/components';

/** The solution when this share of the Cu²⁺ is left, 0 to 1. */
export const copperSolution = (share: number) => mix(CLEAR_SOLUTION, COPPER_SOLUTION, share);
