/**
 * What a problem of Varmamælingar or Tengjaorka holds. Both run on `HeatPractice`, and nothing
 * in either is typed as an answer: each answer, each worked step and each slip (a wrong answer
 * the feedback can name) is built from the problem's stated quantities by `engine/varmi.ts`.
 */

import { printDecimal } from '@shared/utils';

export type HeatTopic = 'mcdt' | 'varmamaelir' | 'tengi';

export interface HeatSlip {
  value: number;
  text: string;
}

export interface HeatProblem {
  id: string;
  topic: HeatTopic;
  name: string;
  setting: string;
  given: string[];
  question: string;
  unit: string;
  answer: number;
  /** The answer as printed. */
  answerText: string;
  steps: string[];
  slips: HeatSlip[];
  source: string;
}

/** A value to three significant figures, with a sign where it carries meaning. */
export function fig3(value: number, signed = false): string {
  const rounded = Number(value.toPrecision(3));
  const decimals = Math.max(0, 2 - Math.floor(Math.log10(Math.abs(rounded))));
  const text = printDecimal(rounded, decimals);
  return signed && rounded > 0 ? `+${text}` : text;
}
