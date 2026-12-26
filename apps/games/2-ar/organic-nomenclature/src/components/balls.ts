import { tokenCss } from '@shared/components';
import { ELEMENT_VISUALS } from '@shared/components/AnimatedMolecule';

/**
 * The balls of this game's own drawings, as CSS backgrounds (docs/drawing-style.md). A carbon has
 * the colour it has in every game's molecules.
 */
export const CARBON_BALL = tokenCss(ELEMENT_VISUALS.C.color);
/** What the name is built on, once it is right, and a metýlhópur beside its chain. */
export const TEAL_BALL = tokenCss('#0f766e');
/** The student's own mark. */
export const MARKED_BALL = tokenCss('#fdba74');
