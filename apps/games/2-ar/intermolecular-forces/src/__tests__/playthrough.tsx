import { fireEvent, render, within } from '@testing-library/react';
import { vi } from 'vitest';

import { FasarScreen, asked as askedFasar } from '../components/FasarScreen';
import { LausnirScreen, asked as askedLausnir } from '../components/LausnirScreen';
import { Level1, molecules } from '../components/Level1';
import { Level2, problems } from '../components/Level2';
import { Level3, challenges } from '../components/Level3';
import { PREDICTIONS } from '../components/LeysniScreen';
import { type Asked } from '../components/PracticeSection';
import { VetnistengiScreen } from '../components/VetnistengiScreen';
import { FASAR_ITEMS } from '../data/fasar';
import { KANNA_STEPS } from '../data/hydrides';
import { LAUSNIR_ITEMS } from '../data/lausnir';
import { PREDICTION } from '../data/naermynd-steps';
import { PAIR_ITEMS, type PairItem } from '../data/vetnistengi';
import { nearestBond } from '../engine/vetnistengi';
import { type ForceId } from '../utils/slips';

/**
 * Plays a section from its first screen to its result, the way a student does, through the
 * real buttons, and records what was on screen after every check.
 *
 * Every query is scoped to the container this helper rendered. The repo runs vitest with
 * retries and no RTL auto-cleanup, so a document-wide query could see an earlier attempt's DOM.
 */

/**
 * What the student does with one item (docs/game-ux-standard.md):
 *
 * - `correct`: right on the first try;
 * - `wrong`: wrong, then `Næsta` without using the second try;
 * - `second`: wrong, `Reyna aftur`, then right. It counts;
 * - `twice`: wrong, `Reyna aftur`, wrong again. The answer is printed.
 *
 * An item with two options has one try: `second` and `twice` are played there as `wrong`.
 */
export type Pick = 'correct' | 'wrong' | 'second' | 'twice';

/** One pick for every item, or a pick per item by its index. */
export type Picks = Pick | ((index: number) => Pick);

const pickAt = (picks: Picks, index: number): Pick =>
  typeof picks === 'function' ? picks(index) : picks;

/** Whether the pick's first, and its second, try is right. */
const tries = (pick: Pick): boolean[] =>
  pick === 'correct'
    ? [true]
    : pick === 'wrong'
      ? [false]
      : pick === 'second'
        ? [false, true]
        : [false, false];

export interface Playthrough {
  /** What was on screen before each item's first try, with the hint open if it was asked for. */
  prompts: string[];
  /** What was on screen after each check, per item: one entry a try. */
  verdicts: string[][];
  /** The right answers the section reported to `onComplete`. */
  correct: number;
  /** The number of items it reported them out of. */
  total: number;
  /** How often the section reported: once, when its result opened. */
  reports: number;
  /** The result screen, as read. */
  result: string;
}

type Ui = ReturnType<typeof within>;

export interface Section {
  container: HTMLElement;
  ui: Ui;
  onComplete: ReturnType<typeof vi.fn>;
  unmount: () => void;
}

/** What a student can read: the text, without the CSS inside the drawings' <style> blocks. */
export function read(container: HTMLElement): string {
  if (!container.querySelector('style')) return container.textContent ?? '';
  const copy = container.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('style').forEach((el) => el.remove());
  return copy.textContent ?? '';
}

/** A button by its exact text. Much faster than `getByRole` over a whole level. */
export function button(container: HTMLElement, text: string): HTMLElement {
  const found = [...container.querySelectorAll('button')].find(
    (b) => b.textContent?.trim() === text
  );
  if (!found) throw new Error(`no button "${text}"`);
  return found;
}

const hasButton = (container: HTMLElement, text: string) =>
  [...container.querySelectorAll('button')].some((b) => b.textContent?.trim() === text);

/** `Næsta`, or `Sjá niðurstöður` on the last item. */
export function advance(container: HTMLElement) {
  fireEvent.click(button(container, hasButton(container, 'Næsta') ? 'Næsta' : 'Sjá niðurstöður'));
}

/** The tick boxes of a question, in the order the student sees them. */
export const tickBoxes = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[role="checkbox"]'));

