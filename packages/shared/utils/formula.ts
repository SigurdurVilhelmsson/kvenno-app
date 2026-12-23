import { ATOMIC_MASSES, type ElementSymbol } from '../data/elements';

/**
 * Reading a chemical formula, and weighing it.
 *
 * **Formulas on this platform are written for a student to read, not for code
 * to parse**: `Fe₂O₃` carries Unicode subscripts because that is what belongs
 * on screen. So a parser has to accept those, and it must not quietly accept
 * anything else — a typo in a formula that silently weighs as something else
 * is the `1-ar/molmassi` B4 defect in a new costume.
 */

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';

/** `Fe₂O₃` → `Fe2O3`, leaving an ASCII-digit formula untouched. */
export function normaliseSubscripts(formula: string): string {
  return formula.replace(/[₀-₉]/g, (c) => String(SUBSCRIPTS.indexOf(c)));
}

export interface ElementCount {
  symbol: ElementSymbol;
  count: number;
}

/** The dot a hydrate's formula is written with: `CuCl₂·2H₂O`. */
const HYDRATE_DOT = '·';

/** One of the parts a formula is written in: the salt of a hydrate, or its water. */
export interface FormulaPart {
  /** The part as written, without the number before it: `H₂O`. */
  formula: string;
  /** How many times it stands in the formula: 2 in `·2H₂O`. */
  times: number;
  /** The atoms of the part taken once. */
  atoms: ElementCount[];
}

/**
 * The parts a formula is written in. Most formulas are one part; a hydrate is
 * two, `CuCl₂·2H₂O` being `CuCl₂` once and `H₂O` twice. A bench prints a
 * hydrate's molar mass as the salt's plus so many waters, which is why the
 * parts are kept apart here and not only summed.
 *
 * **The dot is read since 2026-12-23**, when the school's jars turned out to
 * hold `CuCl₂·2H₂O`, `BaCl₂·2H₂O` and `Fe(NO₃)₃·9H₂O`. The number after the dot
 * is written on the line, never as a subscript, and counts the whole part. A
 * number before the first part, a dot with nothing on one side of it, a part
 * counted zero times and a dot inside brackets all throw.
 */
export function formulaParts(formula: string): FormulaPart[] {
  const written = formula.trim();
  if (written.length === 0) throw new RangeError('Empty formula');
  return written.split(HYDRATE_DOT).map((piece, i) => {
    const [, counted, part] = piece.trim().match(/^(\d*)(.*)$/)!;
    if (i === 0 && counted !== '') {
      throw new RangeError(`${formula}: cannot read "${piece}"`);
    }
    if (part.length === 0) {
      throw new RangeError(`${formula}: nothing stands on one side of the dot`);
    }
    const times = counted === '' ? 1 : Number(counted);
    if (times === 0) throw new RangeError(`${formula}: a part is counted zero times`);
    return { formula: part, times, atoms: parsePart(part, formula) };
  });
}

/**
 * Split a formula into its elements and their counts.
 *
 * Throws on anything it cannot read, rather than returning a partial answer:
 * an unknown symbol, a stray character, or an empty formula. A parser that
 * skips what it does not understand turns `Cu(NO₃)₂` into copper.
 *
 * **Brackets are read since 2026-12-23**, when a bench first weighed out
 * `Fe(NO₃)₃`: the number after a closing bracket multiplies everything inside
 * it, and brackets may stand inside brackets. Until then they were refused. A
 * bracket that is never closed, one that closes without opening, and a pair
 * with nothing between them still throw. The water of a hydrate
 * (`CuCl₂·2H₂O`) is counted in: see `formulaParts`.
 */
export function parseFormula(formula: string): ElementCount[] {
  const all: ElementCount[] = [];
  for (const part of formulaParts(formula)) {
    for (const atom of part.atoms) {
      const seen = all.find((c) => c.symbol === atom.symbol);
      if (seen) seen.count += atom.count * part.times;
      else all.push({ symbol: atom.symbol, count: atom.count * part.times });
    }
  }
  return all;
}

/** One part of a formula, with no dot in it. `formula` is the whole formula, for the error. */
function parsePart(part: string, formula: string): ElementCount[] {
  const flat = normaliseSubscripts(part);

  // Elements in the order they first appear, with one list per open bracket.
  const open: ElementCount[][] = [[]];
  const add = (into: ElementCount[], symbol: ElementSymbol, count: number) => {
    const seen = into.find((c) => c.symbol === symbol);
    if (seen) seen.count += count;
    else into.push({ symbol, count });
  };
  const element = /([A-Z][a-z]?)(\d*)/y;
  const digits = /\d*/y;
  let at = 0;
  while (at < flat.length) {
    if (flat[at] === '(') {
      open.push([]);
      at += 1;
      continue;
    }
    if (flat[at] === ')') {
      if (open.length === 1) {
        throw new RangeError(`${formula}: a bracket closes that was never opened`);
      }
      const group = open.pop()!;
      if (group.length === 0) throw new RangeError(`${formula}: nothing stands in the brackets`);
      digits.lastIndex = at + 1;
      const written = digits.exec(flat)![0];
      const times = written === '' ? 1 : Number(written);
      if (times === 0) throw new RangeError(`${formula}: a bracket has a subscript of zero`);
      for (const inside of group) add(open[open.length - 1], inside.symbol, inside.count * times);
      at = digits.lastIndex;
      continue;
    }
    element.lastIndex = at;
    const match = element.exec(flat);
    if (!match || match[0].length === 0) {
      throw new RangeError(`${formula}: cannot read "${flat.slice(at)}"`);
    }
    const symbol = match[1];
    if (!(symbol in ATOMIC_MASSES)) {
      throw new RangeError(`${formula}: no atomic mass for "${symbol}"`);
    }
    const count = match[2] === '' ? 1 : Number(match[2]);
    if (count === 0) throw new RangeError(`${formula}: "${symbol}" has a subscript of zero`);
    add(open[open.length - 1], symbol as ElementSymbol, count);
    at = element.lastIndex;
  }
  if (open.length !== 1) throw new RangeError(`${formula}: a bracket is never closed`);
  return open[0];
}

/** Molar mass in g/mol, derived from the formula. Never stored anywhere. */
export function molarMassOf(formula: string): number {
  return parseFormula(formula).reduce((sum, e) => sum + ATOMIC_MASSES[e.symbol] * e.count, 0);
}
