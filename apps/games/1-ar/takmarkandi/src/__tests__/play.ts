import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

import { formatDecimal } from '@shared/utils';

import { YIELD_PROBLEMS, type YieldProblem } from '../data/yieldProblems';
import { fourText } from '../utils/worked';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * How a test plays this game: the fixed buttons of `docs/game-ux-standard.md`,
 * the options of a choice and the one answer field a typed step has. jsdom has
 * no layout and matches no media query, so every screen is the one-column one.
 *
 * Everything a test answers with is read off the screen, as a student reads
 * it: the counts and coefficients on the cards, the equation, the question.
 */

/** The titles the menu gives the levels, which each level shows in its bar and on its result. */
export const TITLES = {
  1: '1. Hvort klárast fyrst?',
  2: '2. Hve mikið myndast?',
  3: '3. Heimtur í grömmum',
} as const;

export const PROGRESS_KEY = 'takmarkandi-levels-progress';

/**
 * Call once at the top of a test file. The guarded buttons never drop a press
 * (each read of the clock is half a second after the last), and each test
 * starts from an empty document: the repo runs vitest with `retry: 2` and
 * without automatic cleanup.
 */
export function setup(): void {
  clockPastNextGuard();
  // jsdom has no scrolling and says so on every call.
  beforeEach(() => {
    window.scrollTo = (() => {}) as typeof window.scrollTo;
    window.scrollBy = (() => {}) as typeof window.scrollBy;
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });
}

export const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));

export const check = () => press('Athuga');
export const retry = () => press('Reyna aftur');
/** On to the next item, or to the result after the last. */
export const next = () => press(/^(Næsta|Sjá niðurstöður)$/);
export const begin = () => press('Byrja');
export const button = (name: string | RegExp) =>
  screen.queryByRole<HTMLButtonElement>('button', { name });

export const field = () =>
  document.querySelector<HTMLInputElement>('input[id^="takmarkandi-"][id$="-answer"]')!;
export const write = (text: string) => fireEvent.change(field(), { target: { value: text } });
export const enter = () => fireEvent.keyDown(field(), { key: 'Enter' });

/** The options of a choice, in the order they stand. */
export const options = () => screen.getAllByRole('radio');
/** Picks the option whose text starts with `formula` (the formula is its first line). */
export function pick(formula: string): void {
  const option = options().find((o) => formulaOf(o) === formula);
  if (!option) throw new Error(`No option for ${formula}`);
  fireEvent.click(option);
}
/** The formula an option stands for: its text up to the count, or all of it. */
export const formulaOf = (option: Element) =>
  (option.textContent ?? '').replace(/\d+ eindir.*$/s, '').trim();

/** The verdict group, or null before `Athuga`. */
export const verdict = () => screen.queryByRole('group', { name: 'Niðurstaða' });
export const verdictText = () => verdict()?.textContent ?? '';

/** The line that asks again for an entry that cannot be read, or null. */
export const entryAlert = () =>
  document.querySelector('[id$="-answer-alert"]')?.textContent ?? null;

/** `N af M rétt` on the result screen, or null while the section runs. */
export const result = () => document.querySelector('[data-result]')?.textContent ?? null;

/** Where the bar says the run is: "3/8". */
export const position = () =>
  [...document.querySelectorAll('[aria-label]')].find((e) =>
    /^\d+ af \d+$/.test(e.getAttribute('aria-label') ?? '')
  )?.textContent ?? null;

/** A running score: "Stig: 30", "30 stig", a "{n} rétt" tally while playing. */
export function hasRunningScore(): boolean {
  const text = document.body.textContent ?? '';
  return /\bStig:\s*\d/.test(text) || /\d+\s*stig(um)?\b/.test(text) || /\d+\s*rétt\b/.test(text);
}

// ── part 1 ──────────────────────────────────────────────────────────────────

export interface Side {
  formula: string;
  count: number;
  coeff: number;
}

/** The two reactants of the part 1 question on screen, left then right. */
export function sides1(): [Side, Side] {
  const [left, right] = options().map((option) => {
    const text = option.textContent ?? '';
    return {
      formula: formulaOf(option),
      count: Number(text.match(/(\d+) eindir/)![1]),
      coeff: Number(text.match(/Stuðull: (\d+)/)![1]),
    };
  });
  return [left, right];
}

