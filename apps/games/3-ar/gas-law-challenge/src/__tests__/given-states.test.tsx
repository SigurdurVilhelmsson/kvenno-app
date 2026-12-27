import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { formatDecimal, parseStudentNumber } from '@shared/utils';

import { GivenStates } from '../components/GivenStates';
import { questions } from '../data';
import type { GasLawQuestion, GasState, Variable } from '../types';
import { answerText, answerUnit, checkAnswer } from '../utils/gas-calculations';
import { statedGiven } from '../utils/given';

/**
 * `Gefnar upplýsingar`: the list of what a question states, and the gas drawn beside it.
 *
 * It took the place of a moving particle view (2026-12-26) that had leaked the answer twice:
 * its volume label read `V = 3,8 L` on question 1 before the student had answered, and it
 * filled quantities the question never states with P = 0 and T = 300 K. So these hold what
 * that view was held to. Nothing here may tell a student the answer, and nothing is invented.
 */

const VARIABLES: Variable[] = ['P', 'V', 'T', 'n'];
const cases = questions.map((q) => [q.id, q] as const);
const statesOf = (q: GasLawQuestion): GasState[] => (q.second ? [q.given, q.second] : [q.given]);

afterEach(cleanup);

function show(question: GasLawQuestion, answered = false) {
  const { container } = render(<GivenStates question={question} answered={answered} drawn />);
  return {
    lines: [...container.querySelectorAll('[data-line]')].map((line) => line.textContent ?? ''),
    drawings: [...container.querySelectorAll<SVGElement>('[data-gas-drawing]')],
    text: container.textContent ?? '',
  };
}

const numbers = (text: string) =>
  (text.replace(/[₁₂]/g, '').match(/−?\d+(?:,\d+)?/g) ?? []).map((n) =>
    parseStudentNumber(n.replace('−', '-'))
  );

describe('before the student answers', () => {
  it.each(cases)('question %i prints no number the grader would accept', (_id, question) => {
    const { lines } = show(question);
    for (const line of lines) {
      // The state before the change may hold the answer's number for another quantity.
      if (!line.startsWith(question.find) && question.second) continue;
      for (const value of numbers(line)) {
        expect(
          checkAnswer(value, question.answer, question.tolerance),
          `question ${question.id} prints ${line}, answer ${formatDecimal(question.answer)}`
        ).toBe(false);
      }
    }
  });

  it.each(cases)('question %i asks for one quantity, marked with `?`', (_id, question) => {
    const { lines } = show(question);
    const asked = question.second ? `${question.find}₂ = ?` : `${question.find} = ?`;
    expect(lines.filter((line) => line.includes('?'))).toEqual([asked]);
  });

  it.each(cases.filter(([, q]) => q.find === 'V' || q.find === 'n'))(
    'question %i does not draw the volume or the amount it asks for',
    (_id, question) => {
      const drawing = show(question).drawings.at(-1)!;
      const shown = question.find === 'V' ? drawing.dataset.volume : drawing.dataset.circles;
      expect(shown).toBe('?');
    }
  );
});

describe('what the question states', () => {
  it.each(cases)('question %i prints each given as stated, and nothing else', (_id, question) => {
    const { lines } = show(question);
    const two = question.second !== undefined;
    const stated = statesOf(question).flatMap((state, index) =>
      VARIABLES.flatMap((v) => {
        const given = state[v];
        if (!given) return [];
        const { symbol, text } = statedGiven(v, given);
        return [`${symbol}${two ? '₁₂'[index] : ''} = ${text}`];
      })
    );
    expect(lines.filter((line) => !line.includes('?')).sort()).toEqual(stated.sort());
  });

  it.each(cases.filter(([, q]) => q.second))(
    'question %i names the state before the change and the one after',
    (_id, question) => {
      const { text, drawings } = show(question);
      expect(text).toContain('Fyrir');
      expect(text).toContain('Eftir');
      expect(drawings).toHaveLength(2);
    }
  );

  it('says that every container is drawn as the same cylinder', () => {
    expect(show(questions[0]).text).toContain('Gasið er teiknað í strokki með stimpli');
  });
});

describe('the drawing keeps to the numbers', () => {
  it.each(cases.filter(([, q]) => q.second))(
    'question %i draws its two states in proportion once answered',
    (_id, question) => {
      const [before, after] = show(question, true).drawings.map((d) => ({
        volume: Number(d.dataset.volume),
        circles: Number(d.dataset.circles),
      }));
      const value = (v: Variable) => {
        const first = question.given[v]?.value;
        const second = v === question.find ? question.answer : question.second![v]?.value;
        return first === undefined || second === undefined ? 1 : second / first;
      };
      expect(after.volume / before.volume).toBeCloseTo(value('V'), 1);
      expect(Math.abs(after.circles / before.circles - value('n'))).toBeLessThan(0.08);
    }
  );
});

describe('once the answer is on screen', () => {
  it.each(cases)('question %i prints it as the worked solution does', (_id, question) => {
    const { lines, drawings } = show(question, true);
    const symbol = question.second ? `${question.find}₂` : question.find;
    expect(lines).toContain(`${symbol} = ${answerText(question)} ${answerUnit(question)}`);
    expect(lines.join(' ')).not.toContain('?');
    for (const drawing of drawings) {
      expect(drawing.dataset.volume).not.toBe('?');
      expect(drawing.dataset.circles).not.toBe('?');
    }
  });
});
