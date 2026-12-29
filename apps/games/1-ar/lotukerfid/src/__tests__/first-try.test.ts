import { describe, expect, it } from 'vitest';

import {
  firstTryText as level1FirstTry,
  generateQuestions as level1Questions,
} from '../components/Level1';
import { generateQuestions as level2Questions } from '../components/Level2';
import {
  firstTryText as level3FirstTry,
  generateQuestions as level3Questions,
  isRight,
} from '../components/Level3';
import { ELEMENTS } from '../data/elements';
import { level2FirstTry, tableClickMisconception } from '../utils/misconceptions';

/**
 * A wrong first try is followed by a second (`docs/game-ux-standard.md`), so
 * the reason printed under it must not hand that second try over: it says what
 * the answer given shows, or the rule to apply, and never the answer. These
 * build every question many times over and read the reason for every wrong
 * answer a student is likely to give.
 */

const RUNS = 60;

/** The numbers a text prints, as printed: `63`, `10,81`. */
const numbersIn = (text: string) => text.match(/\d+(?:,\d+)?/g) ?? [];

describe('2. Þekkja frumefni', () => {
  it('names the cell picked, and never the element or the place asked for', () => {
    const seen = new Set<string>();
    for (let run = 0; run < RUNS; run++) {
      for (const q of level1Questions()) {
        seen.add(q.type);
        const target = q.element;
        if (q.type === 'name-by-symbol') {
          for (const option of q.options!.filter((o) => o !== q.correctOption)) {
            const text = level1FirstTry(q, option);
            // What the name picked stands for, which is not the symbol asked about.
            expect(text).toContain(option);
            expect(text).not.toContain(q.correctOption!);
            expect(text).not.toContain(`táknið ${target.symbol}.`);
          }
          continue;
        }
        for (const cell of ELEMENTS.filter((e) => e.symbol !== target.symbol)) {
          const text = level1FirstTry(q, cell.symbol);
          const slip = tableClickMisconception(target, cell) ?? '';
          expect(text).toContain(`${cell.symbol} (`);
          if (q.type === 'find-by-name') {
            // The question is where the element stands: no place is printed, not
            // even the picked cell's, which would say how far off it was.
            expect(text + slip).not.toMatch(/lotu \d|flokki \d/);
          } else {
            // The question is which element stands there: only the picked cell is named.
            expect(text + slip).not.toContain(`(${target.symbol})`);
            expect(text + slip).not.toContain(`valdir ${target.symbol} (`);
            expect(text + slip).not.toContain(target.name);
            expect(text).toContain(`lotu ${cell.period}, flokki ${cell.group}`);
          }
        }
      }
    }
    expect([...seen].sort()).toEqual(['find-by-name', 'find-by-position', 'name-by-symbol']);
  });
});

describe('3. Flokkar og lotubundnir eiginleikar', () => {
  it('gives the rule for the kind of question, and nothing of the question itself', () => {
    for (let run = 0; run < RUNS; run++) {
      for (const q of level2Questions()) {
        const text = level2FirstTry(q.type);
        expect(text.length).toBeGreaterThan(40);
        expect(text).not.toContain(q.correctOption);
        // No element is named: the reason is the same for every question of its kind.
        for (const symbol of q.highlightSymbols) {
          expect(text).not.toMatch(new RegExp(`(^|[^A-Za-zÀ-ÿ])${symbol}([^A-Za-zÀ-ÿ]|$)`));
        }
      }
    }
  });

  it('does not list the metalloids under a question that asks whether an element is one', () => {
    expect(level2FirstTry('classify')).not.toMatch(/\bSi\b|\bGe\b|\bAs\b/);
  });
});

describe('1. Atómbygging', () => {
  it('never prints the answer under a first wrong try', () => {
    const seen = new Set<string>();
    for (let run = 0; run < RUNS; run++) {
      for (const q of level3Questions()) {
        seen.add(q.type);
        const el = q.element;
        const z = el.atomicNumber;
        const a = el.massNumber;
        const answer = String(q.correctAnswer).replace('.', ',');

        if (q.requiresTableClick) {
          for (const cell of ELEMENTS.filter((e) => e.atomicNumber !== z)) {
            const text = level3FirstTry(q, cell.atomicNumber);
            expect(text).toContain(`${cell.symbol} (`);
            expect(text).not.toContain(`(${el.symbol})`);
            expect(text).not.toContain(`valdir ${el.symbol} (`);
            expect(text).not.toContain(el.name);
            // The one sætistala printed is the picked cell's.
            expect(numbersIn(text)).toEqual([String(cell.atomicNumber)]);
          }
          continue;
        }

        const tries = new Set<number>([0, 1, 2, z, a, a - z, a + z, z + 1, z - 1, 999, 1.5]);
        tries.add(Math.round(el.atomicMass));
        tries.add(Math.round(el.atomicMass) - z);
        if (q.ion) {
          tries.add(z + q.ion.charge);
          tries.add(Math.abs(q.ion.charge));
        }
        if (q.sample) {
          const { isotopes } = q.sample;
          tries.add(isotopes.reduce((s, i) => s + i.mass, 0) / isotopes.length);
          tries.add(q.correctAnswer * 100);
          for (const isotope of isotopes) {
            tries.add(isotope.mass);
            tries.add(isotope.massNumber);
          }
        }
        for (const given of tries) {
          if (isRight(q, given)) continue;
          const text = level3FirstTry(q, given);
          expect(text.length, `${q.text} / ${given}`).toBeGreaterThan(20);
          expect(numbersIn(text), `${q.text} / ${given}: ${text}`).not.toContain(answer);
        }
      }
    }
    expect([...seen].sort()).toEqual([
      'average-mass',
      'electrons',
      'identify-by-particles',
      'ion-electrons',
      'neutrons',
      'protons',
    ]);
  });

  it('asks for a whole number where particles are counted, and not for an average mass', () => {
    for (let run = 0; run < 20; run++) {
      for (const q of level3Questions()) {
        if (q.requiresTableClick) continue;
        const text = level3FirstTry(q, 6.5);
        if (q.type === 'average-mass') expect(text).not.toContain('heilum tölum');
        else expect(text).toBe('Eindir eru taldar í heilum tölum.');
      }
    }
  });
});