/** 0 if the left reactant runs out first, 1 if the right one does. */
export function limitingSide1(): 0 | 1 {
  const [left, right] = sides1();
  return left.count / left.coeff < right.count / right.coeff ? 0 : 1;
}

/** Answers the part 1 question on screen, right or wrong, and moves on. */
export function answer1(right: boolean): void {
  const side = limitingSide1();
  fireEvent.click(options()[right ? side : 1 - side]);
  check();
  next();
}

// ── part 2 ──────────────────────────────────────────────────────────────────

export interface Count {
  type: 'times' | 'products';
  /** The two reactants, read off their cards. */
  reactants: [Omit<Side, 'formula'>, Omit<Side, 'formula'>];
  /** Each reactant's count over its coefficient. */
  quotients: [number, number];
  /** How many times the reaction runs. */
  times: number;
  /** The product's coefficient, on a product question. */
  productCoeff?: number;
  /** What the question asks for. */
  answer: number;
  /** Everything that tells one question from another. */
  asked: string;
}

/** The part 2 question on screen, read as a student reads it. */
export function count2(): Count {
  const cards = screen.getAllByText(/^Eindir: \d+ \(stuðull: \d+\)$/);
  const reactants = cards.map((card) => {
    const [, count, coeff] = card.textContent!.match(/^Eindir: (\d+) \(stuðull: (\d+)\)$/)!;
    return { count: Number(count), coeff: Number(coeff) };
  }) as Count['reactants'];
  const quotients = reactants.map((r) => r.count / r.coeff) as [number, number];
  const times = Math.floor(Math.min(...quotients));
  const heading = screen.getByRole('heading', { level: 2 });
  const title = heading.textContent ?? '';
  const asked = `${cards.map((c) => c.textContent).join(' | ')} | ${title}`;
  if (title.startsWith('Hve oft')) {
    return { type: 'times', reactants, quotients, times, answer: times, asked };
  }
  const productCoeff = Number(
    (heading.nextElementSibling?.textContent ?? '').match(/Stuðull \S+ er (\d+)\./)![1]
  );
  return {
    type: 'products',
    reactants,
    quotients,
    times,
    productCoeff,
    answer: times * productCoeff,
    asked,
  };
}

/** A count no question here comes to, and no known mistake makes. */
export const FAR_OFF = '9999';

// ── part 3 ──────────────────────────────────────────────────────────────────

/** Which shipped problem is on screen, read off its equation. */
export function problem3(): YieldProblem {
  const equation = document.getElementById('takmarkandi-l3-equation')?.textContent;
  const problem = YIELD_PROBLEMS.find((p) => p.reaction.equation === equation);
  if (!problem) throw new Error(`No part 3 problem on screen (${equation})`);
  return problem;
}

export const question3 = () =>
  document.getElementById('takmarkandi-l3-question')?.textContent ?? '';

/** The reactant that is not limiting. */
export function excessOf(problem: YieldProblem): string {
  const { reactant1, reactant2 } = problem.reaction;
  return problem.result.limitingFormula === reactant1.formula
    ? reactant2.formula
    : reactant1.formula;
}

/**
 * What the screen prints for the theoretical yield: to four figures, worked from the printed
 * molar masses. An answer is compared with `result`, which nothing rounded.
 */
export const printedYield = (problem: YieldProblem) =>
  `${fourText(problem.work.theoreticalGrams)} g`;

/** A number as a student writes it, with the decimal comma. */
export const comma = (n: number, places = 2) => formatDecimal(n, places);

/** A mass and a percentage far from every answer and from every known mistake. */
export const FAR_OFF_MASS = '0,001';

/**
 * Plays the three steps of the part 3 problem on screen. Each of `right` says
 * whether that step is answered right at once; a typed step answered wrong is
 * left after its first try.
 */
export function playProblem3(right: [boolean, boolean, boolean]): void {
  const problem = problem3();
  pick(right[0] ? problem.result.limitingFormula : excessOf(problem));
  check();
  next();
  write(right[1] ? comma(problem.result.theoreticalGrams) : FAR_OFF_MASS);
  check();
  next();
  write(right[2] ? comma(problem.result.percent, 1) : FAR_OFF_MASS);
  check();
  next();
}
