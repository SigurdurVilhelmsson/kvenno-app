import { formatDecimal } from '../../utils';

/** An energy profile: the energies of its turning points in kJ/mól, reactants to products. */
export type Profile = readonly number[];

export const stepsOf = (profile: Profile): number => (profile.length - 1) / 2;

/** What each step climbs, from the bottom before it to its own top. */
export const activationEnergies = (profile: Profile): number[] =>
  Array.from({ length: stepsOf(profile) }, (_, i) => profile[2 * i + 1] - profile[2 * i]);

/** The step with the highest Ea, counted from 1. */
export function slowStep(profile: Profile): number {
  const energies = activationEnergies(profile);
  return energies.indexOf(Math.max(...energies)) + 1;
}

export const deltaH = (profile: Profile): number => profile[profile.length - 1] - profile[0];

export type Place = 'hvarfefni' | 'toppur' | 'milliefni' | 'myndefni';
export const placeAt = (profile: Profile, index: number): Place =>
  index === 0
    ? 'hvarfefni'
    : index === profile.length - 1
      ? 'myndefni'
      : index % 2 === 1
        ? 'toppur'
        : 'milliefni';

export const letterOf = (index: number): string => 'ABCDEFGHI'[index];

/** An energy as the drawing prints it, with a real minus sign. */
export const energyText = (value: number): string => formatDecimal(value, 0).replace('-', '−');
