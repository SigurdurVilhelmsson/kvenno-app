import { fireEvent, render, screen } from '@testing-library/react';

import Level2 from '../components/Level2';
import Level3 from '../components/Level3';
import { LEVEL2_PUZZLES, LEVEL3_PUZZLES, type Level2Puzzle, type Level3Puzzle } from '../data';
import { BUFFER_PROBLEMS } from '../data/problems';
import { solveBuffer, solveStockRecipe } from '../engine/buffer';

/**
 * Playing Stig 2 and Stig 3 through their own controls, for the tests that
 * need a screen some way in. Nothing here is a test; a file that uses it calls
 * `clockPastNextGuard()` first, since the buttons a check brings in ignore a
 * press within 400 ms.
 */

/** A number no puzzle has as an answer or as a known mistake. */
export const WRONG = '99';

export const RATIO = 'Hlutfall [Basi]/[Sýra]';

export const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

export const button = (name: string) => screen.queryByRole('button', { name });

/** The verdict panel on screen: `Rétt!` or `Rangt`, and the reason under it. */
export const panelText = () => document.querySelector('.feedback-panel')?.textContent ?? '';

/** How many verdict panels are on screen. */
export const panels = () => document.querySelectorAll('.feedback-panel').length;

/** Where the bar says the student is: `3/5`. */
export const position = () => document.querySelector('[aria-label*=" af "]')?.textContent ?? '';

/** The step heading on screen: `Skref 2 af 3: …`. */
export const stepHeading = () =>
  screen.getByRole('heading', { level: 3, name: /^Skref \d af \d/ }).textContent ?? '';

export const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;

export const type = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } });

/** A number as a student types it, to more figures than any tolerance asks for. */
export const typed = (value: number, digits = 4) => value.toFixed(digits).replace('.', ',');

/** Whichever of Næsta and "Sjá niðurstöður" the row shows. */
export function onward() {
  fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
}

/** Opens every hint the open step has, as a student who wanted all the help would. */
export function openHints(): number {
  let opened = 0;
  for (let hint = button('Vísbending'); hint; hint = button('Vísbending')) {
    fireEvent.click(hint);
    opened += 1;
    if (opened > 10) throw new Error('the hint button never runs out');
  }
  return opened;
}

/** The line that asks for an entry again. The verdict panel is an alert too. */
export const entryAlert = () =>
  screen
    .queryAllByRole('alert')
    .filter((el) => !el.closest('.feedback-panel'))
    .map((el) => el.textContent)
    .join(' ');

/** How a step is played: right at once, right on the second try, or wrong twice. */
export type Play = 'right' | 'second' | 'twice';

/** One typed step: `answers` by field label. */
function playFields(answers: Record<string, string>, how: Play) {
  const fill = (wrong: boolean) =>
    Object.entries(answers).forEach(([label, value]) => type(label, wrong ? WRONG : value));
  if (how !== 'right') {
    fill(true);
    press('Athuga');
    press('Reyna aftur');
  }
  fill(how === 'twice');
  press('Athuga');
}

// ---------------------------------------------------------------- Stig 2

const problemOf = (puzzle: { problemId: number }) =>
  BUFFER_PROBLEMS.find((p) => p.id === puzzle.problemId)!;

export type Direction = 'Hærra' | 'Jafnt' | 'Lægra';

/** What Stig 2 grades a puzzle against. */
export function truth2(puzzle: Level2Puzzle) {
  const problem = problemOf(puzzle);
  const diff = problem.targetPH - problem.pKa;
  const direction: Direction = Math.abs(diff) < 0.01 ? 'Jafnt' : diff > 0 ? 'Hærra' : 'Lægra';
  return { problem, direction, ...solveBuffer(problem) };
}

export const pick = (label: Direction) =>
  fireEvent.click(screen.getByRole('radio', { name: new RegExp(`^${label}`) }));

/** A direction that is not the puzzle's. */
export const wrongDirection = (right: Direction): Direction =>
  right === 'Hærra' ? 'Lægra' : 'Hærra';

export function playDirection(puzzle: Level2Puzzle, how: Play = 'right') {
  const { direction } = truth2(puzzle);
  if (how !== 'right') {
    pick(wrongDirection(direction));
    press('Athuga');
    press('Reyna aftur');
  }
  pick(how === 'twice' ? wrongDirection(direction) : direction);
  press('Athuga');
}

export function playRatio(ratio: number, how: Play = 'right') {
  playFields({ [RATIO]: typed(ratio) }, how);
}

export function playMasses(puzzle: Level2Puzzle, how: Play = 'right') {
  const t = truth2(puzzle);
  playFields({ 'Massi sýru': typed(t.acidMass), 'Massi basa': typed(t.baseMass) }, how);
}

/** One Stig 2 puzzle, up to its last verdict. */
export function playLevel2(
  puzzle: Level2Puzzle,
  how: { direction?: Play; ratio?: Play; masses?: Play } = {}
) {
  playDirection(puzzle, how.direction);
  playRatio(truth2(puzzle).ratio, how.ratio);
  playMasses(puzzle, how.masses);
}

/** Stig 2 past its teaching page, with every puzzle before `index` played right. */
export function openLevel2(
  index = 0,
  onResult: (correct: number, total: number) => void = () => {},
  onBack: () => void = () => {}
) {
  render(<Level2 onComplete={onResult} onBack={onBack} />);
  press('Byrja');
  for (let i = 0; i < index; i += 1) {
    playLevel2(LEVEL2_PUZZLES[i]);
    onward();
  }
  return LEVEL2_PUZZLES[index];
}

// ---------------------------------------------------------------- Stig 3

/** What Stig 3 grades a puzzle against. */
export function truth3(puzzle: Level3Puzzle) {
  const problem = problemOf(puzzle);
  return { problem, ...solveStockRecipe(problem, puzzle) };
}

export function playMoles(puzzle: Level3Puzzle, how: Play = 'right') {
  const t = truth3(puzzle);
  playFields({ 'Mól sýru': typed(t.acidMoles, 6), 'Mól basa': typed(t.baseMoles, 6) }, how);
}

export function playVolumes(puzzle: Level3Puzzle, how: Play = 'right') {
  const t = truth3(puzzle);
  playFields({ 'Rúmmál sýru': typed(t.acidVolume), 'Rúmmál basa': typed(t.baseVolume) }, how);
}

/** One Stig 3 puzzle, up to its last verdict. */
export function playLevel3(
  puzzle: Level3Puzzle,
  how: { ratio?: Play; moles?: Play; volumes?: Play } = {}
) {
  playRatio(truth3(puzzle).ratio, how.ratio);
  playMoles(puzzle, how.moles);
  playVolumes(puzzle, how.volumes);
}

/** Stig 3 past its teaching page, with every puzzle before `index` played right. */
export function openLevel3(
  index = 0,
  onResult: (correct: number, total: number) => void = () => {},
  onBack: () => void = () => {}
) {
  render(<Level3 onComplete={onResult} onBack={onBack} />);
  press('Byrja');
  for (let i = 0; i < index; i += 1) {
    playLevel3(LEVEL3_PUZZLES[i]);
    onward();
  }
  return LEVEL3_PUZZLES[index];
}
