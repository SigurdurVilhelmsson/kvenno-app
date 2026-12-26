import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { generateAllProblems, type Problem as Conversion } from '../components/Level2';
import { DESCRIPTORS, buildProblem, type Problem as MultiStep } from '../components/Level3';
import { COMPOUNDS, type Compound } from '../data/compounds';

/**
 * How a test plays this game: the fixed buttons of `docs/game-ux-standard.md`
 * and the one answer field every level has. jsdom has no layout and matches no
 * media query, so every screen is the one-column one.
 */

/** The titles the menu gives the levels, which each level shows in its bar and on its result. */
export const TITLES = {
  1: 'Stig 1: Mólmassi',
  2: 'Stig 2: Mól-umbreytingar',
  3: 'Stig 3: Samþætt æfing',
} as const;

/**
 * Call once at the top of a test file. The guarded buttons never drop a press
 * (each read of the clock is half a second after the last), and each test
 * starts from an empty document: the repo runs vitest with `retry: 2` and
 * without automatic cleanup.
 */
export function setup(): void {
  clockPastNextGuard();
  afterEach(cleanup);
}

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

export const check = () => press('Athuga');
export const retry = () => press('Reyna aftur');
/** On to the next item, or to the result after the last. */
export const next = () => press(/^(Næsta|Sjá niðurstöður)$/);
export const onward = () => press('Áfram');
export const begin = () => press('Byrja');
export const button = (name: string | RegExp) => screen.queryByRole('button', { name });

/** The answer field; for a count of particles, the first of its two, which holds the digits. */
export const field = (): HTMLInputElement => {
  const input = document.querySelector<HTMLInputElement>('input[id$="-answer"]');
  if (!input) throw new Error('No answer field on screen');
  return input;
};
/** The power of ten beside the digits, or null where the answer is one plain number. */
export const power = () => screen.queryByRole<HTMLInputElement>('textbox', { name: 'Veldisvísir' });
export const write = (text: string) => fireEvent.change(field(), { target: { value: text } });

/**
 * Fills the whole answer: the number, and the power beside it where the answer is a count. Enter
 * in the digits goes to the power while that is empty, so a test of Enter fills both.
 */
export function writeBoth(digits: string, exponent = '5'): void {
  write(digits);
  const second = power();
  if (second) fireEvent.change(second, { target: { value: exponent } });
}

/** A number as a student writes it, with the decimal comma, read exactly by every level. */
export const written = (n: number) => String(Number(n.toPrecision(8))).replace('.', ',');
/** The same for an Avogadro-scale number: `1,204400e+24`. */
export const scientific = (n: number) => n.toExponential(6).replace('.', ',');

/** The verdict group, or null before `Athuga`. */
export const verdict = () => screen.queryByRole('group', { name: 'Niðurstaða' });
export const verdictText = () => verdict()?.textContent ?? '';

/** The line that asks again for an entry that cannot be read, or null. */
export const entryAlert = () =>
  document.querySelector('[id$="-answer-alert"]')?.textContent ?? null;

/** `N af M rétt` on the result screen, or null while the section runs. */
export const result = () => document.querySelector('[data-result]')?.textContent ?? null;

/** A running score: "Stig: 30", "30 stig", a "{n} rétt" tally or "{n}/100" while playing. */
export function hasRunningScore(): boolean {
  const text = document.body.textContent ?? '';
  return (
    /\bStig:\s*\d/.test(text) ||
    /\d+\s*stig(um)?\b/.test(text) ||
    /\d+\s*rétt\b/.test(text) ||
    /\d+\/100/.test(text)
  );
}

// ── Stig 1 ──────────────────────────────────────────────────────────────────

/** Through the three teaching pages to the first compound. */
export function startLevel1(): void {
  onward();
  onward();
  begin();
}

/** The compound whose molar mass Stig 1 is asking for. */
export function compound1(): Compound {
  const formula = document.querySelector('#molmassi-compound > div')?.textContent?.trim();
  const compound = COMPOUNDS.find((c) => c.formula === formula);
  if (!compound) throw new Error(`No compound on screen (${formula})`);
  return compound;
}

/** A molar mass far from every reading of every formula: wrong, and no known mistake. */
export const FAR_OFF = '5000';

// ── Stig 2 ──────────────────────────────────────────────────────────────────

/**
 * A seeded `Math.random`, so a test can make the same ten problems the level
 * makes: call `reset()`, generate, `reset()` again, then render.
 */
export function seedRandom(): () => void {
  let state = 1;
  const reset = () => {
    state = 1;
  };
  vi.spyOn(Math, 'random').mockImplementation(() => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  });
  return reset;
}

/** The ten problems the level deals after `reset()`. */
export function problems2(reset: () => void): Conversion[] {
  reset();
  const problems = generateAllProblems();
  reset();
  return problems;
}

export const question2 = () => document.getElementById('molmassi-l2-question')?.textContent ?? '';

// ── Stig 3 ──────────────────────────────────────────────────────────────────

const MULTI_STEP = DESCRIPTORS.map(buildProblem);

export const question3 = () => document.getElementById('molmassi-l3-question')?.textContent ?? '';

/** The problem Stig 3 is asking. */
export function problem3(): MultiStep {
  const problem = MULTI_STEP.find((p) => p.question === question3());
  if (!problem) throw new Error(`No Stig 3 problem on screen (${question3()})`);
  return problem;
}
