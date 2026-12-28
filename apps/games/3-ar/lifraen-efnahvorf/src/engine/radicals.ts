/**
 * A chain of radical reactions as one follows it: a radical meets something, and either takes a
 * piece of it, which leaves a new radical, or meets another radical, which ends the chain.
 */

export type Radical = 'Cl•' | 'CH₃•';
export type Partner = 'CH₄' | 'Cl₂' | 'stakeind';

export interface Meeting {
  /** The two sides of the equation. */
  equation: string;
  /** The radical that goes on, or null where the chain ends. */
  next: Radical | null;
  /** Molecules this step made, by formula. */
  made: readonly ('CH₃Cl' | 'HCl')[];
  /** `sama`: the same two things come out as went in. */
  kind: 'framhald' | 'lok' | 'sama';
}

const MEETINGS: Record<Radical, Record<Partner, Meeting>> = {
  'Cl•': {
    'CH₄': { equation: 'Cl• + CH₄ → HCl + CH₃•', next: 'CH₃•', made: ['HCl'], kind: 'framhald' },
    'Cl₂': { equation: 'Cl• + Cl₂ → Cl₂ + Cl•', next: 'Cl•', made: [], kind: 'sama' },
    stakeind: { equation: 'Cl• + Cl• → Cl₂', next: null, made: [], kind: 'lok' },
  },
  'CH₃•': {
    'CH₄': { equation: 'CH₃• + CH₄ → CH₄ + CH₃•', next: 'CH₃•', made: [], kind: 'sama' },
    'Cl₂': { equation: 'CH₃• + Cl₂ → CH₃Cl + Cl•', next: 'Cl•', made: ['CH₃Cl'], kind: 'framhald' },
    stakeind: { equation: 'CH₃• + CH₃• → CH₃CH₃', next: null, made: [], kind: 'lok' },
  },
};

export const meet = (radical: Radical, partner: Partner): Meeting => MEETINGS[radical][partner];

/** A molecule that joins itself into a chain, as the formula of its two halves. */
export interface Monomer {
  id: string;
  name: string;
  /** The two carbons with what hangs on them: `CH₂` and `CHCl`. */
  halves: readonly [string, string];
  polymer: string;
  use: string;
}

export const formulaOf = ({ halves }: Monomer): string => halves.join('=');
export const unitOf = ({ halves }: Monomer): string => `–${halves.join('–')}–`;