/** The options of a one-answer question, in the order the student sees them. */
export const radios = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[role="radio"]')).filter(
    // Stig 1's 2D and 3D switch is a radio group too.
    (el) => !el.closest('[aria-label="Birtingarmáti"]')
  );

function finish(
  { container, onComplete, unmount }: Section,
  prompts: string[],
  verdicts: string[][]
): Playthrough {
  const result = read(container);
  const [correct, total] = onComplete.mock.calls[0] ?? [];
  const run = { prompts, verdicts, correct, total, reports: onComplete.mock.calls.length, result };
  unmount();
  return run;
}

export interface PlayOptions {
  /** Open the hint on every item before answering it. */
  hint?: boolean;
  /** Called before each item's first try, with what is on screen. */
  before?: (index: number, container: HTMLElement) => void;
  /** Called after each check, with the verdict on screen. */
  after?: (index: number, container: HTMLElement) => void;
}

/** Runs every item: `answer(index, right)` enters a right or a wrong answer. */
function playItems(
  section: Section,
  count: number,
  picks: Picks,
  answer: (index: number, right: boolean) => void,
  options: PlayOptions = {}
): Playthrough {
  const { container } = section;
  const prompts: string[] = [];
  const verdicts: string[][] = [];
  for (let index = 0; index < count; index++) {
    options.before?.(index, container);
    if (options.hint) fireEvent.click(button(container, 'Vísbending'));
    prompts.push(read(container));
    const seen: string[] = [];
    for (const [attempt, right] of tries(pickAt(picks, index)).entries()) {
      if (attempt > 0) {
        // One try only on this item: there is no second one to take.
        if (!hasButton(container, 'Reyna aftur')) break;
        fireEvent.click(button(container, 'Reyna aftur'));
      }
      answer(index, right);
      fireEvent.click(button(container, 'Athuga'));
      seen.push(read(container));
      options.after?.(index, container);
    }
    verdicts.push(seen);
    advance(container);
  }
  return finish(section, prompts, verdicts);
}

// --- Stig 1: which forces act ---

const FORCE_LABEL: Record<ForceId, string> = {
  london: 'London-dreifikraftar',
  dipole: 'Tvískauts-tvískauts kraftar',
  hydrogen: 'Vetnistengi',
};

/** Leaves exactly these forces ticked. The ticks of a first try stay for the second. */
export function setTicks(container: HTMLElement, want: readonly ForceId[]) {
  const labels = new Set(want.map((id) => FORCE_LABEL[id]));
  for (const box of tickBoxes(container)) {
    const ticked = box.getAttribute('aria-checked') === 'true';
    // The box draws its own tick mark before the label.
    const label = box.textContent!.replace(/^✓/, '').trim();
    if (ticked !== labels.has(label)) fireEvent.click(box);
  }
}

/** A wrong set of ticks for a molecule: one force too many, or London alone. */
export const wrongTicks = (index: number): ForceId[] =>
  molecules[index].correctIMFs.length === 1 ? ['london', 'dipole'] : ['london'];

export function startLevel1(): Section {
  const onComplete = vi.fn();
  const { container, unmount } = render(<Level1 onComplete={onComplete} onBack={vi.fn()} />);
  fireEvent.click(button(container, 'Byrja'));
  return { container, ui: within(container), onComplete, unmount };
}

/** Plays Stig 1 from its first molecule, wherever it is rendered. */
export function runLevel1(section: Section, picks: Picks, options?: PlayOptions): Playthrough {
  return playItems(
    section,
    molecules.length,
    picks,
    (index, right) =>
      setTicks(section.container, right ? molecules[index].correctIMFs : wrongTicks(index)),
    options
  );
}

export const playLevel1 = (picks: Picks, options?: PlayOptions) =>
  runLevel1(startLevel1(), picks, options);

// --- Stig 2: rank the compounds ---

/** The compounds still to be placed, as buttons. */
export function poolButtons(container: HTMLElement): HTMLElement[] {
  const label = within(container).getByText('Tiltæk efni:');
  return [...label.parentElement!.querySelectorAll('button')] as HTMLElement[];
}

/** The bold formula line of a pool button. */
export const formulaOf = (el: HTMLElement) =>
  (el.querySelector('.font-bold') ?? el).firstChild!.textContent!.trim();

