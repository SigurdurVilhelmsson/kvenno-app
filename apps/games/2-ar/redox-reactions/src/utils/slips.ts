/**
 * What a verdict says under `Rangt`, worked out from the answer given.
 *
 * A first wrong try says what is wrong with the answer and keeps the right one back
 * (`docs/game-ux-standard.md`): the sum the student's oxidation number makes, the charge on
 * each side of a half-reaction with the electrons typed, the electrons two multipliers move.
 * None of these sentences is stored beside a problem, so none can disagree with its data, and
 * `slips.test.ts` holds each one to say something true that is not the answer.
 */

import type { HalfReaction, RedoxProblem } from '../data/half-reactions';
import type { OxidationProblem } from '../data/oxidation-numbers';
import type { QuestionType, RedoxReaction } from '../data/redox-reactions';

/** A number with its sign, a true minus and a decimal comma: `+2`, `−1`, `0`, `−1,5`. */
export function signed(value: number): string {
  const rounded = Number(value.toFixed(6));
  const size = String(Math.abs(rounded)).replace('.', ',');
  return rounded > 0 ? `+${size}` : rounded < 0 ? `−${size}` : '0';
}

// --- part 1: oxidation numbers ---

/** The sum of the formula's oxidation numbers with `value` for the element asked about. */
export function sumWith(problem: OxidationProblem, value: number): number {
  const sum = problem.terms.reduce((total, term) => total + term.count * (term.ox ?? value), 0);
  return Number(sum.toFixed(6));
}

/** That sum written out, as rule 6 writes it: `2(+1) + (+4) + 4(−2)`. */
export function sumText(problem: OxidationProblem, value: number): string {
  return problem.terms
    .map((term) => `${term.count > 1 ? term.count : ''}(${signed(term.ox ?? value)})`)
    .join(' + ');
}

/** The oxidation number the terms give: what makes the sum come out at the charge. */
export function derivedAnswer(problem: OxidationProblem): number {
  const target = problem.terms.find((term) => term.ox === null)!;
  return (problem.charge - sumWith(problem, 0)) / target.count;
}

/** A first wrong try: the sum the answer makes, beside the sum it has to make. */
export function sumSlip(problem: OxidationProblem, value: number): string {
  const goal = problem.charge === 0 ? '0' : `${signed(problem.charge)}, eins og hleðsla jónarinnar`;
  return `Með ${problem.targetElement} = ${signed(value)} er summan ${sumText(problem, value)} = ${signed(sumWith(problem, value))}, en hún á að vera ${goal}.`;
}

/** The sum with the right oxidation number, for the last verdict. */
export function sumWorked(problem: OxidationProblem): string {
  return `${sumText(problem, problem.correctAnswer)} = ${signed(problem.charge)}`;
}

// --- part 2: what is oxidised, what is reduced ---

/**
 * What is oxidised and what is reduced, a sentence each, from the oxidation numbers in the
 * picture. The question about one of them must not print the other, which is the next
 * question's answer.
 */
export function explanationParts(reaction: RedoxReaction): {
  oxidation: string;
  reduction: string;
} {
  const of = (name: string) => reaction.species.find((species) => species.name === name)!;
  const up = of(reaction.oxidized);
  const down = of(reaction.reduced);
  return {
    oxidation: `Oxunartala ${up.name} hækkar úr ${signed(up.before)} í ${signed(up.after)}: ${up.name} tapar rafeindum og oxast.`,
    reduction: `Oxunartala ${down.name} lækkar úr ${signed(down.before)} í ${signed(down.after)}: ${down.name} tekur við rafeindum og afoxast.`,
  };
}

/** The answer to one of a reaction's four questions. */
export function answerTo(reaction: RedoxReaction, type: QuestionType): string {
  if (type === 'oxidized') return reaction.oxidized;
  if (type === 'reduced') return reaction.reduced;
  return type === 'oxidizing-agent' ? reaction.oxidizingAgent : reaction.reducingAgent;
}

