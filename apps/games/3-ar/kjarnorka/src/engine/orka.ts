import { neutrons, nuclide, type NuclideLike } from '@shared/engine/nuclei';

import { ATOM_MASS, type NuclideId } from '../data/masses';

/**
 * Mass and energy of nuclei. The constants are printed to the student with each task, to the
 * figures they have here, so a student with a calculator gets the game's own answer.
 */

/** In amu. */
export const PROTON = 1.007276;
export const NEUTRON = 1.008665;
export const ELECTRON = 0.000549;

/** One amu in kg, the speed of light in m/s, and the particles in a mole. */
export const KG = 1.6605e-27;
export const C = 2.998e8;
export const AVOGADRO = 6.022e23;

/** The energy in J that stands for a mass in amu, and for a mass in kg. */
export const energyOfKg = (kg: number): number => kg * C * C;
export const energyOf = (amu: number): number => energyOfKg(amu * KG);

/** The protons and neutrons of a nucleus, each on its own. */
export const looseMass = (id: NuclideLike): number =>
  nuclide(id).z * PROTON + neutrons(id) * NEUTRON;

/** The atom without its electrons. */
export const nuclearMass = (id: NuclideId): number => ATOM_MASS[id] - nuclide(id).z * ELECTRON;

/** Massarýrð: how much lighter the nucleus is than its parts. */
export const defect = (id: NuclideId): number => looseMass(id) - nuclearMass(id);
export const bindingEnergy = (id: NuclideId): number => energyOf(defect(id));
export const perNucleon = (id: NuclideId): number => bindingEnergy(id) / nuclide(id).a;

/** The mass of what goes in or comes out, a free neutron written as `n`. Atoms, in amu. */
export type Taking = readonly (NuclideId | 'n')[];
export const massOf = (side: Taking): number =>
  side.reduce((sum, id) => sum + (id === 'n' ? NEUTRON : ATOM_MASS[id]), 0);

/**
 * The mass a reaction loses, in amu: above zero when it releases energy. The masses are those of
 * atoms, which is the same thing wherever both sides have equally many electrons.
 */
export const lost = (before: Taking, after: Taking): number => massOf(before) - massOf(after);

/** The typed number is this one, give or take what rounding on the way does to it. */
export const near = (typed: number, value: number, share = 0.01): boolean =>
  Math.abs(typed - value) <= Math.abs(value) * share;
