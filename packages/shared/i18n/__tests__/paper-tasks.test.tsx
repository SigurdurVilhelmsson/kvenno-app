// @vitest-environment jsdom
import { createElement, type ComponentType } from 'react';

import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type PaperTask } from '../../components/PaperTasks';

/**
 * Leystu á blaði in every game of the two spring courses that has it (Siggi, 2026-12-31: "3 tasks
 * per game look right"). Each game's section is played to its end, and every sum its model
 * answers print is worked out again from the numbers they print.
 */
const GAMES = [
  '1-ar/stilla-efnajofnur',
  '1-ar/molmassi',
  '1-ar/reynsluformulur',
  '1-ar/einingakedjan',
  '1-ar/takmarkandi',
  '1-ar/lausnir',
  '1-ar/utfellingarhvorf',
  '2-ar/hess-law',
  '2-ar/organic-nomenclature',
  '2-ar/kinetics',
  '2-ar/rafeindabygging',
  '2-ar/redox-reactions',
  '2-ar/lewis-structures',
  '2-ar/vsepr-geometry',
  '2-ar/intermolecular-forces',
];
const src = (game: string) => join(__dirname, '../../../../apps/games', game, 'src');
const tasksOf = async (game: string) =>
  ((await import(join(src(game), 'data/bladaverkefni.ts'))) as { PAPER_TASKS: PaperTask[] })
    .PAPER_TASKS;

const NUMBER = String.raw`\d+(?:,\d+)?`;
const SUM = new RegExp(`((?:${NUMBER}(?: [×/+−] |(?= = )))+) = (${NUMBER})(%?)`, 'g');
const read = (text: string) => Number(text.replace(',', '.'));

/** Every `a × b / c = d` of a line, its units and formulas taken out first. */
function sumsIn(line: string): { sum: string; worked: number; printed: string }[] {
  const bare = line
    .replace(/[{}]/g, '')
    .replace(/ × 10[⁻⁰¹²³⁴-⁹]+/g, '')
    .replace(
      new RegExp(
        `(${NUMBER}) (?!mól\\b\\s*$)[^\\d\\s×/+−=→:;.][^\\s]*(?: [A-ZÞa-zþ][^\\s×/+−=→]*)*`,
        'g'
      ),
      '$1'
    )
    .replace(/%(?= )/g, '');
  return [...bare.matchAll(SUM)]
    .filter(([, sum]) => / [×/+−] /.test(sum))
    .map(([, sum, printed]) => {
      const parts = sum.trim().split(/ ([×/+−]) /);
      let total = 0;
      let term = read(parts[0]);
      for (let i = 1; i < parts.length; i += 2) {
        const value = read(parts[i + 1]);
        if (parts[i] === '×') term *= value;
        else if (parts[i] === '/') term /= value;
        else {
          total += term;
          term = parts[i] === '+' ? value : -value;
        }
      }
      return { sum: sum.trim(), worked: total + term, printed };
    });
}

let clock: { mockRestore: () => void } | undefined;
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
  // `Næsta` drops a press within 400 ms of appearing, so each read is half a second later.
  let now = 0;
  clock = vi.spyOn(performance, 'now').mockImplementation(() => (now += 500));
});
afterEach(() => {
  cleanup();
  clock?.mockRestore();
});

describe('Leystu á blaði', () => {
  it('reads a sum off a line', () => {
    expect(sumsIn('a) {25,0 g / 50,0 g/mól} {= 0,500 mól}')).toEqual([
      { sum: '25,0 / 50,0', worked: 0.5, printed: '0,500' },
    ]);
  });

  it.each(GAMES)('%s: three tasks, each with an answer and a list to tick', async (game) => {
    const tasks = await tasksOf(game);
    expect(tasks).toHaveLength(3);
    expect(new Set(tasks.map(({ id }) => id)).size).toBe(3);
    for (const { checks, solution } of tasks) {
      expect(solution.length).toBeGreaterThan(0);
      expect(checks.length).toBeGreaterThanOrEqual(3);
      expect(checks.length).toBeLessThanOrEqual(5);
      expect(new Set(checks.map(({ id }) => id)).size).toBe(checks.length);
    }
  });

  it.each(GAMES)('%s: every sum of the model answers comes out as printed', async (game) => {
    for (const { solution } of await tasksOf(game))
      for (const line of solution)
        for (const { sum, worked, printed } of sumsIn(line)) {
          const decimals = printed.split(',')[1]?.length ?? 0;
          const power = Number(printed.match(/0+$/)?.[0].length ?? 0) * (decimals === 0 ? 1 : 0);
          expect(
            Math.abs(worked - read(printed)),
            `${sum} = ${printed} in "${line}"`
          ).toBeLessThanOrEqual(0.5 * 10 ** (power - decimals) + 1e-9);
        }
  });

  it.each(GAMES)('%s: opens from the menu and plays to the end', async (game) => {
    const { default: App } = (await import(join(src(game), 'App.tsx'))) as {
      default: ComponentType;
    };
    const tasks = await tasksOf(game);
    const { container } = render(createElement(App));
    fireEvent.click(container.querySelector('[data-level-card="blad"]')!);
    tasks.forEach(({ heading, checks }, i) => {
      expect(screen.getByRole('heading', { name: heading })).toBeTruthy();
      expect(container.querySelector('[data-paper-solution]')).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Sjá lausnina' }));
      expect(screen.getAllByRole('checkbox')).toHaveLength(checks.length);
      const onward = i < tasks.length - 1 ? 'Næsta' : 'Sjá niðurstöður';
      fireEvent.click(screen.getByRole('button', { name: onward }));
    });
    expect(screen.getByText('Lokið')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^(Aftur í valmynd|Valmynd|Til baka)/ }));
    expect(container.querySelector('[data-level-card="blad"]')).toBeTruthy();
  });

  it('is written for these games only', () => {
    for (const game of GAMES)
      expect(existsSync(join(src(game), 'components/BladScreen.tsx')), game).toBe(true);
  });
});