/** The reason under the verdict of one of a reaction's four questions. */
export function reactionReason(reaction: RedoxReaction, type: QuestionType): string {
  const { oxidation, reduction } = explanationParts(reaction);
  if (type === 'oxidized') return oxidation;
  if (type === 'reduced') return reduction;
  return type === 'oxidizing-agent'
    ? `${reduction} Efnið sem afoxast tekur rafeindir frá hinu efninu og er því oxarinn: ${reaction.oxidizingAgent}.`
    : `${oxidation} Efnið sem oxast gefur hinu efninu rafeindir og er því afoxarinn: ${reaction.reducingAgent}.`;
}

// --- part 3: half-reactions ---

const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** The charge a species is written with: `Al³⁺` is 3, `Br⁻` is −1, `Cl₂` is 0. */
export function chargeOf(species: string): number {
  const written = /([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([⁺⁻])$/.exec(species);
  if (!written) return 0;
  const size =
    written[1] === ''
      ? 1
      : Number(Array.from(written[1], (digit) => SUPERSCRIPT_DIGITS.indexOf(digit)).join(''));
  return written[2] === '⁺' ? size : -size;
}

/** The charge on each side of a half-reaction's arrow with `electrons` written in. */
export function halfCharges(
  half: HalfReaction,
  electrons: number
): { left: number; right: number } {
  const species = half.coefficientSpecies * chargeOf(half.species);
  const product = half.coefficientProduct * chargeOf(half.product);
  return half.isOxidation
    ? { left: species, right: product - electrons }
    : { left: species - electrons, right: product };
}

/**
 * A charge as it is written on an ion, the size before the sign: `2+`, `1−`, `0`. An oxidation
 * number has its sign first (`signed`), which is how a student tells the two apart.
 */
export const chargeText = (charge: number): string =>
  charge === 0 ? '0' : `${Math.abs(charge)}${charge > 0 ? '+' : '−'}`;

/** A first wrong count of electrons: the charge it leaves on each side. */
export function electronSlip(half: HalfReaction, electrons: number): string {
  if (electrons < 0) return 'Fjöldi rafeinda getur ekki verið neikvæður.';
  const { left, right } = halfCharges(half, electrons);
  return `Með ${electrons}\u00a0e⁻ er hleðslan ${chargeText(left)} vinstra megin við örina en ${chargeText(right)} hægra megin. Hún á að vera sú sama báðum megin.`;
}

/** A first wrong pair of multipliers: the electrons each half then moves. */
export function multiplierSlip(problem: RedoxProblem, ox: number, red: number): string {
  if (ox < 1 || red < 1) return 'Skrifaðu heila tölu, 1 eða hærri.';
  const given = ox * problem.oxidationHalf.electrons;
  const taken = red * problem.reductionHalf.electrons;
  return given === taken
    ? `Rafeindirnar stemma, ${given}\u00a0e⁻ í hvoru hálfhvarfi, en notaðu minnstu heilu tölurnar sem ganga upp.`
    : `Með þessum tölum gefur oxunin ${given}\u00a0e⁻ en afoxunin tekur við ${taken}\u00a0e⁻. Fjöldinn á að vera sá sami.`;
}

/** The right pair, worked through: the electrons one half gives are those the other takes. */
export function electronsMatch(problem: RedoxProblem): string {
  const given = problem.multiplierOx * problem.oxidationHalf.electrons;
  const taken = problem.multiplierRed * problem.reductionHalf.electrons;
  return `Oxunin gefur ${problem.multiplierOx} × ${problem.oxidationHalf.electrons} = ${given}\u00a0e⁻ og afoxunin tekur við ${problem.multiplierRed} × ${problem.reductionHalf.electrons} = ${taken}\u00a0e⁻.`;
}

/** A first wrong answer to what is oxidised and what is reduced: which of the two to redo. */
export function identifySlip(oxidisedRight: boolean, reducedRight: boolean): string {
  if (!oxidisedRight && !reducedRight) {
    return 'Hvorugt svarið stenst. Efnið sem oxast tapar rafeindum og efnið sem afoxast tekur við þeim.';
  }
  return oxidisedRight
    ? 'Svarið við „Hvað afoxast?“ stenst ekki. Efnið sem afoxast tekur við rafeindum.'
    : 'Svarið við „Hvað oxast?“ stenst ekki. Efnið sem oxast tapar rafeindum.';
}
