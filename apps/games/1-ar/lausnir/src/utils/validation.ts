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
    return { valid: false, error: 'Ógilt snið' };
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
    return { valid: false, error: 'Talan er of há (< 1000)' };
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
  return formatDecimal(Number.parseFloat(value.toPrecision(3)));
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
 * What an answer 20 to 50 % off is asked about. A slipped mL to L step is the
 * likeliest cause where the problem states a volume in mL, and only there
 * (Siggi, 2026-12-24): a mass percentage has no mL to convert, and the
 * question used to be asked of it all the same.
 */
export const ML_SLIP = 'Athugaðu hvort þú breyttir mL í L';
export const FAR_OFF = 'Talsvert frá. Athugaðu einingarnar og hvort réttar tölur fóru í formúluna';

/** The problem states a volume in mL, so a missed mL to L step is possible. */
export function statesMl(question: string): boolean {
  return /(^|[^A-Za-z])mL([^A-Za-z]|$)/.test(question);
}

/**
 * Which slip the answer came from, when it lands within the tolerance of one of
 * the problem's wrong routes; otherwise how far off it is. `hasMl` says the
 * problem states a volume in mL (`statesMl`).
 */
export function diagnoseAnswer(
  userValue: number,
  correctAnswer: number,
  wrongRoutes: { value: number; message: string }[] = [],
  hasMl = false
): string {
  const route = wrongRoutes.find((r) => checkAnswer(userValue, r.value));
  return route ? route.message : getContextualFeedback(userValue, correctAnswer, hasMl);
}

export function getContextualFeedback(
  userValue: number,
  correctAnswer: number,
  hasMl = false
): string {
  const percentError = Math.abs((userValue - correctAnswer) / correctAnswer) * 100;

  if (percentError > 50) {
    return 'Mjög langt frá! Athugaðu hvort þú valdir rétta formúlu';
  } else if (percentError > 20) {
    return hasMl ? ML_SLIP : FAR_OFF;
  } else if (percentError > 5) {
    return 'Nálægt! Kannski reiknivilla eða aukastafavilla';
  } else {
    return 'Mjög nálægt en utan vikmarka. Athugaðu nákvæmni';
  }
}
