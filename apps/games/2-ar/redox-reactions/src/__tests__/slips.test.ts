import { describe, expect, it } from 'vitest';

import { problems as balancing } from '../data/half-reactions';
import { problems as numbers } from '../data/oxidation-numbers';
import { questionTypes, reactions } from '../data/redox-reactions';
import {
  answerTo,
  chargeOf,
  chargeText,
  derivedAnswer,
  electronSlip,
  explanationParts,
  halfCharges,
  identifySlip,
  multiplierSlip,
  reactionReason,
  signed,
  sumSlip,
  sumText,
  sumWith,
  sumWorked,
} from '../utils/slips';

/**
 * The sentences under `Rangt` are worked out from the answer given, not stored beside each
 * problem (`utils/slips.ts`). These hold the working to the data: each says something true,
 * and a first wrong try's sentence never states the answer.
 */

describe('signed', () => {
  it('writes the sign, a true minus and a decimal comma', () => {
    expect(signed(2)).toBe('+2');
    expect(signed(-1)).toBe('−1');
    expect(signed(0)).toBe('0');
    expect(signed(-1.5)).toBe('−1,5');
    expect(signed(0.1 + 0.2)).toBe('+0,3');
  });
});

describe('Part 1: the sum of the oxidation numbers', () => {
  it('gives every stored answer back from the terms and the charge', () => {
    for (const problem of numbers) {
      expect(
        problem.terms.filter((term) => term.ox === null),
        problem.compound
      ).toHaveLength(1);
      expect(problem.terms.find((term) => term.ox === null)!.symbol).toBe(problem.targetElement);
      expect(derivedAnswer(problem), problem.compound).toBe(problem.correctAnswer);
      expect(sumWith(problem, problem.correctAnswer), problem.compound).toBe(problem.charge);
    }
  });

  it('writes the terms in the order of the formula, with their counts', () => {
    const [nacl, , , , h2so4] = numbers;
    expect(sumText(nacl, -1)).toBe('(+1) + (−1)');
    expect(sumText(h2so4, 6)).toBe('2(+1) + (+6) + 4(−2)');
    expect(sumWorked(h2so4)).toBe('2(+1) + (+6) + 4(−2) = 0');
    const dichromate = numbers[numbers.length - 1];
    expect(sumWorked(dichromate)).toBe('2(+6) + 7(−2) = −2');
  });

  it('says a sum that is not the goal for every wrong answer, and never the right number', () => {
    for (const problem of numbers) {
      for (let value = -4; value <= 8; value++) {
        if (value === problem.correctAnswer) continue;
        const slip = sumSlip(problem, value);
        expect(sumWith(problem, value)).not.toBe(problem.charge);
        expect(slip).toContain(`Með ${problem.targetElement} = ${signed(value)} er summan`);
        expect(slip).toContain(`= ${signed(sumWith(problem, value))}, en hún á að vera`);
        expect(slip).not.toContain(`${problem.targetElement} = ${signed(problem.correctAnswer)}`);
        expect(slip).not.toContain(sumWorked(problem));
      }
    }
  });

  it('names the charge of an ion as what the sum has to make', () => {
    const dichromate = numbers[numbers.length - 1];
    expect(dichromate.charge).toBe(-2);
    expect(sumSlip(dichromate, 7)).toBe(
      'Með Cr = +7 er summan 2(+7) + 7(−2) = 0, en hún á að vera −2, eins og hleðsla jónarinnar.'
    );
    expect(sumSlip(numbers[0], 0)).toBe(
      'Með Cl = 0 er summan (+1) + (0) = +1, en hún á að vera 0.'
    );
  });

  it('works for a number that is not whole', () => {
    expect(sumSlip(numbers[0], -1.5)).toBe(
      'Með Cl = −1,5 er summan (+1) + (−1,5) = −0,5, en hún á að vera 0.'
    );
  });
});

describe('Part 2: the reason for each question', () => {
  it('splits every explanation into what is oxidised and what is reduced', () => {
    for (const reaction of reactions) {
      const { oxidation, reduction } = explanationParts(reaction);
      expect(oxidation, reaction.equation).toMatch(/ og oxast\.$/);
      expect(oxidation, reaction.equation).not.toMatch(/afoxast/);
      expect(reduction, reaction.equation).toMatch(/ og afoxast\.$/);
      // Each says which way the oxidation number goes, and from what to what.
      expect(oxidation, reaction.equation).toMatch(/^Oxunartala \S+ hækkar úr \S+ í \S+: /);
      expect(reduction, reaction.equation).toMatch(/^Oxunartala \S+ lækkar úr \S+ í \S+: /);
    }
  });

  it('does not answer the next question while explaining this one', () => {
    for (const reaction of reactions) {
      // "Hvað oxast?" comes first; its reason must not say what is reduced.
      expect(reactionReason(reaction, 'oxidized')).not.toMatch(/afoxast/);
      expect(reactionReason(reaction, 'reduced')).toMatch(/afoxast/);
    }
  });

  it('names the agent in the two agent questions, reasoned from the half it comes from', () => {
    for (const reaction of reactions) {
      const { oxidation, reduction } = explanationParts(reaction);
      const oxidising = reactionReason(reaction, 'oxidizing-agent');
      const reducing = reactionReason(reaction, 'reducing-agent');
      expect(oxidising.startsWith(reduction)).toBe(true);
      expect(oxidising.endsWith(`er því oxarinn: ${reaction.oxidizingAgent}.`)).toBe(true);
      expect(reducing.startsWith(oxidation)).toBe(true);
      expect(reducing.endsWith(`er því afoxarinn: ${reaction.reducingAgent}.`)).toBe(true);
    }
  });

  it('answers each of the four questions from the reaction', () => {
    const [first] = reactions;
    expect(questionTypes.map((question) => answerTo(first, question.type))).toEqual([
      first.oxidized,
      first.reduced,
      first.oxidizingAgent,
      first.reducingAgent,
    ]);
  });
});

