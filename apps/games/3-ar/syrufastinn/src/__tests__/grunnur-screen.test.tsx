// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { formatDecimal } from '@shared/utils';

import { TitrationPicture } from '../components/GrunnurPictures';
import { fieldName, GrunnurScreen, interludesBefore } from '../components/GrunnurScreen';
import {
  CLOSING,
  DILUTION_PREDICTION,
  DILUTION_ROWS,
  ENTRY_EMPTY,
  ENTRY_UNREADABLE,
  ENTRY_UNREADABLE_SCIENTIFIC,
  FIRST_OF_TASK,
  GRUNNUR_TITLE,
  ITEMS,
  TASK_NAMES,
  TITRATION_PREDICTION,
  answerOf,
  type GrunnurItem,
} from '../data/grunnur';

/**
 * Sýrur, basar og pH played through its own controls: the order of the run, what each
 * kind of item says on a first and a second wrong try, what is counted, and where
 * focus goes.
 */

// `Næsta`, `Áfram` and the result's buttons ignore a press within 400 ms of appearing.
// Every read of the clock here is half a second after the last, so no press is dropped,
// until a test freezes the clock to press twice in one moment.
let clock = 0;
let frozen: number | null = null;

beforeEach(() => {
  clock = 0;
  frozen = null;
  vi.spyOn(performance, 'now').mockImplementation(() => frozen ?? (clock += 500));
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Ui = ReturnType<typeof within>;

/** A number no item has as an answer or as a known slip. */
const WRONG = '99';

const panel = (root: HTMLElement) => root.querySelector('.feedback-panel')?.textContent ?? '';
const position = (root: HTMLElement) =>
  root.querySelector('[aria-label*=" af "]')?.textContent ?? '';
const page = (root: HTMLElement) =>
  root.querySelector('[data-grunnur-page]')?.getAttribute('data-grunnur-page') ?? '';

const press = (ui: Ui, name: string | RegExp) => fireEvent.click(ui.getByRole('button', { name }));
const onward = (ui: Ui) => press(ui, /^(Næsta|Sjá niðurstöður)$/);

/** A number as a student types it: the decimal comma, `e` for the power of ten. */
const typed = (item: Extract<GrunnurItem, { kind: 'typed' }>, value = item.answer) =>
  (item.scientific ? value.toExponential(3) : value.toFixed(2)).replace('.', ',');

/** Give the item's answer, right or wrong, without checking it. */
function answer(ui: Ui, item: GrunnurItem, right: boolean) {
  if (item.kind === 'choice') {
    const option = right
      ? item.options.find((o) => o.id === item.right)!
      : item.options.find((o) => o.id !== item.right)!;
    fireEvent.click(ui.getByRole('radio', { name: option.label }));
    return;
  }
  if (item.kind === 'multi') {
    // Wrong is one right box left unmarked: too few, and nothing that should not be.
    const wanted = right ? item.right : item.right.slice(1);
    for (const option of item.options) {
      const box = ui.getByRole('checkbox', { name: option.label });
      const on = box.getAttribute('aria-checked') === 'true';
      if (on !== wanted.includes(option.id)) fireEvent.click(box);
    }
    return;
  }
  fireEvent.change(ui.getByLabelText(fieldName(item)), {
    target: { value: right ? typed(item) : WRONG },
  });
}

type Play = 'right' | 'second' | 'twice' | 'left';

/** One item up to its last verdict: right at once, right on the second try, wrong twice, or left. */
function play(ui: Ui, item: GrunnurItem, how: Play = 'right') {
  if (how !== 'right') {
    answer(ui, item, false);
    press(ui, 'Athuga');
    if (how === 'left') return;
    press(ui, 'Reyna aftur');
  }
  answer(ui, item, how !== 'twice');
  press(ui, 'Athuga');
}

/** Answer a prediction, with its outcome or with another option, and leave it. */
function predict(ui: Ui, which: 'thynning' | 'titrun', held = true) {
  const p = which === 'thynning' ? DILUTION_PREDICTION : TITRATION_PREDICTION;
  const option = p.options.find((o) => (o.id === p.outcome) === held)!;
  fireEvent.click(ui.getByRole('radio', { name: option.label }));
  press(ui, 'Sjá hvað gerist');
  press(ui, 'Áfram');
}

/** Go past whatever stands before the item at `index`. */
function passPages(ui: Ui, index: number, predictions: boolean, held = true) {
  for (const before of interludesBefore(index, predictions)) {
    if (before.kind === 'prediction') predict(ui, before.id, held);
    else press(ui, index === 0 ? 'Byrja' : 'Áfram');
  }
}

interface Opened {
  root: HTMLElement;
  ui: Ui;
  onComplete: ReturnType<typeof vi.fn>;
  onBack: ReturnType<typeof vi.fn>;
}

function open(): Opened {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<GrunnurScreen onComplete={onComplete} onBack={onBack} />);
  return { root: container, ui: within(container), onComplete, onBack };
}

/** The screen at the item at `index`, every item before it played as `how` says. */
function arrive(index: number, how: (i: number) => Play = () => 'right'): Opened {
  const opened = open();
  for (let i = 0; i <= index; i += 1) {
    passPages(opened.ui, i, true);
    if (i === index) break;
    play(opened.ui, ITEMS[i], how(i));
    onward(opened.ui);
  }
  return opened;
}

/** A whole round from where the screen stands, to its result. */
function playRound(ui: Ui, predictions: boolean, how: (i: number) => Play = () => 'right') {
  for (let i = 0; i < ITEMS.length; i += 1) {
    passPages(ui, i, predictions, false);
    play(ui, ITEMS[i], how(i));
    onward(ui);
  }
}

const indexOf = (id: string) => ITEMS.findIndex((item) => item.id === id);
const firstOf = (kind: GrunnurItem['kind']) => ITEMS.findIndex((item) => item.kind === kind);

// ───────────────────────────────── the order of the run ─────────────────────────────────

describe('Sýrur, basar og pH: the order of the run', () => {
  it('opens on the dilution prediction, which shows nothing before it is answered', () => {
    const { root, ui } = open();
    expect(ui.getByRole('heading', { level: 1, name: GRUNNUR_TITLE })).toBeTruthy();
    expect(root.querySelector('[data-prediction-question]')?.textContent).toBe(
      DILUTION_PREDICTION.question
    );
    // Not an item: the bar counts no position, and the pH values are not out yet.
    expect(position(root)).toBe('');
    expect(root.querySelector('[data-dilution-ph]')).toBeNull();

    const option = DILUTION_PREDICTION.options.find((o) => o.id === DILUTION_PREDICTION.outcome)!;
    fireEvent.click(ui.getByRole('radio', { name: option.label }));
    press(ui, 'Sjá hvað gerist');
    expect([...root.querySelectorAll('[data-dilution-ph]')].map((el) => el.textContent)).toEqual(
      DILUTION_ROWS.map((row) => row.pH.toFixed(2).replace('.', ','))
    );
    // The scale marks each of the six strengths.
    expect(root.querySelectorAll('[data-ph-mark]')).toHaveLength(DILUTION_ROWS.length);
  });

  it('draws the first glass and its tenth, and asks for the pH of the five that follow', () => {
    const { root, ui } = open();
    const picture = () => root.querySelector('[data-grunnur-picture="thynning"]')!;
    const label = () => picture().querySelector('svg')!.getAttribute('aria-label')!;
    const counts = [...picture().querySelectorAll('[data-glass]')].map((glass) =>
      Number(glass.getAttribute('data-count'))
    );
    expect(counts).toHaveLength(DILUTION_ROWS.length);
    expect(counts[0]).toBe(10 * counts[1]);
    expect(counts.slice(2).every((count) => count === 0)).toBe(true);
    expect(label()).toMatch(/það sem spurt er um\.$/);
    expect(picture().textContent!.match(/\?/g)).toHaveLength(DILUTION_ROWS.length - 1);

    fireEvent.click(ui.getAllByRole('radio')[0]);
    press(ui, 'Sjá hvað gerist');
    expect(picture().textContent).not.toContain('?');
    expect(label()).toContain(formatDecimal(DILUTION_ROWS.at(-1)!.pH, 2));
  });

  it('draws as much acid in both glasses before the titration, and no volume of base', () => {
    const { container: root, rerender } = render(<TitrationPicture revealed={false} />);
    const count = (kind: string) => root.querySelectorAll(`[data-particle="${kind}"]`).length;
    // The saltsýra is all ions; the ediksýra is whole but for the one that has come apart.
    expect(count('HA') + count('A')).toBe(count('Cl'));
    expect(count('A')).toBe(1);
    expect(count('H3O')).toBe(count('Cl') + count('A'));
    const volume = TITRATION_PREDICTION.rows[0].base;
    expect(root.innerHTML).not.toContain(`${volume} NaOH`);
    rerender(<TitrationPicture revealed />);
    expect(root.textContent!.split(`${volume} NaOH`)).toHaveLength(3);
  });

  it('goes from the prediction to the first teaching page and from there to item 1', () => {
    const { root, ui } = open();
    predict(ui, 'thynning');
    expect(ui.getByRole('heading', { level: 2, name: TASK_NAMES[1] })).toBeTruthy();
    expect(position(root)).toBe('');

    press(ui, 'Byrja');
    expect(position(root)).toBe(`1/${ITEMS.length}`);
    expect(root.querySelector('[data-item-question]')?.textContent).toBe(ITEMS[0].question);
  });

  it('puts a teaching page before each part, and the second prediction before the last', () => {
    const { root, ui } = open();
    const seen: string[] = [];
    for (let i = 0; i < ITEMS.length; i += 1) {
      for (const before of interludesBefore(i, true)) {
        seen.push(page(root));
        if (before.kind === 'prediction') predict(ui, before.id);
        else {
          expect(ui.getByRole('heading', { level: 2, name: TASK_NAMES[before.task] })).toBeTruthy();
          press(ui, i === 0 ? 'Byrja' : 'Áfram');
        }
      }
      expect(position(root)).toBe(`${i + 1}/${ITEMS.length}`);
      play(ui, ITEMS[i]);
      onward(ui);
    }
    expect(seen).toEqual([
      'spa-thynning',
      'kenna-1',
      'kenna-2',
      'kenna-3',
      'spa-titrun',
      'kenna-4',
    ]);
  });

  it('names the part above each item, and the formulas of the part where it has any', () => {
    const { root, ui } = arrive(FIRST_OF_TASK[1]);
    expect(root.querySelector('[data-item-reference]')).toBeNull();
    for (let i = 0; i < FIRST_OF_TASK[3]; i += 1) {
      play(ui, ITEMS[i]);
      onward(ui);
      passPages(ui, i + 1, true);
    }
    const reference = root.querySelector('[data-item-reference]')?.textContent ?? '';
    expect(reference).toContain('pH = −log₁₀[H⁺]');
    expect(reference).toContain('pH + pOH = 14,00');
    expect(ui.getByText(TASK_NAMES[3])).toBeTruthy();
  });

  it('ends on the result with the count, and reports it once', () => {
    const { root, ui, onComplete } = open();
    playRound(ui, true);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(ITEMS.length, ITEMS.length);
    expect(root.querySelector('[data-result]')?.textContent).toBe(
      `${ITEMS.length} af ${ITEMS.length} rétt`
    );
    expect(ui.getByText(CLOSING)).toBeTruthy();
  });

  it('counts no prediction: both answered wrong, the count is still every item', () => {
    const { ui, onComplete } = open();
    // `playRound` answers each prediction with an option that is not its outcome.
    playRound(ui, true);
    expect(onComplete).toHaveBeenCalledWith(ITEMS.length, ITEMS.length);
  });

  it('asks the predictions once a visit: a second round keeps the teaching pages alone', () => {
    const { root, ui, onComplete } = open();
    playRound(ui, true);
    press(ui, 'Æfa aftur');
    expect(page(root)).toBe('kenna-1');
    expect(ui.getByRole('button', { name: 'Byrja' })).toBeTruthy();

    playRound(ui, false, (i) => (i === 0 ? 'twice' : 'right'));
    expect(root.querySelector('[data-prediction-question]')).toBeNull();
    expect(onComplete).toHaveBeenLastCalledWith(ITEMS.length - 1, ITEMS.length);
  });

  it('leaves by the bar from a prediction, a teaching page and an item', () => {
    const { ui, onBack } = open();
    press(ui, /Til baka/);
    predict(ui, 'thynning');
    press(ui, /Til baka/);
    press(ui, 'Byrja');
    press(ui, /Til baka/);
    expect(onBack).toHaveBeenCalledTimes(3);
  });
});

// ─────────────────────────────────── what is counted ───────────────────────────────────

describe('Sýrur, basar og pH: what is counted', () => {
  it('counts a right second try, and not an item left or answered wrong twice', () => {
    const how = (i: number): Play =>
      i === 1 ? 'second' : i === 2 ? 'twice' : i === 3 ? 'left' : 'right';
    const { ui, onComplete } = open();
    playRound(ui, true, how);
    expect(onComplete).toHaveBeenCalledWith(ITEMS.length - 2, ITEMS.length);
  });
});

// ──────────────────────────────────── a choice item ────────────────────────────────────

describe('Sýrur, basar og pH: a choice item', () => {
  const index = firstOf('choice');
  const item = ITEMS[index] as Extract<GrunnurItem, { kind: 'choice' }>;
  const wrong = item.options.find((o) => o.id !== item.right)!;
  const right = item.options.find((o) => o.id === item.right)!;

  it('cannot be checked before an option is picked', () => {
    const { ui } = arrive(index);
    expect((ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(ui.getByRole('radio', { name: wrong.label }));
    expect((ui.getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('tells a first wrong try about the option picked, and not the answer', () => {
    const { root, ui } = arrive(index);
    play(ui, item, 'left');
    expect(panel(root)).toContain('Rangt');
    expect(panel(root)).toContain(wrong.look);
    expect(root.textContent).not.toContain('Rétt svar');
    expect(root.textContent).not.toContain(item.why);
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    expect(ui.getByRole('button', { name: 'Næsta' })).toBeTruthy();
  });

  it('keeps the pick and every option for the second try', () => {
    const { ui } = arrive(index);
    play(ui, item, 'left');
    press(ui, 'Reyna aftur');
    const options = ui.getAllByRole('radio');
    expect(options).toHaveLength(item.options.length);
    expect(ui.getByRole('radio', { name: wrong.label }).getAttribute('aria-checked')).toBe('true');
    expect(options.every((option: HTMLElement) => !(option as HTMLButtonElement).disabled)).toBe(
      true
    );
  });

  it('prints the answer and its reason after a second wrong try', () => {
    const { root, ui } = arrive(index);
    play(ui, item, 'twice');
    expect(panel(root)).toContain(`Rétt svar: ${right.label}`);
    expect(root.textContent).toContain(item.why);
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('gives the reason with a right answer', () => {
    const { root, ui } = arrive(index);
    play(ui, item);
    expect(panel(root)).toContain('Rétt');
    expect(root.textContent).toContain(item.why);
  });
});

// ───────────────────────────────────── a multi item ─────────────────────────────────────

describe('Sýrur, basar og pH: an item with several right boxes', () => {
  const index = firstOf('multi');
  const item = ITEMS[index] as Extract<GrunnurItem, { kind: 'multi' }>;

  it('says which way the marks are off, names no box, and keeps the marks', () => {
    const { root, ui } = arrive(index);
    play(ui, item, 'left');
    expect(panel(root)).toContain(item.tooFew);
    expect(root.textContent).not.toContain('Rétt svar');

    press(ui, 'Reyna aftur');
    const marked = item.options
      .filter(
        (o) => ui.getByRole('checkbox', { name: o.label }).getAttribute('aria-checked') === 'true'
      )
      .map((o) => o.id);
    expect(marked.sort()).toEqual(item.right.slice(1).sort());
  });

  it('says so when a box is marked that should not be', () => {
    const { root, ui } = arrive(index);
    for (const box of ui.getAllByRole('checkbox')) fireEvent.click(box);
    press(ui, 'Athuga');
    expect(panel(root)).toContain(item.tooMany);
  });

  it('prints every right box after a second wrong try', () => {
    const { root, ui } = arrive(index);
    play(ui, item, 'twice');
    expect(panel(root)).toContain(`Rétt svar: ${answerOf(item)}`);
  });
});

// ───────────────────────────────────── a typed item ─────────────────────────────────────

describe('Sýrur, basar og pH: a typed item', () => {
  const sciIndex = ITEMS.findIndex((item) => item.kind === 'typed' && item.scientific);
  const sci = ITEMS[sciIndex] as Extract<GrunnurItem, { kind: 'typed' }>;
  const phIndex = ITEMS.findIndex((item) => item.kind === 'typed' && !item.scientific);
  const ph = ITEMS[phIndex] as Extract<GrunnurItem, { kind: 'typed' }>;

  it('names its field by what is asked for, with the unit where there is one', () => {
    expect(fieldName(sci)).toBe(`${sci.label} í M`);
    expect(fieldName(ph)).toBe('pH');
    const { ui } = arrive(sciIndex);
    const field = ui.getByLabelText(fieldName(sci)) as HTMLInputElement;
    // The decimal comma has to reach the code, which a number field would not let it.
    expect(field.type).toBe('text');
    expect(field.inputMode).toBe('decimal');
  });

  it('asks again for an empty entry and spends no try on it', () => {
    const { root, ui } = arrive(sciIndex);
    press(ui, 'Athuga');
    expect(ui.getByRole('alert').textContent).toContain(ENTRY_EMPTY);
    expect(panel(root)).toBe('');
    expect(document.activeElement).toBe(ui.getByLabelText(fieldName(sci)));

    // Both tries are still there: a wrong answer now is the first.
    play(ui, sci, 'left');
    expect(root.textContent).not.toContain(ENTRY_EMPTY);
    expect(panel(root)).toContain('Rangt');
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
  });

  it('asks again for an entry that is no number, in the words of the notation asked for', () => {
    const scientific = arrive(sciIndex);
    fireEvent.change(scientific.ui.getByLabelText(fieldName(sci)), { target: { value: 'tíu' } });
    press(scientific.ui, 'Athuga');
    expect(scientific.ui.getByRole('alert').textContent).toContain(ENTRY_UNREADABLE_SCIENTIFIC);
    expect(panel(scientific.root)).toBe('');
    cleanup();

    const plain = arrive(phIndex);
    fireEvent.change(plain.ui.getByLabelText(fieldName(ph)), { target: { value: 'sjö' } });
    press(plain.ui, 'Athuga');
    expect(plain.ui.getByRole('alert').textContent).toContain(ENTRY_UNREADABLE);
    expect(panel(plain.root)).toBe('');
  });

  it('names a known slip on the first wrong try, and the method for any other number', () => {
    for (const [index, item] of [
      [sciIndex, sci],
      [phIndex, ph],
    ] as const) {
      const slip = item.slips[0];
      const known = arrive(index);
      fireEvent.change(known.ui.getByLabelText(fieldName(item)), {
        target: { value: typed(item, slip.value) },
      });
      press(known.ui, 'Athuga');
      expect(panel(known.root), item.id).toContain(slip.text);
      expect(known.root.textContent, item.id).not.toContain('Rétt svar');
      cleanup();

      const other = arrive(index);
      play(other.ui, item, 'left');
      expect(panel(other.root), item.id).toContain(item.method);
      expect(other.root.textContent, item.id).not.toContain(item.answerText);
      cleanup();
    }
  });

  it('keeps what was typed for the second try, and prints the answer after it', () => {
    const { root, ui } = arrive(phIndex);
    play(ui, ph, 'left');
    press(ui, 'Reyna aftur');
    expect((ui.getByLabelText(fieldName(ph)) as HTMLInputElement).value).toBe(WRONG);
    press(ui, 'Athuga');
    expect(panel(root)).toContain(`Rétt svar: ${answerOf(ph)}`);
    expect(root.textContent).toContain(ph.why);
  });

  it('checks on Enter, once for a key held down', () => {
    const { root, ui } = arrive(phIndex);
    const field = ui.getByLabelText(fieldName(ph));
    fireEvent.change(field, { target: { value: WRONG } });
    fireEvent.keyDown(field, { key: 'Enter', repeat: true });
    expect(panel(root)).toBe('');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(panel(root)).toContain('Rangt');
  });

  it('starts the next item with an empty field', () => {
    const index = indexOf('h-ur-ph');
    expect(ITEMS[index - 1].kind).toBe('typed');
    const { ui } = arrive(index);
    expect(
      (ui.getByLabelText(fieldName(ITEMS[index] as typeof sci)) as HTMLInputElement).value
    ).toBe('');
  });
});

// ──────────────────────────────────── focus and taps ────────────────────────────────────

describe('Sýrur, basar og pH: focus and double taps', () => {
  it('opens each page with the section heading focused', () => {
    const { root, ui } = open();
    const heading = () => ui.getByRole('heading', { level: 1, name: GRUNNUR_TITLE });
    predict(ui, 'thynning');
    expect(document.activeElement, 'teaching page').toBe(heading());
    (document.activeElement as HTMLElement).blur();
    press(ui, 'Byrja');
    expect(document.activeElement, 'first item').toBe(heading());
    expect(page(root)).toBe('lidir-1');
  });

  it('moves focus to the verdict after a check', async () => {
    const { ui } = arrive(0);
    play(ui, ITEMS[0], 'left');
    await waitFor(() =>
      expect(document.activeElement).toBe(ui.getByRole('group', { name: 'Niðurstaða' }))
    );
  });

  it('a second tap on the last Næsta of a part does not go past the teaching page', () => {
    const last = FIRST_OF_TASK[2] - 1;
    const { root, ui } = arrive(last);
    play(ui, ITEMS[last]);

    // One moment, half a second after the verdict: Næsta takes the first tap, and the
    // second lands on the teaching page's button, which stands where Næsta stood.
    frozen = clock + 500;
    onward(ui);
    expect(page(root)).toBe('kenna-2');
    press(ui, 'Áfram');
    expect(page(root)).toBe('kenna-2');

    frozen += 500;
    press(ui, 'Áfram');
    expect(page(root)).toBe('lidir-2');
    expect(position(root)).toBe(`${last + 2}/${ITEMS.length}`);
  });
});

// ──────────────────────────────────── what is printed ────────────────────────────────────

describe('Sýrur, basar og pH: nothing on screen writes a decimal point', () => {
  // Element by element, each by the text that is its own: the whole page's text runs a
  // sentence's full stop into a number that opens the next box (`… 3 og 4.` and `3,0 × …`).
  const ownText = (el: Element) =>
    [...el.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent)
      .join('');

  function expectNoDecimalPoint(root: HTMLElement, where: string) {
    for (const el of root.querySelectorAll('*')) {
      expect(ownText(el), `${where}: text`).not.toMatch(/\d\.\d/);
    }
    for (const el of root.querySelectorAll('[aria-label]')) {
      expect(el.getAttribute('aria-label'), `${where}: aria-label`).not.toMatch(/\d\.\d/);
    }
  }

  it('on any page, with every item answered wrong twice so each answer is printed', () => {
    const { root, ui } = open();
    for (let i = 0; i < ITEMS.length; i += 1) {
      for (const before of interludesBefore(i, true)) {
        expectNoDecimalPoint(root, `before item ${i + 1}`);
        if (before.kind === 'prediction') {
          const p = before.id === 'thynning' ? DILUTION_PREDICTION : TITRATION_PREDICTION;
          fireEvent.click(ui.getByRole('radio', { name: p.options[0].label }));
          press(ui, 'Sjá hvað gerist');
          expectNoDecimalPoint(root, `prediction ${before.id}`);
          press(ui, 'Áfram');
        } else press(ui, i === 0 ? 'Byrja' : 'Áfram');
      }
      expectNoDecimalPoint(root, `item ${i + 1}`);
      play(ui, ITEMS[i], 'left');
      expectNoDecimalPoint(root, `item ${i + 1}, first verdict`);
      press(ui, 'Reyna aftur');
      answer(ui, ITEMS[i], false);
      press(ui, 'Athuga');
      expectNoDecimalPoint(root, `item ${i + 1}, answer`);
      onward(ui);
    }
    expectNoDecimalPoint(root, 'result');
    expect(root.querySelector('[data-result]')?.textContent).toBe(`0 af ${ITEMS.length} rétt`);
  });
});
