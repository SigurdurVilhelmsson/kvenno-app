import { createElement } from 'react';

import { fireEvent, render, within } from '@testing-library/react';
import { vi } from 'vitest';

import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { PART1_QUESTIONS } from '../data/part1';
import { LEVEL3_CHALLENGES } from '../data/part3';

/**
 * Plays the three levels by their buttons, for the tests. Every level is a practice run
 * (docs/game-ux-standard.md): `Athuga`, then `Næsta`, or `Reyna aftur` after a first wrong try.
 *
 * Kept beside the tests: part 2's pool is written out here, so a test says what a student
 * would type without trusting the data it is checking.
 */

export type Ui = ReturnType<typeof within>;

/** How one item is played: right, wrong once and left, wrong then right, or wrong twice. */
export type How = 'correct' | 'wrong' | 'second' | 'twice';

export const check = (ui: Ui) => fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
export const next = (ui: Ui) =>
  fireEvent.click(ui.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
export const retry = (ui: Ui) => fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
/** The hint that keeps the answer from counting says so on its button (`HintButton costs`). */
export const COSTLY_HINT = 'Sýna svarið (svarið telst þá ekki með)';
/** Opens the next hint: `Vísbending`, or the one whose button says what it costs. */
export const hint = (ui: Ui) =>
  fireEvent.click(
    ui.queryByRole('button', { name: 'Vísbending' }) ??
      ui.getByRole('button', { name: COSTLY_HINT })
  );

/** The verdict panel's text: `✓Rétt!…` or `✗Rangt…`, or '' before a check. */
export const verdict = (container: HTMLElement) =>
  container.querySelector('.feedback-panel')?.textContent ?? '';
export const isRight = (container: HTMLElement) => verdict(container).includes('Rétt!');

/** The angles printed in the drawing of the molecule. */
export const printedAngles = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('[data-region-view] svg text'))
    .map((t) => t.textContent ?? '')
    .filter((t) => t.includes('°'));

export const options = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLButtonElement>('[role="radio"]'));

// --- parts 1 and 3: choice questions ---

const CHOICES = { 1: PART1_QUESTIONS, 3: LEVEL3_CHALLENGES } as const;

/** The question on screen. */
export const question = (container: HTMLElement) =>
  container.querySelector('[data-item-start]')?.textContent ?? '';

/** The text of the right option of the question on screen. */
export function rightAnswer(container: HTMLElement, level: 1 | 3): string {
  const challenge = CHOICES[level].find((c) => c.question === question(container));
  if (!challenge) throw new Error(`no question matches "${question(container)}"`);
  return challenge.options.find((o) => o.correct)!.text;
}

const pick = (container: HTMLElement, level: 1 | 3, right: boolean) => {
  const answer = rightAnswer(container, level);
  const option = options(container).find((o) => (o.textContent === answer) === right);
  if (!option) throw new Error('no such option on screen');
  fireEvent.click(option);
};

/** Play the question on screen and leave it. Returns whether it should have been counted. */
export function playChoice(ui: Ui, container: HTMLElement, level: 1 | 3, how: How): boolean {
  pick(container, level, how === 'correct');
  check(ui);
  if (how === 'second' || how === 'twice') {
    retry(ui);
    pick(container, level, how === 'second');
    check(ui);
  }
  next(ui);
  return how === 'correct' || how === 'second';
}

export function startLevel1() {
  const onComplete = vi.fn();
  const rendered = render(createElement(Level1, { onComplete, onBack: vi.fn() }));
  const ui = within(rendered.container);
  return { ui, container: rendered.container, unmount: rendered.unmount, onComplete };
}

/** Part 1 past its teaching page, on the first question. */
export function startQuiz() {
  const level = startLevel1();
  fireEvent.click(level.ui.getByRole('button', { name: 'Byrja' }));
  return level;
}

/**
 * Part 3 past its teaching page, on the first question. As the Year 3 list opens it, so that all
 * sixteen questions come in one run; `extras-marked.test.tsx` plays the Year 2 form.
 */
export function startLevel3() {
  const onComplete = vi.fn();
  const rendered = render(createElement(Level3, { onComplete, fromYear3: true, onBack: vi.fn() }));
  const ui = within(rendered.container);
  fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
  return { ui, container: rendered.container, unmount: rendered.unmount, onComplete };
}

// --- part 2: three steps a molecule, then a written explanation ---

export interface PoolEntry {
  formula: string;
  bondingPairs: number;
  lonePairs: number;
  /** The shape option's label. */
  shape: string;
  /** A shape the step offers that is wrong, or none where it offers only the right one. */
  wrongShape?: string;
  /** What a student types at the angle step. */
  angle: string;
}