/** Takes every placed compound back, then places these in order. */
export function setOrder(container: HTMLElement, index: number, ids: readonly string[]) {
  for (;;) {
    const placed = container.querySelector<HTMLElement>('button[aria-label^="Fjarlægja"]');
    if (!placed) break;
    fireEvent.click(placed);
  }
  for (const id of ids) {
    const formula = problems[index].compounds.find((c) => c.id === id)!.formula;
    fireEvent.click(poolButtons(container).find((b) => formulaOf(b) === formula)!);
  }
}

export function startLevel2(): Section {
  const onComplete = vi.fn();
  const { container, unmount } = render(<Level2 onComplete={onComplete} onBack={vi.fn()} />);
  return { container, ui: within(container), onComplete, unmount };
}

/** Right: the stored order. Wrong: the same order backwards. */
export function runLevel2(section: Section, picks: Picks, options?: PlayOptions): Playthrough {
  return playItems(
    section,
    problems.length,
    picks,
    (index, right) => {
      const order = problems[index].correctOrder;
      setOrder(section.container, index, right ? order : [...order].reverse());
    },
    options
  );
}

export const playLevel2 = (picks: Picks, options?: PlayOptions) =>
  runLevel2(startLevel2(), picks, options);

// --- Stig 3: one reason out of four ---

export function startLevel3(): Section {
  const onComplete = vi.fn();
  const { container, unmount } = render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);
  return { container, ui: within(container), onComplete, unmount };
}

/** The option on screen with this text. */
export const radioWith = (container: HTMLElement, text: string) => {
  const found = radios(container).find((el) => el.textContent!.trim() === text);
  if (!found) throw new Error(`no option "${text}"`);
  return found;
};

export function runLevel3(section: Section, picks: Picks, options?: PlayOptions): Playthrough {
  return playItems(
    section,
    challenges.length,
    picks,
    (index, right) => {
      const option = challenges[index].options.find((o) => o.correct === right)!;
      fireEvent.click(radioWith(section.container, option.text));
    },
    options
  );
}

export const playLevel3 = (picks: Picks, options?: PlayOptions) =>
  runLevel3(startLevel3(), picks, options);

// --- The two practices beside the levels ---

export const FASAR = FASAR_ITEMS.map(askedFasar);
export const LAUSNIR = LAUSNIR_ITEMS.map(askedLausnir);

/** A number the item's own grader refuses, readable as a number. */
export const WRONG_NUMBER = '9999';

function answerAsked(container: HTMLElement, item: Asked, right: boolean) {
  if (item.kind === 'val') {
    fireEvent.click(radioWith(container, item.options[right ? 0 : 1].text));
    return;
  }
  fireEvent.change(container.querySelector('input')!, {
    target: { value: right ? item.answer : WRONG_NUMBER },
  });
}

function startPractice(screen: 'fasar' | 'lausnir'): Section {
  const onComplete = vi.fn();
  const Screen = screen === 'fasar' ? FasarScreen : LausnirScreen;
  const { container, unmount } = render(<Screen onComplete={onComplete} onBack={vi.fn()} />);
  fireEvent.click(button(container, 'Byrja'));
  return { container, ui: within(container), onComplete, unmount };
}

export const startFasar = () => startPractice('fasar');
export const startLausnir = () => startPractice('lausnir');

/** Plays a practice from its first question, wherever it is rendered. */
export function runPractice(
  section: Section,
  items: readonly Asked[],
  picks: Picks,
  options?: PlayOptions
): Playthrough {
  return playItems(
    section,
    items.length,
    picks,
    (index, right) => answerAsked(section.container, items[index], right),
    options
  );
}

export const playFasar = (picks: Picks, options?: PlayOptions) =>
  runPractice(startFasar(), FASAR, picks, options);
export const playLausnir = (picks: Picks, options?: PlayOptions) =>
  runPractice(startLausnir(), LAUSNIR, picks, options);

/** A section opened inside something already rendered, such as the whole game. */
export const sectionIn = (container: HTMLElement): Section => ({
  container,
  ui: within(container),
  onComplete: vi.fn(),
  unmount: () => {},
});

// --- Leysni: six predictions, never counted ---

