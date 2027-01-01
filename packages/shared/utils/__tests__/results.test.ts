import { afterEach, describe, expect, it, vi } from 'vitest';

import { clearResults, dayOf, saveResult, savedResults } from '../results';

const GAME = '/efnafraedi/1-ar/games/molmassi.html';
const KEY = 'kvenno-nidurstodur';
const on = (day: number) => new Date(2027, 0, day, 23, 30);

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('the results a browser holds', () => {
  it('keeps the best run over the same questions, with the day of the last', () => {
    saveResult(GAME, '2. Umreikningur', { correct: 7, total: 10, first: 5 }, on(3));
    saveResult(GAME, '2. Umreikningur', { correct: 4, total: 10, first: 4 }, on(5));
    expect(savedResults()[GAME]['2. Umreikningur']).toEqual({
      correct: 7,
      total: 10,
      first: 5,
      day: '2027-01-05',
    });
    saveResult(GAME, '2. Umreikningur', { correct: 7, total: 10, first: 7 }, on(6));
    expect(savedResults()[GAME]['2. Umreikningur'].first).toBe(7);
  });

  it('replaces a run over another number of questions', () => {
    saveResult(GAME, '3', { correct: 9, total: 9 }, on(1));
    saveResult(GAME, '3', { correct: 6, total: 12 }, on(2));
    expect(savedResults()[GAME]['3']).toMatchObject({ correct: 6, total: 12 });
  });

  it('keeps a section that cannot end wrong', () => {
    saveResult(GAME, 'Kanna', {}, on(1));
    expect(savedResults()[GAME].Kanna).toEqual({ day: '2027-01-01' });
  });

  it('writes the day by the clock on the wall', () => {
    expect(dayOf(on(31))).toBe('2027-01-31');
  });

  it('leaves out whatever is not a result, and survives a broken list', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        [GAME]: { a: { day: '2027-01-01', correct: 2, total: 3 }, b: { correct: 2 }, c: 'x' },
        x: 4,
        y: { d: { day: '2027-01-01', correct: -1 } },
      })
    );
    expect(savedResults()).toEqual({ [GAME]: { a: { day: '2027-01-01', correct: 2, total: 3 } } });
    for (const broken of ['{', 'null', '[]', '3']) {
      localStorage.setItem(KEY, broken);
      expect(savedResults()).toEqual({});
    }
  });

  it('does not fall over in a browser that keeps nothing', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    expect(() => saveResult(GAME, 'a', {})).not.toThrow();
  });

  it('empties the list and nothing else', () => {
    localStorage.setItem('molmassi-progress', '{"a":1}');
    saveResult(GAME, 'a', {});
    clearResults();
    expect(savedResults()).toEqual({});
    expect(localStorage.getItem('molmassi-progress')).toBe('{"a":1}');
  });
});
