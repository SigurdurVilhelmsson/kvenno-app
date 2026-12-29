/**
 * Radioactive decay in numbers. Every answer in the game is worked out here.
 *
 * Half-lives are the Icelandic book's: appendix M (m68871), and chapter 21 (m68854) for F-18. The
 * one exception is technetium-99m, which the book gives as 8,01 klst. Its half-life is 6,01 klst
 * (6,0072 h in the IAEA's Live Chart of Nuclides, read on 2026-12-28), so the game says 6,0.
 */
export const LN2 = Math.LN2;

export interface Isotope {
  /** `joð-131`, as it stands in a sentence. */
  name: string;
  tHalf: number;
  unit: 'sek' | 'mín' | 'klst' | 'dagar' | 'ár';
}

export const ISOTOPES = {
  'Rn-220': { name: 'radon-220', tHalf: 55.6, unit: 'sek' },
  'Bi-212': { name: 'bismút-212', tHalf: 60.55, unit: 'mín' },
  'F-18': { name: 'flúor-18', tHalf: 110, unit: 'mín' },
  'Tc-99m': { name: 'teknetíum-99m', tHalf: 6.0, unit: 'klst' },
  'Pb-212': { name: 'blý-212', tHalf: 10.6, unit: 'klst' },
  'Na-24': { name: 'natríum-24', tHalf: 15.0, unit: 'klst' },
  'Rn-222': { name: 'radon-222', tHalf: 3.82, unit: 'dagar' },
  'I-131': { name: 'joð-131', tHalf: 8.04, unit: 'dagar' },
  'P-32': { name: 'fosfór-32', tHalf: 14.29, unit: 'dagar' },
  'Co-60': { name: 'kóbalt-60', tHalf: 5.27, unit: 'ár' },
  'Sr-90': { name: 'strontíum-90', tHalf: 29, unit: 'ár' },
  'Ra-226': { name: 'radíum-226', tHalf: 1600, unit: 'ár' },
  'C-14': { name: 'kolefni-14', tHalf: 5730, unit: 'ár' },
  'U-235': { name: 'úran-235', tHalf: 7.03e8, unit: 'ár' },
  'U-238': { name: 'úran-238', tHalf: 4.47e9, unit: 'ár' },
  'Th-232': { name: 'þóríum-232', tHalf: 1.4e10, unit: 'ár' },
} as const satisfies Record<string, Isotope>;
export type IsotopeId = keyof typeof ISOTOPES;

export const tHalf = (id: IsotopeId): number => ISOTOPES[id].tHalf;

/** k = ln 2 / t½, per whatever unit the half-life is in. */
export const decayConstant = (half: number): number => LN2 / half;
export const halfLifeOf = (k: number): number => LN2 / k;

/** The share of the nuclei left after a time in the half-life's own unit. */
export const shareLeft = (time: number, half: number): number => 2 ** (-time / half);

/** The time until only this share is left. */
export const timeTo = (share: number, half: number): number => -half * Math.log2(share);

/** The half-life of something of which this share is left after a time. */
export const halfLifeFrom = (share: number, time: number): number => -time / Math.log2(share);

/** The age of a rock from the amounts of parent and product in it, in moles or in atoms. */
export const ageOfRock = (parent: number, product: number, half: number): number =>
  timeTo(parent / (parent + product), half);

/** Moles of a nuclide in a mass of it: near enough, its mass number is its molar mass. */
export const moles = (mass: number, a: number): number => mass / a;

/** The same for this much of the time: the student typed `value`, give or take. */
export const near = (typed: number, value: number, percent = 2): boolean =>
  Math.abs(typed - value) <= Math.abs((value * percent) / 100);

/** One stretch of time for a sample: every nucleus still whole has the same chance to decay. */
export const pass = (
  sample: readonly (number | null)[],
  step: number,
  share: number,
  random: () => number
): (number | null)[] => sample.map((decayedIn) => decayedIn ?? (random() < share ? step : null));