/** Predicts every beaker, `yes(index)` saying whether to predict that it dissolves. */
export function playLeysni(container: HTMLElement, yes: (index: number) => boolean) {
  const outcomes: string[] = [];
  PREDICTIONS.forEach((_, index) => {
    fireEvent.click(radioWith(container, yes(index) ? 'Já, leysist' : 'Nei, leysist ekki'));
    fireEvent.click(button(container, 'Sjá hvað gerist'));
    outcomes.push(read(container));
    fireEvent.click(button(container, 'Áfram'));
  });
  return outcomes;
}

// --- Kanna: five predictions on boiling points, never counted ---

/**
 * Predicts every step of Kanna, `pick(index)` giving the option's place in the list, and
 * returns what was on screen after each `Sjá hvað gerist`.
 */
export function playKanna(container: HTMLElement, pick: (index: number) => number) {
  const outcomes: string[] = [];
  KANNA_STEPS.forEach((step, index) => {
    fireEvent.click(radioWith(container, step.options[pick(index)].label));
    fireEvent.click(button(container, 'Sjá hvað gerist'));
    outcomes.push(read(container));
    fireEvent.click(button(container, 'Áfram'));
  });
  return outcomes;
}

/** The place of each step's right option, for a run where every prediction holds. */
export const kannaRight = (index: number) =>
  KANNA_STEPS[index].options.findIndex((o) => o.id === KANNA_STEPS[index].outcome);

// --- Nærmynd: one prediction before its scenes, asked on every open ---

/** Makes Nærmynd's opening prediction and goes on to its scenes. */
export function passNaermyndPrediction(container: HTMLElement, option = PREDICTION.outcome) {
  const label = PREDICTION.options.find((o) => o.id === option)!.label;
  fireEvent.click(radioWith(container, label));
  fireEvent.click(button(container, 'Sjá hvað gerist'));
  const shown = read(container);
  fireEvent.click(button(container, 'Áfram'));
  return shown;
}

// --- Hvar verkar vetnistengið?: mark the two atoms, or say that none forms ---

export const VETNISTENGI = PAIR_ITEMS;

export const atomButton = (container: HTMLElement, id: string) => {
  const found = container.querySelector<HTMLElement>(`[data-atom="${id}"]`);
  if (!found) throw new Error(`no atom ${id}`);
  return found;
};

export const noneButton = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-none]')!;

/** The atoms marked now, by id, in the order of the drawing. */
export const markedAtoms = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>('[data-atom][aria-pressed="true"]')].map(
    (el) => el.dataset.atom
  );

/** The hydrogen bond drawn, as the ends of its dashed line; null where none is drawn. */
export const drawnBond = (container: HTMLElement) =>
  container.querySelector('[data-hydrogen-bond]');

/**
 * Enters a right or a wrong answer. Right is the bond the drawing would show, or „ekkert“
 * where none forms; wrong is two atoms of the first molecule, which no pair accepts.
 */
export function markAnswer(container: HTMLElement, item: PairItem, right: boolean) {
  // A second try opens with the first try's marks kept.
  const clear = [...container.querySelectorAll('button')].find(
    (b) => b.textContent?.trim() === 'Hreinsa'
  );
  if (clear && !clear.disabled) fireEvent.click(clear);
  const bond = nearestBond(item.pair);
  if (right && !bond) {
    fireEvent.click(noneButton(container));
    return;
  }
  const [first, second] = right ? bond! : item.pair.molecules[0].atoms.map((a) => a.id);
  fireEvent.click(atomButton(container, first));
  fireEvent.click(atomButton(container, second));
}

export function startVetnistengi(): Section {
  const onComplete = vi.fn();
  const { container, unmount } = render(
    <VetnistengiScreen onComplete={onComplete} onBack={vi.fn()} />
  );
  fireEvent.click(button(container, 'Byrja'));
  return { container, ui: within(container), onComplete, unmount };
}

/** Plays the practice from its first pair, wherever it is rendered. */
export function runVetnistengi(section: Section, picks: Picks, options?: PlayOptions): Playthrough {
  return playItems(
    section,
    PAIR_ITEMS.length,
    picks,
    (index, right) => markAnswer(section.container, PAIR_ITEMS[index], right),
    options
  );
}

export const playVetnistengi = (picks: Picks, options?: PlayOptions) =>
  runVetnistengi(startVetnistengi(), picks, options);