/** The ten molecules, in the order the level serves them. */
export const POOL: PoolEntry[] = [
  {
    formula: 'H₂O',
    bondingPairs: 2,
    lonePairs: 2,
    shape: 'Bogin',
    wrongShape: 'Ferflötungur',
    angle: '104,5',
  },
  {
    formula: 'NH₃',
    bondingPairs: 3,
    lonePairs: 1,
    shape: 'Þríhyrningslaga pýramídi',
    wrongShape: 'Bogin',
    angle: '107',
  },
  {
    formula: 'CH₄',
    bondingPairs: 4,
    lonePairs: 0,
    shape: 'Ferflötungur',
    wrongShape: 'Bogin',
    angle: '109,5',
  },
  { formula: 'CO₂', bondingPairs: 2, lonePairs: 0, shape: 'Línuleg', angle: '180' },
  {
    formula: 'BF₃',
    bondingPairs: 3,
    lonePairs: 0,
    shape: 'Þríhyrningslaga flatt',
    wrongShape: 'Bogin',
    angle: '120',
  },
  {
    formula: 'PCl₅',
    bondingPairs: 5,
    lonePairs: 0,
    shape: 'Þríhyrndur tvípýramídi',
    wrongShape: 'Vegasalt',
    angle: '90 og 120',
  },
  {
    formula: 'SF₄',
    bondingPairs: 4,
    lonePairs: 1,
    shape: 'Vegasalt',
    wrongShape: 'T-laga',
    angle: '90 og 120',
  },
  {
    formula: 'SF₆',
    bondingPairs: 6,
    lonePairs: 0,
    shape: 'Áttflötungur',
    wrongShape: 'Ferningslaga flatt',
    angle: '90',
  },
  {
    formula: 'XeF₄',
    bondingPairs: 4,
    lonePairs: 2,
    shape: 'Ferningslaga flatt',
    wrongShape: 'Áttflötungur',
    angle: '90',
  },
  {
    formula: 'ClF₃',
    bondingPairs: 3,
    lonePairs: 2,
    shape: 'T-laga',
    wrongShape: 'Vegasalt',
    angle: '90',
  },
];

export function startLevel2() {
  const onComplete = vi.fn();
  const rendered = render(createElement(Level2, { onComplete, onBack: vi.fn() }));
  return {
    ui: within(rendered.container),
    container: rendered.container,
    unmount: rendered.unmount,
    onComplete,
  };
}

/** Fill the count step's two fields. */
export function typeCount(container: HTMLElement, bonding: number | string, lone: number | string) {
  const [bondingField, loneField] = within(container).getAllByRole('spinbutton');
  fireEvent.change(bondingField, { target: { value: String(bonding) } });
  fireEvent.change(loneField, { target: { value: String(lone) } });
}

/** Fill the count step and check it. */
export function answerCount(ui: Ui, container: HTMLElement, bonding: number, lone: number) {
  typeCount(container, bonding, lone);
  check(ui);
}

export const pickShape = (ui: Ui, name: string) => fireEvent.click(ui.getByRole('radio', { name }));

export const angleField = (container: HTMLElement) =>
  container.querySelector('input[type=text]') as HTMLInputElement;

/** Fill the angle step and check it. */
export function answerAngle(ui: Ui, container: HTMLElement, angle: string) {
  fireEvent.change(angleField(container), { target: { value: angle } });
  check(ui);
}

/** Write the explanation, see the example and leave the molecule. */
export function explain(
  ui: Ui,
  container: HTMLElement,
  text = 'Svæði rafeindaþéttleika hrinda hvert öðru eins langt frá og hægt er.'
) {
  fireEvent.change(container.querySelector('textarea') as HTMLElement, { target: { value: text } });
  fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
  next(ui);
}

/** Answer the three steps of the molecule on screen correctly, explain, and move on. */
export function playMolecule(ui: Ui, container: HTMLElement, m: PoolEntry) {
  answerCount(ui, container, m.bondingPairs, m.lonePairs);
  next(ui);
  pickShape(ui, m.shape);
  check(ui);
  next(ui);
  answerAngle(ui, container, m.angle);
  next(ui);
  explain(ui, container);
}

/** Play the molecules before `index`, leaving it on its count step. */
export function advanceTo(ui: Ui, container: HTMLElement, index: number) {
  for (let i = 0; i < index; i++) playMolecule(ui, container, POOL[i]);
  if (!ui.queryByRole('list', { name: `Sameind ${index + 1} af 10` })) {
    throw new Error(`expected to be on molecule ${index + 1}`);
  }
}

/** The molecule at `index`, on its shape step. */
export function toShapeStep(ui: Ui, container: HTMLElement, index: number) {
  advanceTo(ui, container, index);
  answerCount(ui, container, POOL[index].bondingPairs, POOL[index].lonePairs);
  next(ui);
}

/** The molecule at `index`, on its angle step. */
export function toAngleStep(ui: Ui, container: HTMLElement, index: number) {
  toShapeStep(ui, container, index);
  pickShape(ui, POOL[index].shape);
  check(ui);
  next(ui);
}
