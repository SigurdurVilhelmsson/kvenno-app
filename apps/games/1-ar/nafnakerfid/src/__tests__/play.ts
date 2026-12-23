import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { challenges, typeNames, type CompoundType } from '../data/challenges';
import { COMPOUNDS } from '../data/compounds';
import { segmentName } from '../data/naming';
import { quizQuestions, warmupQuestions } from '../data/rules';

/**
 * How a test plays this game: the fixed buttons of `docs/game-ux-standard.md`
 * and the parts of each section's own frame. jsdom has no layout and matches
 * no media query, so every screen is the one-column one.
 */

/** The game's `t`, with no translations loaded: every fallback is the Icelandic. */
export const t = (_key: string, fallback?: string) => fallback ?? '';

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

export const options = () => screen.queryAllByRole<HTMLButtonElement>('radio');
export const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));

/** The verdict group, or null before `Athuga`. */
export const verdict = () => screen.queryByRole('group', { name: 'Niðurstaða' });
export const verdictText = () => verdict()?.textContent ?? '';

/** `N af M rétt` on the result screen, or null while the section runs. */
export const result = () => document.querySelector('[data-result]')?.textContent ?? null;

/** A running score: "Stig: 30", "30 stig", or a "Rétt: x / y" tally. */
export function hasRunningScore(): boolean {
  const text = document.body.textContent ?? '';
  return /\bStig:\s*\d/.test(text) || /\d+\s*stig\b/.test(text) || /Rétt:\s*\d/.test(text);
}

// ── Stig 1 ──────────────────────────────────────────────────────────────────

/** Through the four rule pages to the first question. */
export function startLevel1(): void {
  for (let i = 0; i < 3; i++) onward();
  press('Byrja');
}

/** The question on screen in Stig 1. */
export const question1 = () => document.getElementById('nk-l1-question')?.textContent ?? '';

/** What Stig 1 is asking: an element to sort, or one of the ten rule questions. */
export function item1() {
  const text = question1();
  if (text === 'Málmur eða málmleysingi?') {
    const symbol = document.querySelector('[data-item-start] .font-mono')?.textContent ?? '';
    return { kind: 'element' as const, element: warmupQuestions.find((e) => e.symbol === symbol)! };
  }
  return { kind: 'rule' as const, question: quizQuestions.find((q) => q.question === text)! };
}

/** Picks an option of the item on screen, right or wrong, without checking it. */
export function pick1(right: boolean): string {
  const item = item1();
  if (item.kind === 'element') {
    const metal = item.element.isMetal === right;
    pick(metal ? /^Málmur/ : /^Málmleysingi/);
    return metal ? 'Málmur' : 'Málmleysingi';
  }
  const { options: all, correctIndex } = item.question;
  const text = right ? all[correctIndex] : all[(correctIndex + 1) % all.length];
  pick(text);
  return text;
}

// ── Stig 2 ──────────────────────────────────────────────────────────────────

/** The formula on screen in Stig 2 and Stig 3. */
export const formula = () =>
  document.querySelector('[data-item-start] .font-mono')?.textContent?.trim() ?? '';

/** The compound Stig 2 is on. */
export const challenge2 = () => challenges.find((c) => c.formula === formula())!;

export const pickType = (type: CompoundType) =>
  pick(new RegExp(`^${typeNames[type].name.replace(/[()]/g, '\\$&')}`));

/** Some type that is not the compound's. */
export const otherType = (type: CompoundType): CompoundType =>
  (Object.keys(typeNames) as CompoundType[]).find((k) => k !== type)!;

/** Steps 1 and 2 of the compound on screen, the type right at once: on to the name field. */
export function toNameStep(): void {
  pickType(challenge2().type);
  check();
  onward();
}

export const nameField = () => screen.getByRole<HTMLInputElement>('textbox');

export function typeName(value: string): void {
  fireEvent.change(nameField(), { target: { value } });
}

// ── Stig 3 ──────────────────────────────────────────────────────────────────

export const tray = () => screen.getByRole('group', { name: 'Tiltækir partar:' });
export const built = () => screen.getByRole('group', { name: 'Þitt nafn:' });
export const nameFor = (f: string) => COMPOUNDS.find((c) => c.formula === f)!.name;

/** Clicks the tray part with this text. */
export function addPart(text: string): void {
  const part = within(tray())
    .getAllByRole('button')
    .find((b) => b.textContent === text);
  if (!part) throw new Error(`no "${text}" part in the tray`);
  fireEvent.click(part);
}

/** Builds the name of the compound on screen from its parts, in order. */
export function buildRight(): void {
  for (const segment of segmentName(nameFor(formula()))!) addPart(segment.text);
}

/** Puts one part in the name that the right name does not start with. */
export function buildWrong(): void {
  const name = nameFor(formula()).toLowerCase();
  const wrong = within(tray())
    .getAllByRole('button')
    .find((b) => !name.startsWith(b.textContent!.toLowerCase()));
  fireEvent.click(wrong!);
}

/** Empties the name being built. */
export const clearBuild = () => press('Hreinsa');
