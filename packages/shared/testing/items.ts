import { describe, expect, it } from 'vitest';

import { numbersRight, withVersions, type NumberItem, type PracticeItem } from '../components';
import { formatDecimal } from '../utils';

const textsOf = (value: unknown): string[] =>
  typeof value === 'string'
    ? [value]
    : value && typeof value === 'object'
      ? Object.values(value).flatMap(textsOf)
      : [];

/** The equations a student reads in an item: in what is given, and in the options of a choice. */
export const equationsOf = (item: PracticeItem): string[] =>
  [item.given ?? '', ...(item.kind === 'choice' ? item.options.map((o) => o.text) : [])]
    .flatMap((text) => text.split('\n'))
    .map(
      (line) => /[^\s{][^:.{}]* → [^.{}]+/.exec(line.replace(/^.*\{(?=[^}]* → )/, ''))?.[0] ?? ''
    )
    .filter(Boolean);

/** What holds for every item of a game built on `ItemPractice`, whatever its subject. */
export function checkItems(posed: readonly PracticeItem[]): void {
  const items = posed.flatMap(withVersions);
  const numbers = items.filter((item): item is NumberItem => item.kind === 'number');
  const choices = items.filter((item) => item.kind === 'choice');

  describe('every item', () => {
    it('has an id of its own, and keeps its braces in pairs', () => {
      expect(new Set(items.map(({ id }) => id)).size).toBe(items.length);
      for (const item of items) {
        for (const text of textsOf(item)) {
          expect(text.replace(/\{[^{}]+\}/g, ''), `${item.id}: ${text}`).not.toMatch(/[{}]/);
        }
      }
    });

    it('has one right option among three or four, and says something about each', () => {
      for (const { id, options } of choices) {
        expect([3, 4], id).toContain(options.length);
        expect(options.filter((o) => o.correct).length, id).toBe(1);
        for (const option of options) expect(option.why.length, id).toBeGreaterThan(20);
      }
    });

    it('never names the right option under a wrong one', () => {
      for (const { id, options } of choices) {
        const right = options.find((o) => o.correct)!;
        for (const option of options) {
          if (option !== right) expect(option.why, id).not.toContain(right.text);
        }
      }
    });

    it('does not have the longest option as the right one half the time', () => {
      const longest = choices.filter(({ options }) => {
        const [first] = [...options].sort((a, b) => b.text.length - a.text.length);
        return first.correct;
      });
      expect(longest.length).toBeLessThan(choices.length / 2);
    });
  });

  const versioned = posed.filter((item) => item.versions);
  if (versioned.length > 0) {
    it('asks the same thing in every version, with another answer', () => {
      for (const item of versioned) {
        const pool = withVersions(item);
        for (const version of pool) {
          expect(version.kind, version.id).toBe(item.kind);
          if (version !== item) expect(version.versions, version.id).toBeUndefined();
        }
        const numbered = pool as readonly NumberItem[];
        if (item.kind !== 'number') continue;
        expect(new Set(numbered.map((v) => v.worked)).size, item.id).toBe(pool.length);
        const asked = numbered.map((v) => JSON.stringify(v.fields.map((f) => f.answer)));
        expect(new Set(asked).size, item.id).toBe(pool.length);
        for (const { id, fields } of numbered) expect(fields.length, id).toBe(item.fields.length);
      }
    });
  }

  describe('a typed answer', () => {
    it('is never zero, double or half the answer, its opposite, or nothing at all', () => {
      for (const item of numbers) {
        const right = item.fields.map((f) => f.answer);
        expect(numbersRight(item, right), item.id).toBe(true);
        item.fields.forEach(({ answer }, i) => {
          for (const bad of [answer === 0 ? 1 : 0, 2 * answer, answer / 2, -answer, NaN]) {
            if (bad === answer) continue;
            const typed = right.map((value, j) => (i === j ? bad : value));
            expect(numbersRight(item, typed), `${item.id}: ${bad}`).toBe(false);
          }
        });
      }
    });

    it('is never printed by the verdict on a wrong one', () => {
      for (const item of numbers) {
        const right = item.fields.map((f) => f.answer);
        item.fields.forEach(({ answer }, i) => {
          const near = [0.5, 2, 3, 10, -1, 0.1, 1.5, 60, 1 / 60, 1000, 0.001].map(
            (times) => answer * times
          );
          for (const bad of [...near, answer + 1, answer - 1, 0, 5, 12]) {
            const typed = right.map((value, j) => (i === j ? bad : value));
            if (numbersRight(item, typed)) continue;
            const text = item.slip(typed);
            expect(text.length, item.id).toBeGreaterThan(15);
            for (const digits of [undefined, 1, 2, 3]) {
              const printed = formatDecimal(Math.abs(answer), digits);
              if (`${item.prompt} ${item.given}`.includes(printed) || printed.length < 2) continue;
              expect(text, `${item.id}, ${bad}`).not.toContain(printed);
            }
          }
        });
      }
    });
  });
}
