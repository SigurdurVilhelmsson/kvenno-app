/**
 * Significant figures — `markverðir stafir`.
 *
 * **Why this file exists.** Siggi's ruling, 2026-09-19: significant figures get
 * a Stig 0 inside Einingagreining rather than a game of their own. The gap it
 * closes is specific and was recorded in the roadmap: **this game already
 * checks significant figures without ever teaching them.** `Level3.tsx:167-169`
 * counts them on every `synthesis` problem and shows a red or green panel for
 * it, and `challenges.ts` asks for "3 markverðum stöfum" in the problem text —
 * so a student meets the rule first as a mark against them.
 *
 * (That check is feedback-only: an item of Stig 3 is right or wrong by its value,
 * and the figure count is a note under the verdict. **Levels 1 and 2 do not
 * mention significant figures at all** — the roadmap flagged this as unmeasured,
 * and a grep of the whole game settles it: every occurrence is in `Level3.tsx`
 * or in the challenge data it reads.)
 *
 * **Everything here works on the written form, not on a `number`.** That is not
 * fussiness, it is the whole subject: `1200`, `1200,0` and `1,200 × 10³` are the
 * same quantity written to two, five and four significant figures, and a
 * JavaScript `number` cannot tell them apart. Parsing to a float first would
 * throw away the thing the student is being asked about.
 *
 * The rules, as the school's textbook states them (ch01/m68690):
 *
 *  1. every non-zero digit is significant
 *  2. zeros between non-zero digits are significant
 *  3. leading zeros are never significant — they only place the decimal point
 *  4. trailing zeros written after the decimal point are significant. Trailing
 *     zeros of a whole number are **ambiguous**: they may have been measured or
 *     may only place the point. Standard form settles it (`1,2 × 10³` is two,
 *     `1,200 × 10³` four); written plainly, they are assumed not significant.
 *
 * **Rule 4 changed on 2026-10-23** (mobile-pass decision 32 (b)). The game used
 * to teach that a trailing comma makes such zeros count (`1200,` four, `60,`
 * two). The book does not: it calls them ambiguous and says to assume they do
 * not count (m68690:47,62). So a comma with no digits after it now changes
 * nothing — `1200,` is two figures, like `1200`. It is read rather than
 * refused, because it is a readable number and the value is right; what it
 * cannot do is claim a precision the book does not recognise, so the grader
 * never credits it with one.
 */

import type { ScientificEntry } from '@shared/utils';

/** The Icelandic decimal comma is what students type and what the games print. */
const toDot = (literal: string) => literal.trim().replace(',', '.');

/**
 * Split a written number into its mantissa and whether it carried an exponent.
 *
 * Accepts `1.20e3`, `1.20E3`, `1,20 × 10³` and `1,20 x 10^3` — the games print
 * the middle form and students type the others.
 */
const SUPERSCRIPT_DIGITS: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁻': '-',
};

function mantissaOf(literal: string): string {
  const s = toDot(literal)
    .replace(/\s/g, '')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, (c) => SUPERSCRIPT_DIGITS[c] ?? c);
  // `1.20e3`, `1.20×10^3`, `1.20*10^3` — everything from the multiplication
  // sign or the `e` onwards is the exponent, which carries no significant digits.
  const cut = s.search(/[eE]|[×x*]10/);
  return cut === -1 ? s : s.slice(0, cut);
}

/**
 * How many significant figures the number is *written* to.
 *
 * Throws on input that is not a number at all, rather than returning 0 — a
 * silent 0 would read as "no significant figures", which is a different claim.
 */
