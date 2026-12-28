import { fireEvent, render, screen } from '@testing-library/react';

import { ApplyScreen } from '../components/ApplyScreen';
import { PracticeScreen } from '../components/PracticeScreen';
import { APPLY_PROBLEMS, PRACTICE_PROBLEMS, type ApplyProblem } from '../data/problems';
import { solveWeakAcid } from '../engine/ka';

/**
 * Playing parts 2 and 3 through their own controls, for the tests that need a
 * screen some way in. Nothing here is a test; a file that uses it calls
 * `clockPastNextGuard()` first, since the buttons a check brings in ignore a
 * press within 400 ms.
 */

export const X_FIELD = 'x, styrkur vetnisjóna';
export const PH_FIELD = 'pH';
export const APPLY_FIELD = 'Svar';

/** A number no problem in the game has as an answer or as a known mistake. */
export const WRONG = '99';

export const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

/** The hint button, whose name says what the last hint of a step costs. */
export const pressHint = () =>
  fireEvent.click(screen.getByRole('button', { name: /^(Vísbending|Sýna útreikninginn)/ }));

/** The verdict panel on screen: `Rétt!` or `Rangt`, and the reason under it. */
export const panelText = () => document.querySelector('.feedback-panel')?.textContent ?? '';

/** How many verdict panels are on screen. */
export const panels = () => document.querySelectorAll('.feedback-panel').length;

/** Where the bar says the student is: `3/7`. */
export const position = () => document.querySelector('[aria-label*=" af "]')?.textContent ?? '';

export const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

/** A number as a student types it: the decimal comma, `e` for the power of ten. */
export const typed = (value: number, digits = 3) => value.toExponential(digits).replace('.', ',');

/** Whichever of Næsta and "Sjá niðurstöður" the row shows. */
export function onward() {
  fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
}

// ------------------------------------------------------------------ part 2

export type PracticeProblem = (typeof PRACTICE_PROBLEMS)[number];

/** x = [H⁺] by the approximation, which is what the x step is graded against. */
export const xOf = (p: PracticeProblem) => solveWeakAcid(p.acid.ka, p.concentration).hApprox;

export const phOf = (p: PracticeProblem) => p.answer.toFixed(2).replace('.', ',');

export function checkX(value: string) {
  type(X_FIELD, value);
  press('Athuga');
}

export function checkPH(value: string) {
  type(PH_FIELD, value);
  press('Athuga');
}

/** How a step is played: right at once, right on the second try, or wrong twice. */
export type Play = 'right' | 'second' | 'twice';

/** One part 2 problem, up to its last verdict. */
export function playPractice(p: PracticeProblem, x: Play = 'right', ph: Play = 'right') {
  if (x !== 'right') {
    checkX(WRONG);
    press('Reyna aftur');
  }
  checkX(x === 'twice' ? WRONG : typed(xOf(p)));
  if (ph !== 'right') {
    checkPH(WRONG);
    press('Reyna aftur');
  }
  checkPH(ph === 'twice' ? WRONG : phOf(p));
}

/** Part 2, with every problem before `index` played right. */
export function openPractice(
  index = 0,
  onResult: (correct: number, total: number) => void = () => {},
  onBack: () => void = () => {}
) {
  render(<PracticeScreen onComplete={onResult} onBack={onBack} />);
  for (let i = 0; i < index; i += 1) {
    playPractice(PRACTICE_PROBLEMS[i]);
    onward();
  }
  return PRACTICE_PROBLEMS[index];
}

// ---------------------------------------------------------------- part 3

/** A part 3 answer typed to more figures than any tolerance asks for. */
export const applyAnswer = (p: ApplyProblem) =>
  p.kind === 'ka' || p.kind === 'kb' ? typed(p.answer, 4) : p.answer.toFixed(4).replace('.', ',');

export function checkApply(value: string) {
  type(APPLY_FIELD, value);
  press('Athuga');
}

/** One part 3 problem, up to its last verdict. */
export function playApply(p: ApplyProblem, how: Play = 'right') {
  if (how !== 'right') {
    checkApply(WRONG);
    press('Reyna aftur');
  }
  checkApply(how === 'twice' ? WRONG : applyAnswer(p));
}

/** Part 3, with every problem before `index` played right. */
export function openApply(
  index = 0,
  onResult: (correct: number, total: number) => void = () => {},
  onBack: () => void = () => {}
) {
  render(<ApplyScreen onComplete={onResult} onBack={onBack} />);
  for (let i = 0; i < index; i += 1) {
    playApply(APPLY_PROBLEMS[i]);
    onward();
  }
  return APPLY_PROBLEMS[index];
}
