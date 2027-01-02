import { expect, it } from 'vitest';

import { PAPER_TASKS } from '../data/bladaverkefni';

const ROUNDED = /(\d+),(\d+)( × 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+ M)[{} ]+≈ (\d+,\d+)\3/g;
/** Rounds the digits on the page as a student does by hand: a five goes up. */
const byHand = (whole: string, decimals: string) =>
  ((Number(whole) * 10 + Number(decimals[0]) + (Number(decimals[1]) >= 5 ? 1 : 0)) / 10)
    .toFixed(1)
    .replace('.', ',');

/** The step before a rounded answer leads to it: 1,05 would round to 1,1, so 1,049 is printed. */
it('rounds each answer to what its own step gives', () => {
  const text = JSON.stringify(PAPER_TASKS);
  const pairs = [...text.matchAll(ROUNDED)];
  expect(pairs.length).toBeGreaterThan(6);
  for (const [line, whole, decimals, , answer] of pairs) {
    expect(byHand(whole, decimals), line).toBe(answer);
  }
});
