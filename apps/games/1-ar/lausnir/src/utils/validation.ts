import { threeFigures } from '@shared/components/Sections';
import { formatDecimal, parseStudentNumber } from '@shared/utils';

export interface ValidationResult {
  valid: boolean;
  error: string | null;
  value?: number;
}

export function validateInput(value: string): ValidationResult {
  if (!value || value.trim() === '') {
    return { valid: false, error: null };
  }

  // Handle scientific notation
  let numValue: number;
  try {
    numValue = parseStudentNumber(value);
  } catch {
    return { valid: false, error: 'Sláðu inn tölu' };
  }

  // Check if it's a valid number
  if (isNaN(numValue)) {
    return { valid: false, error: 'Sláðu inn tölu' };
  }

  // Check if positive
  if (numValue <= 0) {
    return { valid: false, error: 'Sláðu inn jákvæða tölu' };
  }

  // Check reasonable bounds
  if (numValue >= 1000) {
    return { valid: false, error: 'Talan þarf að vera lægri en 1000' };
  }

  return { valid: true, error: null, value: numValue };
}

/**
 * Print an answer to three significant figures, with the decimal comma.
 *
 * Every place the game shows a student the answer — the last hint, the worked
 * solution, the "Rétt svar" line — goes through this, so that what it shows is
 * itself accepted by `checkAnswer`. Three significant figures is at most 0,5 %
 * from the value, well inside the 2 % tolerance; three *decimals* is not, and
 * printed 0,0154 M as 0,015 M, which grades wrong.
 */
export function formatAnswer(value: number): string {
  return threeFigures(value).text;
}

/**
 * How an amount on the way to an answer is printed: to three significant
 * figures, or to as many more as it takes for the next line, worked from the
 * number printed, to give the answer that line states. 1,5 g of CaCl₂ in 53 mL
 * is 0,01351 mol; three decimals printed 0,014, and 0,014 ÷ 0,053 is 0,264
 * where the page said 0,255.
 */
export function formatCarried(
  value: number,
  answer: number,
  next: (printed: number) => number
): string {
  for (let figures = 3; figures < 8; figures++) {
    const printed = Number.parseFloat(value.toPrecision(figures));
    if (formatAnswer(next(printed)) === formatAnswer(answer)) return formatDecimal(printed);
  }
  return formatDecimal(Number.parseFloat(value.toPrecision(8)));
}

export function checkAnswer(
  userValue: number,
  correctAnswer: number,
  tolerancePercent: number = 2
): boolean {
  const tolerance = Math.abs(correctAnswer * (tolerancePercent / 100)) || 0.01;
  return Math.abs(userValue - correctAnswer) <= tolerance;
}

/**
 * What an answer 20 to 50 % off is told, on every problem (Siggi, 2026-12-25).
 * It used to be asked `ML_SLIP`, but leaving out the mL to L step puts an
 * answer off by a factor of 1000, never by a half or a fifth. That question is
 * now the wrong route of the two problem types that have the step.
 */
export const FAR_OFF = 'Talsvert frá. Athugaðu einingarnar og hvort réttar tölur fóru í formúluna.';
export const ML_SLIP = 'Athugaðu hvort þú breyttir mL í L.';

/** The slip an answer came from, when it lands on one of the problem's wrong routes. */
export function matchedSlip(
  userValue: number,
  wrongRoutes: { value: number; message: string }[] = []
): string | undefined {
  return wrongRoutes.find((r) => checkAnswer(userValue, r.value))?.message;
}

/**
 * Which slip the answer came from, when it lands within the tolerance of one of
 * the problem's wrong routes; otherwise how far off it is.
 */
export function diagnoseAnswer(
  userValue: number,
  correctAnswer: number,
  wrongRoutes: { value: number; message: string }[] = []
): string {
  return matchedSlip(userValue, wrongRoutes) ?? getContextualFeedback(userValue, correctAnswer);
}

export function getContextualFeedback(userValue: number, correctAnswer: number): string {
  const percentError = Math.abs((userValue - correctAnswer) / correctAnswer) * 100;

  if (percentError > 50) {
    return 'Langt frá. Athugaðu hvort þú valdir rétta formúlu.';
  } else if (percentError > 20) {
    return FAR_OFF;
  } else if (percentError > 5) {
    return 'Nálægt. Farðu aftur yfir útreikninginn.';
  } else {
    return 'Mjög nálægt, en hér má muna 2 % í mesta lagi. Námundaðu ekki fyrr en í lokin.';
  }
}