export function countSigFigs(literal: string): number {
  const m = mantissaOf(literal).replace(/^[+-]/, '');
  if (!/^\d*\.?\d*$/.test(m) || !/\d/.test(m)) {
    throw new RangeError(`Not a written number: ${JSON.stringify(literal)}`);
  }

  // Rule 4: a point with nothing after it (`1200,`) is not a claim about the
  // trailing zeros. Drop it, so they stay ambiguous and uncounted.
  const bare = m.endsWith('.') ? m.slice(0, -1) : m;
  const hasPoint = bare.includes('.');
  const digits = bare.replace('.', '');

  // Rule 3: leading zeros only place the point. `0.00450` -> `450`.
  const withoutLeading = digits.replace(/^0+/, '');

  // A written zero — `0`, `0.0`, `0.000` — has no significant digits by rules
  // 1-3, and the convention the course uses is that `0.0` is quoted to one.
  // Counting the trailing zeros after the point gives exactly that.
  if (withoutLeading === '') return hasPoint ? Math.max(digits.length - 1, 1) : 1;

  // Rule 4: trailing zeros count when digits are written after the point —
  // `2,50`, `1200,0` — and a whole number's are assumed not to.
  return hasPoint ? withoutLeading.length : withoutLeading.replace(/0+$/, '').length;
}

/** Decimal places as written — what the +/- rule compares. */
export function countDecimalPlaces(literal: string): number {
  const m = mantissaOf(literal).replace(/^[+-]/, '');
  if (!/^\d*\.?\d*$/.test(m) || !/\d/.test(m)) {
    throw new RangeError(`Not a written number: ${JSON.stringify(literal)}`);
  }
  const i = m.indexOf('.');
  return i === -1 ? 0 : m.length - i - 1;
}

/** `1.20e+3` -> `1,20 × 10³`, the form the course writes. */
function toScientific(exponential: string): string {
  const [mant, exp] = exponential.split('e');
  const sup = exp
    .replace('+', '')
    .split('')
    .map((c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]))
    .join('');
  return `${mant.replace('.', ',')} × 10${sup}`;
}

/**
 * Round to `figures` significant figures and render it so that **reading the
 * result back gives `figures` again**. `roundTripsToSigFigs` in the tests
 * asserts exactly that, over the range this game uses.
 *
 * `toPrecision` is the right primitive but not a sufficient renderer, for two
 * reasons and one of them is a teaching point:
 *
 *  - it writes a dot where Icelandic writes a comma, and `1.20e+3` where the
 *    course writes `1,20 × 10³`;
 *  - **some values cannot be written plainly to the asked-for precision at
 *    all.** 60,221 to two significant figures is `60` — and by rule 4 a written
 *    `60` claims *one* figure, because a whole number's trailing zero is
 *    ambiguous and assumed not to count. The same holds for 1200 to three. The
 *    book settles the ambiguity with standard form, so the answer is
 *    `6,0 × 10¹` or `1,20 × 10³`, and Stig 0 says so. (`60,` does not help:
 *    since decision 32 (b) a trailing comma changes nothing.)
 *
 * So the result is verified before it is returned, and falls back to scientific
 * notation whenever plain decimal would misstate the precision.
 */
export function roundToSigFigs(value: number, figures: number): string {
  if (!Number.isFinite(value)) throw new RangeError(`Not a finite value: ${value}`);
  if (!Number.isInteger(figures) || figures < 1) {
    throw new RangeError(`Significant figures must be a positive integer, got ${figures}`);
  }
  if (value === 0) return figures === 1 ? '0' : `0,${'0'.repeat(figures - 1)}`;

  const rounded = Number(value.toPrecision(figures));
  // Decimal places needed to show exactly `figures` digits. Negative when the
  // value is a round integer wider than its precision — 1234 to 2 needs -2.
  const places = figures - 1 - Math.floor(Math.log10(Math.abs(rounded)));
  const plain = rounded.toFixed(Math.max(places, 0)).replace('.', ',');

  // Prefer plain decimal, but only where reading it back gives the precision
  // claimed. `1200` to two does (rule 4 reads it as two); `60` to two and
  // `1200` to three do not, and go to standard form.
  if (countSigFigs(plain) === figures) return plain;
  return toScientific(rounded.toExponential(figures - 1));
}

