import type { ReactNode } from 'react';

import { parseFormula } from '../../utils/formula';
import type { Task } from './Task';

/** A whole number the student writes: a coefficient or a subscript. */
export interface Blank {
  /** What is written, as a screen reader says it: "Stuðull við O₂". */
  name: string;
  answer: number;
}

export interface BlanksItem {
  id: string;
  prompt: string;
  /** The line the numbers are written in: text, and a blank wherever one belongs. */
  line: readonly (string | Blank)[];
  hint: string;
  /** What is wrong with these numbers. Never the answer. */
  slip: (numbers: number[]) => string;
  /** The finished line, and why it is so. */
  answer: string;
  why: string;
}

interface Written {
  written: readonly string[];
}

const UNREADABLE = 'Skrifaðu heila tölu í hvern reit, líka töluna 1.';
const read = (text: string): number => (/^[1-9]\d?$/.test(text.trim()) ? Number(text) : NaN);

/** One line with whole numbers to write in it, as on paper. */
export function blanksTask(item: BlanksItem, given?: ReactNode): Task<Written> {
  const blanks = item.line.filter((part): part is Blank => typeof part !== 'string');
  const numbers = ({ written }: Written) => written.map(read);
  return {
    id: item.id,
    question: item.prompt,
    given,
    hint: item.hint,
    empty: { written: blanks.map(() => '') },
    control: ({ entry, change, answered, enter }) => {
      let place = -1;
      return (
        <div
          className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-2 text-lg font-semibold text-warm-800 phone:text-base"
          data-blanks
        >
          {item.line.map((part, i) => {
            if (typeof part === 'string') return <span key={i}>{part}</span>;
            place += 1;
            const at = place;
            return (
              <input
                key={i}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={2}
                aria-label={part.name}
                value={entry.written[at]}
                disabled={answered}
                onChange={({ target }) =>
                  change({
                    written: entry.written.map((text, n) => (n === at ? target.value : text)),
                  })
                }
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  // A key held down repeats: it would check, then go on.
                  if (!event.repeat) enter();
                }}
                className="h-11 w-12 rounded-lg border-2 border-warm-300 bg-white text-center text-base text-warm-900 focus:border-kvenno-orange focus:outline-none disabled:bg-warm-100 disabled:text-warm-700"
              />
            );
          })}
        </div>
      );
    },
    ready: ({ written }) => written.every((text) => text.trim() !== ''),
    ask: (entry) => (numbers(entry).some(Number.isNaN) ? UNREADABLE : null),
    right: (entry) => numbers(entry).every((number, i) => number === blanks[i].answer),
    slip: (entry) => item.slip(numbers(entry)),
    answer: item.answer,
    why: item.why,
  };
}

export interface EquationItem {
  id: string;
  prompt: string;
  left: readonly string[];
  right: readonly string[];
  /** The coefficients, left side first. A wrong set throws as the page loads. */
  coefficients: readonly number[];
}

const coefficient = (n: number) => (n === 1 ? '' : String(n));

/** An equation as it is written: no 1 before a formula. */
export const equationText = (
  left: readonly string[],
  right: readonly string[],
  coefficients: readonly number[]
): string => {
  const side = (formulas: readonly string[], from: number) =>
    formulas.map((formula, i) => `${coefficient(coefficients[from + i])}${formula}`).join(' + ');
  return `${side(left, 0)} → ${side(right, left.length)}`;
};

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
/** The largest number that divides them all. */
export const commonFactor = (numbers: readonly number[]): number => numbers.reduce(gcd);

/** Atoms of each element on one side. */
function atoms(formulas: readonly string[], coefficients: readonly number[]): Map<string, number> {
  const counts = new Map<string, number>();
  formulas.forEach((formula, i) => {
    for (const { symbol, count } of parseFormula(formula))
      counts.set(symbol, (counts.get(symbol) ?? 0) + count * coefficients[i]);
  });
  return counts;
}

/** The first element that does not balance, with its atoms on each side. */
export function unbalanced(
  left: readonly string[],
  right: readonly string[],
  coefficients: readonly number[]
): { symbol: string; left: number; right: number } | null {
  const before = atoms(left, coefficients);
  const after = atoms(right, coefficients.slice(left.length));
  for (const [symbol, count] of before) {
    const other = after.get(symbol) ?? 0;
    if (other !== count) return { symbol, left: count, right: other };
  }
  return null;
}

/** An equation to balance. The verdict names the first element that is not the same on both sides. */
export function equationTask({ id, prompt, left, right, coefficients }: EquationItem) {
  if (unbalanced(left, right, coefficients) || commonFactor(coefficients) !== 1)
    throw new Error(`${id} is not balanced in lowest whole numbers`);
  const side = (formulas: readonly string[], from: number) =>
    formulas.flatMap((formula, i): (string | Blank)[] => [
      ...(i > 0 ? ['+'] : []),
      { name: `Stuðull við ${formula}`, answer: coefficients[from + i] },
      formula,
    ]);
  const symbols = [...atoms(left, coefficients)];
  return blanksTask({
    id,
    prompt,
    line: [...side(left, 0), '→', ...side(right, left.length)],
    hint: 'Teldu atóm hvers frumefnis báðum megin. Geymdu þangað til síðast það frumefni sem stendur eitt og sér.',
    slip: (numbers) => {
      const off = unbalanced(left, right, numbers);
      return off
        ? `Teldu ${off.symbol}: nú eru þau ${off.left} vinstra megin og ${off.right} hægra megin.`
        : 'Jafnan er stillt en stuðlarnir eru ekki lægstu heilu tölurnar. Deildu í þá alla með sömu tölu.';
    },
    answer: equationText(left, right, coefficients),
    why: `Jafnmörg atóm eru báðum megin: ${symbols.map(([symbol, n]) => `${n} ${symbol}`).join(', ')}.`,
  });
}
