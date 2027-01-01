import { describe, expect, it } from 'vitest';

import { slipText } from '../components/GameScreen';
import { questions } from '../data/questions';
import { deriveAnswer, findSlip, slipsFor, type SlipKind } from '../utils/derive';
import { answerText } from '../utils/gas-calculations';

/**
 * A wrong answer is named only where the number shows the mistake. So every slip must stand
 * well clear of the right answer, and its sentence must not hold that answer.
 */
describe('the slips of the numbered parts', () => {
  const byId = (id: number) => questions.find((q) => q.id === id)!;

  it.each(questions.map((q) => [q.id, q] as const))(
    'question %i: no slip reaches the right answer',
    (_id, q) => {
      expect(findSlip(q, q.answer)).toBeNull();
      expect(findSlip(q, deriveAnswer(q))).toBeNull();
      for (const slip of slipsFor(q)) {
        // Clear of the near miss too, which is anything within 5 % of the answer.
        expect(Math.abs(slip.value - q.answer) / q.answer, slip.kind).toBeGreaterThan(0.1);
        expect(slipText(slip)).not.toContain(answerText(q));
      }
    }
  );

  it.each(questions.map((q) => [q.id, q] as const))(
    'question %i: no two slips share a number',
    (_id, q) => {
      for (const slip of slipsFor(q)) {
        // From 20 °C to −20 °C the temperature left out and °C used give one number.
        if (q.id === 20 && slip.kind === 'celsius') continue;
        const found = findSlip(q, slip.value);
        expect(found?.kind, `${slip.kind} ${slip.value}`).toBe(slip.kind);
        expect(found?.variable).toBe(slip.variable);
      }
    }
  );

  it.each<[string, number, number, SlipKind]>([
    // V = 0,15 · 8,314 · 310 / 1,0
    ['R in joules', 1, 387, 'joule'],
    // n = RT/(PV) = 0,08206 · 288 / (2,5 · 2,0)
    ['the equation the wrong way round', 2, 4.73, 'inverted'],
    // P = 0,30 · 298 / 2,0
    ['R left out', 3, 44.7, 'noR'],
    // 305 K is 32 °C.
    ['an answer in °C', 4, 32, 'answerInCelsius'],
    // 4,0 mL is 0,004 L.
    ['litres for millilitres', 14, 0.004, 'litres'],
    // P₂ = 1,0 · 2,0 / 6,0
    ['Boyle the wrong way round', 15, 0.33, 'inverted'],
    // V₂ = 5,0 · 1,0 / 0,50, with the temperature unchanged.
    ['the temperature left out', 20, 10, 'leftOut'],
  ])('names %s', (_what, id, typed, kind) => {
    expect(findSlip(byId(id), typed)?.kind).toBe(kind);
  });

  it('names nothing where the number shows no mistake it knows', () => {
    for (const q of questions) expect(findSlip(q, 999999)).toBeNull();
  });
});
