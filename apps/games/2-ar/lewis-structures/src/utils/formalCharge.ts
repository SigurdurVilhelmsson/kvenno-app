/**
 * Formal charge, and the book's way of choosing between Lewis formulas with it.
 *
 * Everything here is counted from a drawing: a charge the game prints cannot disagree with the
 * structure it labels, and which of several candidates is preferred is worked out, not stored.
 * Source: Efnafræði 2e, kafli 7, „Formlegar hleðslur og vokmyndir“ (m68740).
 */

import { ELECTRONEGATIVITY as BOOK_ELECTRONEGATIVITY } from '@shared/data/electronegativity';

import type { LewisDrawing } from './lewisLayout';

/** Valence electrons of the neutral atom: its group in the periodic table. */
export const VALENCE: Record<string, number> = { H: 1, C: 4, N: 5, O: 6, S: 6, Cl: 7 };

const BOND_ELECTRONS = { none: 0, single: 2, double: 4, triple: 6 } as const;

export interface ChargeLine {
  atom: string;
  valence: number;
  lone: number;
  bonding: number;
  charge: number;
}

/** Formal charge counted for each atom of a drawing, central first: valence − (lone + ½ × bonding). */
export function chargeLines(d: LewisDrawing): ChargeLine[] {
  const line = (atom: string, lone: number, bonding: number): ChargeLine => {
    const valence = VALENCE[atom];
    if (valence === undefined) throw new Error(`No valence count for ${atom}`);
    return { atom, valence, lone, bonding, charge: valence - (lone + bonding / 2) };
  };
  return [
    line(
      d.central.symbol,
      2 * d.central.lonePairs,
      d.outer.reduce((s, o) => s + BOND_ELECTRONS[o.bond], 0)
    ),
    ...d.outer.map((o) => line(o.symbol, 2 * o.lonePairs, BOND_ELECTRONS[o.bond])),
  ];
}

/** The same drawing with each atom's formal charge filled in, for the circled badges. */
export function withCharges(d: LewisDrawing): LewisDrawing {
  const [central, ...outer] = chargeLines(d);
  return {
    ...d,
    central: { ...d.central, formalCharge: central.charge },
    outer: d.outer.map((o, i) => ({ ...o, formalCharge: outer[i].charge })),
  };
}

/** A charge as it is printed: +1, 0, −1, with a real minus sign. */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/** How many electrons a drawing shows: bonds and lone pairs (and a radical's odd one). */
export function electronCount(d: LewisDrawing): number {
  const atoms = [d.central, ...d.outer];
  return (
    d.outer.reduce((s, o) => s + BOND_ELECTRONS[o.bond], 0) +
    atoms.reduce((s, a) => s + 2 * a.lonePairs + (a.unpaired ? 1 : 0), 0)
  );
}

/** Whether every atom of a drawing has its octet (hydrogen its two). */
export function everyOctet(d: LewisDrawing): boolean {
  return chargeLines(d).every((l) => l.lone + l.bonding === (l.atom === 'H' ? 2 : 8));
}

/**
 * Pauling's electronegativities, for the atoms a comparison here can turn on: three rows of the
 * book's table, which `@shared/data/electronegativity` holds for every game. An atom left out
 * here makes `compare` refuse, so a guideline is never applied to an atom these formulas were not
 * checked for.
 */
export const ELECTRONEGATIVITY: Record<string, number> = {
  C: BOOK_ELECTRONEGATIVITY.C,
  N: BOOK_ELECTRONEGATIVITY.N,
  O: BOOK_ELECTRONEGATIVITY.O,
};

/**
 * The book's guidelines, by its own numbers:
 * 1. a formula where every formal charge is zero is preferred;
 * 2. otherwise the one with the smallest formal charges;
 * 4. between formulas with charges of the same size, the one whose negative charge is on the
 *    more electronegative atom.
 * Guideline 3 (neighbouring charges zero or of opposite sign) separates no pair this game poses,
 * so a pair it would be needed for is refused.
 */
export type Guideline = 1 | 2 | 4;

export interface Weighed {
  /** Formal charges, central atom first, as `chargeLines` orders them. */
  charges: number[];
  /** The sum of the charges' sizes. */
  total: number;
  /** The largest single charge, by size. */
  largest: number;
}

export function weigh(d: LewisDrawing): Weighed {
  const charges = chargeLines(d).map((l) => l.charge);
  const sizes = charges.map(Math.abs);
  return { charges, total: sizes.reduce((s, n) => s + n, 0), largest: Math.max(...sizes) };
}

/** Where the negative charge sits: each negative charge weighted by its atom's electronegativity. */
function negativeOnElectronegative(d: LewisDrawing): number {
  return chargeLines(d).reduce((sum, l) => {
    if (l.charge >= 0) return sum;
    const en = ELECTRONEGATIVITY[l.atom];
    if (en === undefined) throw new Error(`No electronegativity for ${l.atom}`);
    return sum + -l.charge * en;
  }, 0);
}

/**
 * Which of two formulas the guidelines prefer, and the first guideline that separates them.
 * `better` is −1 when `a` is preferred and 1 when `b` is. Two formulas the guidelines cannot
 * separate throw: the game does not pose a choice it cannot justify.
 */
export function compare(a: LewisDrawing, b: LewisDrawing): { better: -1 | 1; by: Guideline } {
  const wa = weigh(a);
  const wb = weigh(b);
  if ((wa.total === 0) !== (wb.total === 0)) return { better: wa.total === 0 ? -1 : 1, by: 1 };
  if (wa.total !== wb.total) return { better: wa.total < wb.total ? -1 : 1, by: 2 };
  if (wa.largest !== wb.largest) return { better: wa.largest < wb.largest ? -1 : 1, by: 2 };
  const na = negativeOnElectronegative(a);
  const nb = negativeOnElectronegative(b);
  if (na !== nb) return { better: na > nb ? -1 : 1, by: 4 };
  throw new Error('The guidelines do not separate these two formulas');
}

/**
 * The preferred formula of a set, and for every other one the guideline it loses by.
 * `lostBy[preferred]` is `null`.
 */
export function preferred(candidates: LewisDrawing[]): {
  index: number;
  lostBy: (Guideline | null)[];
} {
  if (candidates.length < 2) throw new Error('A choice needs at least two formulas');
  let index = 0;
  for (let i = 1; i < candidates.length; i++) {
    if (compare(candidates[index], candidates[i]).better === 1) index = i;
  }
  return {
    index,
    lostBy: candidates.map((c, i) => (i === index ? null : compare(candidates[index], c).by)),
  };
}
