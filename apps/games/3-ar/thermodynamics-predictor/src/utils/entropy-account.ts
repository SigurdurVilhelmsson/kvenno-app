import {
  CELSIUS_OFFSET,
  reactionEnthalpy,
  reactionEntropy,
  type EnthalpyTerm,
} from '@shared/data/thermo';

/**
 * The entropy account of a process: what the system gains or loses, what the surroundings
 * gain or lose with the heat, and the two together. The sign of the sum is what decides
 * whether the process happens by itself (the book, ch. 16.3), and the same account times −T
 * is ΔG (ch. 16.4), so the last page's table is this one table multiplied through.
 *
 * Nothing here is typed in as a result. The ice is the book's worked example, 6,00 kJ for one
 * mole, and its own entropy change is that heat over the melting point: that makes the sum
 * zero at 0 °C, where ice and water stand together. (The book prints 22,1 J/K beside the
 * same 6,00 kJ, which leaves 0,1 at the melting point.) The three reactions come from the
 * book's appendix, `packages/shared/data/thermo.ts`.
 */

export type ProcessId = 'ice-cold' | 'ice-even' | 'ice-warm' | 'coldpack' | 'rust' | 'split';

export interface Process {
  id: ProcessId;
  /** ΔH in kJ: the heat the system takes in, negative when it gives heat out. */
  heat: number;
  /** The system's own entropy change, in J/K. */
  system: number;
  /** The surroundings' temperature, in K. */
  temperature: number;
}

/** Heat taken in by one mole of ice as it melts, in kJ (the book's ch. 16.3 example). */
export const ICE_HEAT = 6.0;

const ROOM = CELSIUS_OFFSET + 25;

function reaction(id: ProcessId, reactants: EnthalpyTerm[], products: EnthalpyTerm[]): Process {
  return {
    id,
    heat: reactionEnthalpy(reactants, products),
    system: reactionEntropy(reactants, products),
    temperature: ROOM,
  };
}

/** One mole of ice melting in a room at `celsius`. */
export function ice(id: ProcessId, celsius: number): Process {
  return {
    id,
    heat: ICE_HEAT,
    system: (ICE_HEAT * 1000) / CELSIUS_OFFSET,
    temperature: CELSIUS_OFFSET + celsius,
  };
}

/** The surroundings' temperature in whole degrees, on both scales. */
export const degrees = ({ temperature }: Process) => ({
  celsius: Math.round(temperature - CELSIUS_OFFSET),
  kelvin: Math.round(temperature),
});

export const PROCESSES: Record<ProcessId, Process> = {
  'ice-cold': ice('ice-cold', -10),
  'ice-even': ice('ice-even', 0),
  'ice-warm': ice('ice-warm', 10),
  // NH₄NO₃(s) → NH₄⁺(aq) + NO₃⁻(aq)
  coldpack: reaction(
    'coldpack',
    [{ formula: 'NH₄NO₃', phase: 's', coefficient: 1 }],
    [
      { formula: 'NH₄⁺', phase: 'aq', coefficient: 1 },
      { formula: 'NO₃⁻', phase: 'aq', coefficient: 1 },
    ]
  ),
  // 4Fe(s) + 3O₂(g) → 2Fe₂O₃(s)
  rust: reaction(
    'rust',
    [
      { formula: 'Fe', phase: 's', coefficient: 4 },
      { formula: 'O₂', phase: 'g', coefficient: 3 },
    ],
    [{ formula: 'Fe₂O₃', phase: 's', coefficient: 2 }]
  ),
  // 2H₂O(l) → 2H₂(g) + O₂(g)
  split: reaction(
    'split',
    [{ formula: 'H₂O', phase: 'l', coefficient: 2 }],
    [
      { formula: 'H₂', phase: 'g', coefficient: 2 },
      { formula: 'O₂', phase: 'g', coefficient: 1 },
    ]
  ),
};

/** The surroundings' entropy change in J/K: the heat they get over their temperature. */
export const surroundings = ({ heat, temperature }: Process): number =>
  (-heat * 1000) / temperature;

/** The system's and the surroundings' change together, in J/K. */
export const together = (process: Process): number => process.system + surroundings(process);

/** ΔG in kJ, which is the whole account times −T. */
export const freeEnergy = ({ heat, system, temperature }: Process): number =>
  heat - (temperature * system) / 1000;

/** How the account comes out. Less than a hundredth of a J/K is neither way. */
export function balance(process: Process): 'happens' | 'even' | 'not' {
  const change = together(process);
  if (Math.abs(change) < 0.01) return 'even';
  return change > 0 ? 'happens' : 'not';
}
