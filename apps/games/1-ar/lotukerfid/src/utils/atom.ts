import { ELEMENTS, type Element } from '../data/elements';
import { chargeText, ionFormula } from '../data/ions';

/**
 * What a set of protons, neutrons and electrons is — the arithmetic of Atómsmiðjan and of the
 * practice that follows it.
 *
 * The book's three sentences (`ch02/m68692`): the number of protons is the atomic number and says
 * which element it is; protons and neutrons together are the mass number; and the charge is the
 * number of protons less the number of electrons. Everything the two screens print is worked out
 * from the three counts here, so a readout cannot disagree with the drawing beside it.
 */

export interface Atom {
  protons: number;
  neutrons: number;
  electrons: number;
}

export type Particle = keyof Atom;

export const PARTICLES: Particle[] = ['protons', 'neutrons', 'electrons'];

/**
 * The first twenty elements, where the shells fill 2, 8, 8, 2. Scandium would be the first whose
 * new electron goes to the third shell, which this drawing does not teach.
 */
export const FIRST_TWENTY: Element[] = ELEMENTS.filter((e) => e.atomicNumber <= 20).sort(
  (a, b) => a.atomicNumber - b.atomicNumber
);

/** How far each count can be set. An atom always has a proton: without one there is no element. */
export const LIMITS: Record<Particle, { min: number; max: number }> = {
  protons: { min: 1, max: 20 },
  neutrons: { min: 0, max: 28 },
  electrons: { min: 0, max: 20 },
};

const SHELL_ROOM = [2, 8, 8, 2];

export function elementOf(atom: Atom): Element {
  const element = FIRST_TWENTY[atom.protons - 1];
  if (!element) throw new Error(`No element with ${atom.protons} protons among the first twenty`);
  return element;
}

export const massNumberOf = (atom: Atom): number => atom.protons + atom.neutrons;

export const chargeOf = (atom: Atom): number => atom.protons - atom.electrons;

/** Electrons in each shell, innermost first; a shell without electrons is left out. */
export function shellsOf(electrons: number): number[] {
  let left = electrons;
  const shells: number[] = [];
  for (const room of SHELL_ROOM) {
    if (left <= 0) break;
    shells.push(Math.min(room, left));
    left -= room;
  }
  if (left > 0) throw new Error(`${electrons} electrons do not fit the first four shells`);
  return shells;
}

const RAISED = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

/** `¹⁴C`, `²³Na⁺`, `¹⁶O²⁻`: the mass number before the symbol and the charge after it. */
export function atomSymbol(atom: Atom): string {
  const mass = [...String(massNumberOf(atom))].map((digit) => RAISED[Number(digit)]).join('');
  const { symbol } = elementOf(atom);
  const charge = chargeOf(atom);
  return mass + (charge === 0 ? symbol : ionFormula({ symbol, charge, name: '' }));
}

/** `0`, `1+`, `2−`. */
export const chargeLabel = (atom: Atom): string =>
  chargeOf(atom) === 0 ? '0' : chargeText(chargeOf(atom));

export const sameAtom = (a: Atom, b: Atom): boolean => PARTICLES.every((p) => a[p] === b[p]);

/** One particle more or fewer, kept inside the limits. */
export function changed(atom: Atom, particle: Particle, by: 1 | -1): Atom {
  const { min, max } = LIMITS[particle];
  return { ...atom, [particle]: Math.min(max, Math.max(min, atom[particle] + by)) };
}

/** The neutral atom of an element, by symbol, with this mass number. */
export function neutralAtom(symbol: string, massNumber: number): Atom {
  const element = FIRST_TWENTY.find((e) => e.symbol === symbol);
  if (!element) throw new Error(`${symbol} is not among the first twenty elements`);
  const protons = element.atomicNumber;
  return { protons, neutrons: massNumber - protons, electrons: protons };
}
