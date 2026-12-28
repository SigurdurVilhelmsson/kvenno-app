import { describe, expect, it } from 'vitest';

import { molecules } from '../components/Level1';
import { problems } from '../components/Level2';
import { challenges } from '../components/Level3';
import { FORCES, RANGE_MAX } from '../data/forces';

/**
 * What the clarity review of 2026-12-26 found here, held in place: no abbreviation, arrow or
 * word in capitals stands in for a sentence, the three forces are introduced with substances
 * the questions do not ask about, and every substance keeps one name and one set of numbers.
 */

const texts: [string, string][] = [
  ...FORCES.map((f): [string, string] => [f.id, [f.text, f.caption, f.examples].join(' ')]),
  ...molecules.map((m): [string, string] => [m.formula, [m.name, m.explanation].join(' ')]),
  ...problems.map((p): [string, string] => [
    `part 2, ${p.id}`,
    [p.question, p.explanation, p.hint].join(' '),
  ]),
  ...challenges.map((c): [string, string] => [
    `part 3, ${c.id}`,
    [
      c.title,
      c.scenario,
      c.question,
      c.hint,
      c.conceptNote,
      ...c.options.flatMap((o) => [o.text, o.explanation]),
    ].join(' '),
  ]),
];

/** Three capitals or more in a row that spell a word: `ALLTAF`, not `DNA` or `-COOH`. */
const SHOUTED = /(?<![\p{L}₀-₉-])(?!DNA\b)\p{Lu}{3,}(?![\p{L}₀-₉])/u;

describe('the words of the three levels', () => {
  it.each(texts)('%s: whole sentences, nothing shouted or abbreviated', (_, text) => {
    expect(text).not.toMatch(SHOUTED);
    expect(text).not.toMatch(/[—→←↑↓]/);
    expect(text).not.toMatch(/H-tengi|\bIMF\b|\bvs\b/);
    expect(text).not.toMatch(/!/);
  });
});

describe('the three forces', () => {
  it('are shown with substances part 1 does not ask about', () => {
    for (const { id, examples } of FORCES) {
      const named = examples.split(/[\s,.:()]+/);
      for (const { formula, name } of molecules) {
        // Water is the drawing the hydrogen bond is taught with.
        if (id === 'hydrogen' && formula === 'H₂O') continue;
        expect(named, `${id}: ${formula}`).not.toContain(formula);
        expect(named, `${id}: ${name}`).not.toContain(name.toLowerCase());
      }
    }
  });

  it('have ranges the chart has room for', () => {
    for (const { id, range } of FORCES) {
      expect(range[0], id).toBeLessThan(range[1]);
      expect(range[1], id).toBeLessThanOrEqual(RANGE_MAX);
    }
  });
});

describe('a substance', () => {
  it('has one name, molar mass and boiling point wherever it is ranked', () => {
    const seen = new Map<string, string>();
    for (const { compounds } of problems) {
      for (const { formula, name, molarMass, boilingPoint } of compounds) {
        const facts = [name, molarMass, boilingPoint].join(' ');
        expect(facts, formula).toBe(seen.get(formula) ?? facts);
        seen.set(formula, facts);
      }
    }
  });
});