/**
 * Significant figures the answer to a product or quotient may carry: **the
 * fewest any input was measured to.** A chain of conversions cannot be more
 * precise than its least precise measurement, which is the reason this belongs
 * in Einingagreining rather than beside it.
 *
 * Exact conversion factors — 1000 mL in a litre, 12 in a dozen — are definitions
 * rather than measurements and carry unlimited significant figures, so they are
 * passed as `null` and ignored.
 */
export function sigFigsAfterMultiply(inputs: (string | null)[]): number {
  const measured = inputs.filter((x): x is string => x !== null).map(countSigFigs);
  if (measured.length === 0) {
    throw new RangeError('A product of only exact factors has no measured precision to limit it');
  }
  return Math.min(...measured);
}

/**
 * Decimal places the answer to a sum or difference may carry: **the fewest any
 * input was written to.** Note this is decimal places, not significant figures —
 * the commonest mistake in the topic, and the reason the two rules are taught
 * side by side.
 */
export function decimalPlacesAfterAdd(inputs: string[]): number {
  if (inputs.length === 0) throw new RangeError('Nothing to add');
  return Math.min(...inputs.map(countDecimalPlaces));
}

/**
 * The digits field of a two-field answer takes a written number and nothing
 * else: a comma or a point, optionally already in `e` notation (`6,0e1`), but
 * no `×`, `^` or superscript — the power of ten has its own field.
 */
const WRITTEN_DIGITS = /^[+-]?(\d+[.,]?\d*|[.,]\d+)(e[+-]?\d+)?$/i;
const WRITTEN_POWER = /^([+-]?\d+)?$/;

/**
 * Read an answer typed as digits and an optional power of ten — the platform's
 * two-field shape for scientific notation (`ScientificEntry`, as in
 * `3-ar/leysnijafnvaegi`), because a phone's decimal keypad has no `×` and no
 * `e`. An empty power means the number is written plainly.
 *
 * **Strict, and that is the point.** `parseStudentNumber` is `parseFloat`
 * underneath and stops at the first character it cannot read, so `6,0 × 10¹`
 * in one field reads as 6 — a tenth of the number. Stig 0 read its own printed
 * answer that way and so marked `6,0` correct for sixty; Stig 3 read a
 * student's `1,08 × 10⁹` as 1,08 and marked it wrong. Anything the fields
 * cannot hold as written comes back `null`, so the caller can ask again instead
 * of grading a fragment.
 *
 * Returns the digits as written — the significant figures are counted on them,
 * never on the value — and the value of the whole number, power included.
 */
export function readWritten(entry: ScientificEntry): { digits: string; value: number } | null {
  const digits = entry.mantissa.replace(/\s/g, '');
  const power = entry.exponent.replace(/\s/g, '').replace(/\u2212/g, '-');
  if (!WRITTEN_DIGITS.test(digits) || !WRITTEN_POWER.test(power)) return null;
  // A power in both fields (`6,0e1` and then 1 again) is two answers, not one.
  if (power !== '' && /e/i.test(digits)) return null;
  // Built as a literal rather than multiplied, so `4,57` and -3 give 0.00457
  // exactly and not a float a hair away from it.
  const value = Number(
    power === '' ? digits.replace(',', '.') : `${digits.replace(',', '.')}e${power}`
  );
  return Number.isFinite(value) ? { digits, value } : null;
}

/**
 * Flip the sign of a typed power of ten: `5` → `-5`, `-5` → `5`, empty → `-`.
 *
 * An iPhone's decimal keypad has no minus key, so a negative power could not be
 * typed at all without this. Same behaviour as `3-ar/jafnvaegisfasti`'s
 * `ScientificInput`; games do not import from each other. An explicit `+5`
 * flips to `-5`, not `-+5`, which `readWritten` could not read.
 */
export function toggleSign(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('-') || trimmed.startsWith('\u2212')) return trimmed.slice(1);
  return `-${trimmed.replace(/^\+/, '')}`;
}
