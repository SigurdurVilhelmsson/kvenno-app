/** Stærri eða minni tala?'s items: the numbers follow from the factor, and no verdict answers. */
import { describe, expect, it } from 'vitest';

import {
  SIZE_ITEMS,
  answerOf,
  givenText,
  optionText,
  questionOf,
  sizeOptions,
  sizeText,
  slipText,
  whyText,
  workingText,
} from '../data/staerd';

const rightOf = (item: (typeof SIZE_ITEMS)[number]) =>
  sizeOptions(item).filter(({ slip }) => slip === null);

describe('the answers', () => {
  it('are what the units give', () => {
    const answers = SIZE_ITEMS.map((item) => optionText(item, answerOf(item)));
    expect(answers).toEqual([
      '180 cm',
      '0,25 L',
      '480 s',
      '2000 g',
      '0,8 km',
      '1,5 klst',
      '19,7 tommur',
      '8 mL',
    ]);
  });

  it('are the only right option of each item, and stand on every place across the run', () => {
    for (const item of SIZE_ITEMS) {
      expect(rightOf(item), item.id).toHaveLength(1);
      expect(rightOf(item)[0].value).toBe(answerOf(item));
    }
    const places = SIZE_ITEMS.map((item) => sizeOptions(item).findIndex(({ slip }) => !slip));
    expect(new Set(places)).toEqual(new Set([0, 1, 2, 3]));
    // No place is right in more than half of the items.
    for (const place of new Set(places)) {
      expect(places.filter((one) => one === place).length).toBeLessThanOrEqual(4);
    }
  });

  it('go up and down, and once stay as they are', () => {
    const moves = SIZE_ITEMS.map((item) => Math.sign(answerOf(item) - item.value));
    expect(moves.filter((move) => move > 0).length).toBeGreaterThanOrEqual(3);
    expect(moves.filter((move) => move < 0).length).toBeGreaterThanOrEqual(3);
    expect(moves.filter((move) => move === 0)).toHaveLength(1);
  });
});

describe('the numbers to choose from', () => {
  it('stand from the smallest to the largest, and no two read alike', () => {
    for (const item of SIZE_ITEMS) {
      const options = sizeOptions(item);
      expect(options.length).toBeGreaterThanOrEqual(3);
      const values = options.map(({ value }) => value);
      expect(values).toEqual([...values].sort((a, b) => a - b));
      expect(new Set(options.map(({ value }) => sizeText(value))).size).toBe(options.length);
      expect(new Set(options.map(({ id }) => id)).size).toBe(options.length);
    }
  });

  it('call a number on the right side of the start a slip in size, the rest in direction', () => {
    for (const item of SIZE_ITEMS) {
      const up = Math.sign(answerOf(item) - item.value);
      for (const { value, slip } of sizeOptions(item)) {
        if (slip === null) continue;
        const sameWay = up !== 0 && Math.sign(value - item.value) === up;
        expect(slip, `${item.id} ${value}`).toBe(sameWay ? 'size' : 'direction');
      }
    }
  });

  it('are written with a comma, and a space in large numbers that does not break the line', () => {
    expect(sizeText(0.018)).toBe('0,018');
    expect(sizeText(2000)).toBe('2000');
    expect(sizeText(250_000)).toBe(`250${String.fromCharCode(160)}000`);
    for (const item of SIZE_ITEMS) {
      const shown = [givenText(item), ...sizeOptions(item).map(({ value }) => sizeText(value))];
      expect(shown.join(' ')).not.toMatch(/\d\.\d|e[+-]/);
    }
  });
});

describe('what a wrong first try is told', () => {
  it('never holds the answer', () => {
    for (const item of SIZE_ITEMS) {
      for (const { slip } of sizeOptions(item)) {
        if (!slip) continue;
        const said = slipText(item, slip);
        expect(said).toMatch(/\?$/);
        expect(said).not.toContain(sizeText(answerOf(item)));
        expect(said).not.toMatch(/stækkar|minnkar|breytist/);
      }
    }
  });

  it('asks about the larger unit in the smaller one', () => {
    const ask = (id: string) =>
      slipText(
        SIZE_ITEMS.find((item) => item.id === id)!,
        'size'
      );
    expect(ask('haed')).toContain('Hvað er {1 m} í cm?');
    expect(ask('mjolk')).toContain('Hvað er {1 L} í mL?');
    expect(ask('skjar')).toContain('Hvað er {1 tomma} í cm?');
  });
});

describe('the words after the answer', () => {
  it('put the factor the right way up and end on the answer', () => {
    for (const item of SIZE_ITEMS) {
      expect(workingText(item)).toContain(`= ${optionText(item, answerOf(item))}}`);
      // The unit given cancels: it stands below the line.
      expect(workingText(item)).toMatch(new RegExp(` / [\\d,]+ ${item.from}\\)`));
      expect(whyText(item)).toMatch(/\.$/);
    }
  });

  it('write the unit in the cases the sentences need', () => {
    const screen = SIZE_ITEMS.find(({ id }) => id === 'skjar')!;
    expect(questionOf(screen)).toBe('Hvað er það í tommum?');
    expect(whyText(screen)).toBe('Einingin tomma er stærri en cm, svo talan minnkar.');
    expect(workingText(screen)).toBe('{50 cm × (1 tomma / 2,54 cm)} {= 19,7 tommur}');
  });
});
