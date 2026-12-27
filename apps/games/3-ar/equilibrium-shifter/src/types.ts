/**
 * Types for Equilibrium Shifter Game
 * Based on Le Chatelier's Principle
 */

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type GameMode = 'learning' | 'challenge';

export type ShiftDirection = 'left' | 'right' | 'none';

export type StressType =
  | 'add-reactant'
  | 'add-product'
  | 'remove-reactant'
  | 'remove-product'
  | 'increase-temp'
  | 'decrease-temp'
  | 'increase-pressure'
  | 'decrease-pressure'
  | 'add-catalyst';

export type Phase = 'g' | 'l' | 's' | 'aq';

export interface Molecule {
  formula: string;
  coefficient: number;
  phase: Phase;
}

export interface Thermodynamics {
  deltaH: number; // kJ/mol (positive = endothermic, negative = exothermic)
  type: 'endothermic' | 'exothermic';
}

export interface GasMoles {
  reactants: number;
  products: number;
}

export interface Stress {
  type: StressType;
  target: string | null; // Molecule formula (null for temperature, pressure, catalyst)
}

export interface Equilibrium {
  id: number;
  equation: string;
  nameIs: string;
  difficulty: DifficultyLevel;

  reactants: Molecule[];
  products: Molecule[];

  thermodynamics: Thermodynamics;
  gasMoles: GasMoles;

  /** What the reaction is or where it is used, without saying which way anything shifts it. */
  descriptionIs: string;

  possibleStresses: Stress[];
}

export interface ShiftResult {
  direction: ShiftDirection;
  /** The law applied to this stress, in a sentence or two. */
  explanationIs: string;
  /** The same shift told by the rates of the two reactions, in three steps in order. */
  reasoningIs: string[];
}
