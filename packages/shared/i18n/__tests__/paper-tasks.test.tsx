// @vitest-environment jsdom
import { createElement, type ComponentType } from 'react';

import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type PaperSlot, versionsOf } from '../../components/PaperTasks';

/**
 * Leystu á blaði in every game that has it (Siggi, 2026-12-31: "3 tasks
 * per game look right"). Each game's section is played to its end, and every sum its model
 * answers print is worked out again from the numbers they print.
 */
const GAMES = [
  '1-ar/dimensional-analysis',
  '1-ar/lotukerfid',
  '1-ar/nafnakerfid',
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
  '3-ar/gas-law-challenge',
  '3-ar/jafnvaegisfasti',
  '3-ar/equilibrium-shifter',
  '3-ar/syrufastinn',
  '3-ar/buffer-recipe-creator',
  '3-ar/ph-titration',
  '3-ar/leysnijafnvaegi',
  '3-ar/thermodynamics-predictor',
  '3-ar/lotubundnir-eiginleikar',
  '3-ar/galvaniker',
  '3-ar/rafgreining',
  '3-ar/kjarnahvorf',
  '3-ar/helmingunartimi',
  '3-ar/kjarnorka',
  '3-ar/lifraen-efnahvorf',
  '3-ar/hendni',
  '3-ar/sykrur',
  '3-ar/fituefni',
  '3-ar/protein',
];
const src = (game: string) => join(__dirname, '../../../../apps/games', game, 'src');
const slotsOf = async (game: string) =>
  ((await import(join(src(game), 'data/bladaverkefni.ts'))) as { PAPER_TASKS: PaperSlot[] })
    .PAPER_TASKS;
/** Every version of every task. */
const tasksOf = async (game: string) => (await slotsOf(game)).flatMap(versionsOf);
/** The games where a calculation comes with other substances and numbers the next time. */
const WITH_VERSIONS = GAMES.filter(
  (game) =>
    ![
      '2-ar/organic-nomenclature',
      '2-ar/rafeindabygging',
      '2-ar/vsepr-geometry',
      '2-ar/intermolecular-forces',
    ].includes(game)
);

const NUMBER = String.raw`\d+(?:,\d+)?(?:e-?\d+)?`;
const SUM = new RegExp(`((?:${NUMBER}(?: [×/+−] |(?= = )))+) = (${NUMBER})(%?)`, 'g');
const read = (text: string) => Number(text.replace(',', '.'));
/** `6,022 × 10²³` as `6,022e23`, so a power of ten is part of its number. */
const withPowers = (text: string) =>
  text.replace(
    /(\d) × 10([⁻⁰¹²³⁴-⁹]+)/g,
    (_, digit: string, power: string) =>
      `${digit}e${[...power]
        .map((c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))
        .map((n) => (n === 0 ? '-' : n - 1))
        .join('')}`
  );

/** Every `a × b / c = d` of a line, its units and formulas taken out first. */
function sumsIn(line: string): { sum: string; worked: number; printed: string }[] {
  const bare = withPowers(
    line
      .replace(/[{}]/g, '')
      // A root or a logarithm is no product: what is inside it is left out.
      .replace(/(?:log|√|∛)\([^()]*\)/g, 'f')
      // A ratio in brackets, as Einingagreining writes each one, is a product and a quotient.
      .replace(/\(([^()]*\/[^()]*)\)(?![²³])/g, '$1')
      // The electives multiply with a dot, and write large numbers as 96 485.
      .replace(/ · /g, ' × ')
      .replace(/(\d) (?=\d{3}(?!\d))/g, '$1')
  )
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
    const [avogadro] = sumsIn(
      '{0,500 mól} {× 6,022 × 10²³ sameindir/mól} {= 3,01 × 10²³ sameindir}'
    );
    expect(avogadro.printed).toBe('3,01e23');
    expect(avogadro.worked).toBeCloseTo(3.011e23, -21);
  });

  it.each(GAMES)('%s: three tasks, each with an answer and a list to tick', async (game) => {
    const slots = await slotsOf(game);
    expect(slots).toHaveLength(3);
    const sizes = slots.map((slot) => versionsOf(slot).length);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(3);
    expect(Math.max(...sizes) > 1).toBe(WITH_VERSIONS.includes(game));
    const tasks = await tasksOf(game);
    expect(new Set(tasks.map(({ id }) => id)).size).toBe(tasks.length);
    // A version is another task to solve, not the same one again.
    expect(new Set(tasks.map(({ solution }) => solution.join())).size).toBe(tasks.length);
    // A value that could not be worked out prints as a word, which no sum below would see. NaN₃
    // and NaNO₃ are salts.
    expect(JSON.stringify(tasks)).not.toMatch(/\bNaN(?![₂₃O])|undefined|Infinity/);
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
          const [mantissa, exponent = '0'] = printed.split('e');
          const decimals = mantissa.split(',')[1]?.length ?? 0;
          const zeros = decimals === 0 ? (mantissa.match(/0+$/)?.[0].length ?? 0) : 0;
          const step = 10 ** (Number(exponent) + zeros - decimals);
          expect(
            Math.abs(worked - read(printed)),
            `${sum} = ${printed} in "${line}"`
          ).toBeLessThanOrEqual(0.5 * step * (1 + 1e-6));
        }
  });

  it.each(GAMES)('%s: opens from the menu and plays to the end', async (game) => {
    const { default: App } = (await import(join(src(game), 'App.tsx'))) as {
      default: ComponentType;
    };
    const tasks = (await slotsOf(game)).map((slot) => versionsOf(slot)[0]);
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

  it.each(WITH_VERSIONS)('%s: brings every version in turn, then the first', async (game) => {
    const { default: App } = (await import(join(src(game), 'App.tsx'))) as {
      default: ComponentType;
    };
    const slots = await slotsOf(game);
    const { container } = render(createElement(App));
    fireEvent.click(container.querySelector('[data-level-card="blad"]')!);
    for (let round = 0; round < 4; round++) {
      slots.forEach((slot, i) => {
        const pool = versionsOf(slot);
        const task = pool[round % pool.length];
        const shown = container.textContent!;
        for (const line of [...task.task, ...(task.parts ?? [])])
          expect(shown.replace(/\s+/g, ' ')).toContain(line.replace(/[{}]/g, ''));
        fireEvent.click(screen.getByRole('button', { name: 'Sjá lausnina' }));
        fireEvent.click(
          screen.getByRole('button', { name: i < slots.length - 1 ? 'Næsta' : 'Sjá niðurstöður' })
        );
      });
      fireEvent.click(screen.getByRole('button', { name: 'Æfa aftur' }));
    }
  });

  it('is written for these games only', () => {
    for (const game of GAMES)
      expect(existsSync(join(src(game), 'components/BladScreen.tsx')), game).toBe(true);
  });
});