describe('Part 3: charge and electrons', () => {
  it('reads the charge a species is written with', () => {
    expect(chargeOf('Al³⁺')).toBe(3);
    expect(chargeOf('Cu²⁺')).toBe(2);
    expect(chargeOf('Ag⁺')).toBe(1);
    expect(chargeOf('Br⁻')).toBe(-1);
    expect(chargeOf('O²⁻')).toBe(-2);
    expect(chargeOf('Cl₂')).toBe(0);
    expect(chargeOf('Zn')).toBe(0);
  });

  it('writes a charge with its size before its sign, unlike an oxidation number', () => {
    expect([2, 1, 0, -1, -2].map(chargeText)).toEqual(['2+', '1+', '0', '1−', '2−']);
    expect([2, 1, 0, -1, -2].map(signed)).toEqual(['+2', '+1', '0', '−1', '−2']);
  });

  it('balances the charge of every half-reaction with its own count of electrons', () => {
    for (const problem of balancing) {
      for (const half of [problem.oxidationHalf, problem.reductionHalf]) {
        const { left, right } = halfCharges(half, half.electrons);
        expect(left, `${problem.overallDisplay}: ${half.speciesDisplay}`).toBe(right);
      }
    }
  });

  it('leaves the charge unequal for every other count, and says both sides', () => {
    for (const problem of balancing) {
      for (const half of [problem.oxidationHalf, problem.reductionHalf]) {
        for (let electrons = 0; electrons <= 8; electrons++) {
          if (electrons === half.electrons) continue;
          const { left, right } = halfCharges(half, electrons);
          expect(left).not.toBe(right);
          expect(electronSlip(half, electrons)).toBe(
            `Með ${electrons}\u00a0e⁻ er hleðslan ${chargeText(left)} vinstra megin við örina en ${chargeText(right)} hægra megin. Hún á að vera sú sama báðum megin.`
          );
        }
      }
    }
    expect(electronSlip(balancing[0].oxidationHalf, -1)).toBe(
      'Fjöldi rafeinda getur ekki verið neikvæður.'
    );
  });

  it('counts the electrons two multipliers move, and never prints the right pair', () => {
    for (const problem of balancing) {
      const { multiplierOx: a, multiplierRed: b, oxidationHalf: ox, reductionHalf: red } = problem;
      // The stored multipliers are the smallest pair that moves the same electrons both ways.
      expect(a * ox.electrons).toBe(b * red.electrons);
      expect(multiplierSlip(problem, a + 1, b)).toBe(
        `Með þessum tölum gefur oxunin ${(a + 1) * ox.electrons}\u00a0e⁻ en afoxunin tekur við ${b * red.electrons}\u00a0e⁻. Fjöldinn á að vera sá sami.`
      );
      // Twice the right pair moves equal electrons, but is not the smallest.
      expect(multiplierSlip(problem, 2 * a, 2 * b)).toBe(
        `Rafeindirnar stemma, ${2 * a * ox.electrons}\u00a0e⁻ í hvoru hálfhvarfi, en notaðu minnstu heilu tölurnar sem ganga upp.`
      );
      expect(multiplierSlip(problem, 0, b)).toBe('Skrifaðu heila tölu, 1 eða hærri.');
    }
  });

  it('says which of the two species to look at again, and names neither', () => {
    const both = identifySlip(false, false);
    const reduced = identifySlip(true, false);
    const oxidised = identifySlip(false, true);
    expect(new Set([both, reduced, oxidised]).size).toBe(3);
    expect(reduced).toContain('„Hvað afoxast?“');
    expect(oxidised).toContain('„Hvað oxast?“');
    for (const problem of balancing) {
      for (const slip of [both, reduced, oxidised]) {
        expect(slip).not.toContain(problem.oxidationHalf.speciesDisplay);
        expect(slip).not.toContain(problem.reductionHalf.speciesDisplay);
      }
    }
  });
});
