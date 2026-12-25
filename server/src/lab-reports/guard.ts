/**
 * A backstop: no answer from the teacher's reference in a sentence to a student.
 *
 * The prompt tells the model to say what is wrong and never to supply what is missing, and the
 * reference (accepted values, the equations the worksheet asks for) is given to it only so that it
 * can judge. This file checks the one thing code can check: a comment that carries a number or an
 * equation which stands in the reference and not in the student's own report is withheld from the
 * student. The teacher still sees it.
 *
 * It does not catch an answer put into words. That stays the prompt's job.
 */

import type { Lab } from '../lib/lab-reports-data.js';
import { squash } from './quotes.js';

const NUMBER = /\d+(?:[.,]\d+)?/g;
const STATE = /\((?:s|l|g|aq)\)/g;

/** Every number in a text, as a value: 44,27 and 44.27 are one, and so are 4,20 and 4,2. */
export function numbersIn(text: string): Set<string> {
  const found = new Set<string>();
  for (const match of text.matchAll(NUMBER)) {
    found.add(String(Number(match[0].replace(',', '.'))));
  }
  return found;
}

/** A number says something only if it is exact enough: a decimal, or three digits or more. */
function telling(raw: string): boolean {
  return /[.,]/.test(raw) || raw.length >= 3;
}

/** A chemical formula as it is written in an equation, with its coefficient: `2Fe₂O₃`, `HCO₃⁻`. */
const FORMULA = /^\d*(?:[A-Z][a-z]?|[0-9₀-₉]|[()[\]]|[⁺⁻⁰¹²³⁴-⁹]|[+\-−·])+$/u;

/** A word that closes a clause: what follows it is not part of what came before. */
const CLAUSE_END = /[.,;:]$/;

/**
 * The sides of each chemical equation in a line, squashed and without states of matter:
 * `4Fe(s) + 3O₂(g) → 2Fe₂O₃(s)` gives `4fe3o2` and `2fe2o3`. A side is the unbroken run of
 * formulas next to the arrow, so the sentence the equation stands in is left out.
 */
export function equationSides(line: string): string[] {
  const parts = line.replace(STATE, '').split(/→|⇌|->|⟶/);
  if (parts.length < 2) return [];
  const sides = new Set<string>();
  const keep = (run: string[]) => {
    const side = squash(run.join(''));
    if (side.length >= 5) sides.add(side);
  };
  parts.forEach((part, index) => {
    const words = part.split(/\s+/).filter(Boolean);
    if (index > 0) {
      // After an arrow: formulas from the start, up to the end of the clause.
      const run: string[] = [];
      for (const word of words) {
        const bare = word.replace(CLAUSE_END, '');
        if (!FORMULA.test(bare)) break;
        run.push(bare);
        if (bare !== word) break;
      }
      keep(run);
    }
    if (index < parts.length - 1) {
      // Before an arrow: formulas back from the end, as far as the clause they stand in began.
      // In "Glas 2: Fe³⁺ + SCN⁻ ⇌" the 2 belongs to the words before it, not to the equation.
      const run: string[] = [];
      for (const word of [...words].reverse()) {
        if (CLAUSE_END.test(word) || !FORMULA.test(word)) break;
        run.unshift(word);
      }
      keep(run);
    }
  });
  return [...sides];
}

export interface Secrets {
  numbers: Set<string>;
  equations: string[];
}

/** What the lab's reference holds that its criteria, which a student may read, do not. */
export function secretsOf(lab: Lab): Secrets {
  const reference: string[] = [...lab.teacherReference];
  const open: string[] = [lab.title, lab.worksheet];
  for (const chapter of lab.chapters) {
    for (const item of chapter.items) {
      open.push(item.text, item.note ?? '', item.rule?.text ?? '', item.rule?.note ?? '');
      reference.push(...(item.reference ?? []));
    }
  }
  const openNumbers = numbersIn(open.join('\n'));
  const openText = squash(open.join('\n').replace(STATE, ''));

  const numbers = new Set<string>();
  for (const line of reference) {
    for (const match of line.matchAll(NUMBER)) {
      const value = String(Number(match[0].replace(',', '.')));
      if (telling(match[0]) && !openNumbers.has(value)) numbers.add(value);
    }
  }
  const equations = reference.flatMap(equationSides).filter((side) => !openText.includes(side));
  return { numbers, equations: [...new Set(equations)] };
}

/** What of the student's own report a comment may repeat. */
export interface OwnText {
  numbers: Set<string>;
  /** Squashed, without states of matter. */
  text: string;
}

export function ownText(reportText: string): OwnText {
  return { numbers: numbersIn(reportText), text: squash(reportText.replace(STATE, '')) };
}

/** Whether a comment carries a number or an equation from the reference that the report does not hold. */
export function leaks(comment: string, secrets: Secrets, own: OwnText): boolean {
  for (const value of numbersIn(comment)) {
    if (secrets.numbers.has(value) && !own.numbers.has(value)) return true;
  }
  if (secrets.equations.length > 0) {
    const said = squash(comment.replace(STATE, ''));
    for (const side of secrets.equations) {
      if (said.includes(side) && !own.text.includes(side)) return true;
    }
  }
  return false;
}
