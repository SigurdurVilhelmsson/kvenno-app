import { fireEvent, render, screen, within } from '@testing-library/react';

import {
  activeProducts,
  activeReactants,
  type Direction,
  type Reaction,
} from '@shared/engine/equilibrium';

import { AefaScreen } from '../components/AefaScreen';
import { BeitaScreen } from '../components/BeitaScreen';
import { COUPLED_PROBLEMS } from '../data/coupled';
import {
  BEITA_PROBLEMS,
  DIRECTION_PROBLEMS,
  EXPRESSION_PROBLEMS,
  KP_PROBLEMS,
  type BeitaProblem,
} from '../data/problems';

/**
 * Playing parts 2 and 3 through their own controls, for the tests that need a
 * screen some way in. Nothing here is a test; a file that uses it calls
 * `clockPastNextGuard()` first, since the buttons a check brings in ignore a
 * press within 400 ms.
 */

export const FORWARD = 'Áfram (til hægri)';
export const BACKWARD = 'Afturábak (til vinstri)';
export const RULE_YES = 'Já, nálgunin dugar';
export const RULE_NO = 'Nei, það verður að leysa jöfnuna nákvæmlega';

export const DIRECTION_LABEL: Record<Direction, string> = {
  afram: 'Áfram (til hægri)',
  afturabak: 'Afturábak (til vinstri)',
  jafnvaegi: 'Blandan er þegar í jafnvægi',
};

export const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
export const choose = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));

/** The verdict panel on screen: `Rétt!` or `Rangt`, and the reason under it. */
export const panelText = () => document.querySelector('.feedback-panel')?.textContent ?? '';

/** Where the bar says the student is: `3/12`. */
export const position = () => document.querySelector('[aria-label*=" af "]')?.textContent ?? '';

/** A value typed into the two fields, digits and power of ten. */
export function typeScientific(value: number, digits = 3) {
  const [mantissa, power] = value.toExponential(digits).split('e');
  fireEvent.change(screen.getByLabelText('Tala'), {
    target: { value: mantissa.replace('.', ',') },
  });
  fireEvent.change(screen.getByLabelText('Veldisvísir'), {
    target: { value: String(Number(power)) },
  });
}

// ---------------------------------------------------------------- Kanna

/** The three mixtures the last page of Kanna does not open on. */
export const OTHER_MIXTURES = ['Bara myndefni', 'Mikið af myndefnum', 'Þynnri hvarfefni'];

/**
 * Kanna from its first prediction to its last page, the four mixtures. `wait` lets the 400 ms
 * guard on each `Áfram` pass, in a test that holds the clock itself.
 */
export function playKannaToMixtures(wait: () => void = () => {}) {
  const goOn = () => {
    wait();
    press('Áfram');
  };
  choose('Jafnmikið í báðum');
  press('Sjá hvað gerist');
  goOn();
  press('[N₂O₄] / [NO₂]²');
  goOn();
  choose('[HI]² / ([H₂]·[I₂])');
  press('Sjá hvað gerist');
  goOn();
}

// ---------------------------------------------------------------- part 3

export const wayOf = (problem: BeitaProblem) =>
  problem.result.direction === 'afturabak' ? BACKWARD : FORWARD;

/** The direction, chosen and checked. */
export function checkWay(label: string) {
  choose(label);
  press('Athuga');
}

/** x typed and checked: the right value unless another is given. */
export function checkExtent(problem: BeitaProblem, value = Math.abs(problem.result.extent)) {
  typeScientific(value);
  press('Athuga');
}

/** The five per cent question, answered and checked. */
export function checkRule(problem: BeitaProblem, right = true) {
  choose(problem.result.approximationSafe === right ? RULE_YES : RULE_NO);
  press('Athuga');
}

/** One part 3 problem with every step right, up to its last verdict. */
export function playBeitaProblem(problem: BeitaProblem) {
  checkWay(wayOf(problem));
  checkExtent(problem);
  if (screen.queryByRole('radio', { name: RULE_YES })) checkRule(problem);
}

/** Part 3, with every problem before `index` played right. */
export function openBeitaProblem(
  index: number,
  onComplete: (correct: number, total: number) => void = () => {}
) {
  render(<BeitaScreen onComplete={onComplete} onBack={() => {}} />);
  for (let i = 0; i < index; i += 1) {
    playBeitaProblem(BEITA_PROBLEMS[i]);
    press('Næsta');
  }
}

// ------------------------------------------------------------------ part 2

export function openAefa(
  task?: string,
  onComplete: (correct: number, total: number) => void = () => {}
) {
  render(<AefaScreen onComplete={onComplete} onBack={() => {}} />);
  if (task) fireEvent.click(screen.getByText(task));
}

const speciesName = (s: { formula: string; phase: string }) => `${s.formula}(${s.phase})`;

/** The species of the expression problem on screen that belong in K, switched on. */
export function pickExpression(reaction: Reaction) {
  const inK = [...activeReactants(reaction), ...activeProducts(reaction)].map(speciesName);
  for (const chip of screen.getAllByRole('button', { pressed: false })) {
    if (inK.includes(chip.textContent ?? '')) fireEvent.click(chip);
  }
}

/** The card for each given equation of the coupled problem on screen. */
export function givenCards() {
  return screen
    .getAllByText('Snúa við')
    .map((button) => button.closest('div.rounded-xl') as HTMLElement);
}

/** The operations the data found for a coupled problem, set on its cards. */
export function setRoute(problem: (typeof COUPLED_PROBLEMS)[number]) {
  const cards = givenCards();
  problem.route.forEach((step, i) => {
    if (step.reversed) fireEvent.click(within(cards[i]).getByText('Snúa við'));
    if (step.factor !== 1) fireEvent.click(within(cards[i]).getByText(String(step.factor)));
  });
}

/** Whichever of Næsta and "Sjá niðurstöður" the row shows. */
export function onward() {
  fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
}

/** Skrifa stæðuna from item `from`, every one right. */
export function playExpression(from = 0) {
  for (const problem of EXPRESSION_PROBLEMS.slice(from)) {
    pickExpression(problem.reaction);
    press('Athuga');
    onward();
  }
}

/** Spá fyrir um stefnu from item `from`, every one right. */
export function playDirection(from = 0) {
  for (const problem of DIRECTION_PROBLEMS.slice(from)) {
    choose(DIRECTION_LABEL[problem.direction]);
    press('Athuga');
    onward();
  }
}

/** Kc yfir í Kp from item `from`, every one right. */
export function playKp(from = 0) {
  for (const problem of KP_PROBLEMS.slice(from)) {
    typeScientific(problem.kp);
    press('Athuga');
    onward();
  }
}

/** Tengd jafnvægi from item `from`, every one right. */
export function playCoupled(from = 0) {
  for (const problem of COUPLED_PROBLEMS.slice(from)) {
    setRoute(problem);
    press('Athuga');
    typeScientific(problem.result.constant!.value);
    press('Athuga');
    onward();
  }
}

/** The whole of part 2 with every item right, through to the result. */
export function playAefaRight() {
  playExpression();
  playDirection();
  playKp();
  playCoupled();
}
