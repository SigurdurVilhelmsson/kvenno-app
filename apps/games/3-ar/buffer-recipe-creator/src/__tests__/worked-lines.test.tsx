// @vitest-environment jsdom
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LEVEL2_PUZZLES, LEVEL3_PUZZLES } from '../data';
import { clockPastNextGuard } from './next-guard-clock';
import { onward, openLevel2, openLevel3, playLevel2, playLevel3 } from './play';

/**
 * `Útreikningur`, line by line on a calculator.
 *
 * Each line must give what it prints from the numbers it prints, and a number a line uses must
 * stand in the givens or in a line above. Until 2026-12-27 the lines were rounded one by one
 * from the exact values, so `0,00387 mól ÷ 0,5 M` was followed by 7,74 where the student's own
 * calculator said 7,74 on one puzzle and missed by a hundredth on the next, and the split of
 * the moles was not shown at all.
 */

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

const UNITS = /\s*(?:g\/mól|mól|mL|M|L|g)(?=\s|$|\))/g;
const plain = (s: string) =>
  s.replaceAll(',', '.').replaceAll('−', '-').replaceAll('×', '*').replaceAll('÷', '/');

/** The value of one side of a line, or null for a name or a formula in words. */
function value(side: string): number | null {
  const sum = plain(side.replace(UNITS, '')).trim();
  const power = sum.match(/^10 í veldinu (.+)$/);
  if (power) return Math.pow(10, value(power[1])!);
  if (!/^[-\d.*/+() ]+$/.test(sum)) return null;
  return Function(`"use strict"; return (${sum});`)() as number;
}

/** Every line of the worked answer on screen. */
const lines = () => {
  const heading = [...document.querySelectorAll('h3')].find(
    (h) => h.textContent === 'Útreikningur'
  )!;
  return [...heading.parentElement!.querySelectorAll('li')].map((li) => li.textContent!.trim());
};

function check(worked: string[], where: string) {
  for (const line of worked) {
    const sides = line.split('=').map((s) => s.trim());
    const values = sides.map(value);
    let compared = 0;
    for (let i = 1; i < sides.length; i += 1) {
      const [from, to] = [values[i - 1], values[i]];
      if (from === null || to === null) continue;
      const scale = /\dL$|\d L$/.test(sides[i - 1]) && /mL$/.test(sides[i]) ? 1000 : 1;
      const decimals = /^[-−\d,]+/.exec(sides[i])![0].split(',')[1]?.length ?? 0;
      if (/^10 í veldinu/.test(sides[i])) expect(to).toBeCloseTo(from, 9);
      else {
        const off = Math.abs(from * scale - to);
        expect(off, `${where}: ${line}`).toBeLessThanOrEqual(0.5 * 10 ** -decimals + 1e-12);
      }
      compared += 1;
    }
    expect(compared, `${where}: nothing to check in "${line}"`).toBeGreaterThan(0);
  }
}

describe('the worked answers', () => {
  it('hold on a calculator in every puzzle of part 2', () => {
    openLevel2();
    for (const puzzle of LEVEL2_PUZZLES) {
      playLevel2(puzzle);
      const worked = lines();
      expect(worked).toHaveLength(7);
      check(worked, `part 2, puzzle ${puzzle.id}`);
      onward();
    }
  });

  it('hold on a calculator in every puzzle of part 3', () => {
    openLevel3();
    for (const puzzle of LEVEL3_PUZZLES) {
      playLevel3(puzzle);
      const worked = lines();
      expect(worked).toHaveLength(7);
      check(worked, `part 3, puzzle ${puzzle.id}`);
      onward();
    }
  });
});
