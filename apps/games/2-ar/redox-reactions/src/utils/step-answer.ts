/**
 * The answer to one step of a Stig 3 problem, in words, and nothing about the other steps.
 *
 * It is said in two places: under a second wrong try, and by `Sýna svarið` before a try is made.
 * Until 2026-12-26 the button opened one hint for the whole problem, so a student who opened it on
 * step 2 had read the answers of steps 3 and 4, and those still counted (Siggi, decision card:
 * "Oxun og afoxun Stig 3 shows one step's answer at a time").
 */
import type { HalfReaction, HalfReactionStep, RedoxProblem } from '../data/half-reactions';

/** A half-reaction with its electrons written in: `Zn → Zn²⁺ + 2e⁻`. */
export function written(half: HalfReaction): string {
  return half.isOxidation
    ? `${half.speciesDisplay} → ${half.productDisplay} + ${half.electrons}e⁻`
    : `${half.speciesDisplay} + ${half.electrons}e⁻ → ${half.productDisplay}`;
}

/** The step's answer, a line at a time. */
export function stepAnswer(problem: RedoxProblem, step: HalfReactionStep): string[] {
  const { oxidationHalf, reductionHalf, multiplierOx, multiplierRed } = problem;
  switch (step) {
    case 'identify':
      return [
        `Rétt svar: ${oxidationHalf.speciesDisplay} oxast (gefur e⁻) og ${reductionHalf.speciesDisplay} afoxast (tekur e⁻).`,
      ];
    case 'write-ox':
      return [`Rétt svar: ${oxidationHalf.electrons} e⁻`, written(oxidationHalf)];
    case 'write-red':
      return [`Rétt svar: ${reductionHalf.electrons} e⁻`, written(reductionHalf)];
    case 'balance':
      return [
        `Rétt svar: ${multiplierOx} fyrir oxun og ${multiplierRed} fyrir afoxun.`,
        `Þá flytjast ${multiplierOx * oxidationHalf.electrons} e⁻ í hvoru hálfhvarfi.`,
      ];
  }
}
