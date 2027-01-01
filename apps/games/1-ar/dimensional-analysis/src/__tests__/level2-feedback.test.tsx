// @vitest-environment jsdom
/**
 * Level 2: what the student reads around a submitted chain.
 *
 * - Numbers print with the Icelandic decimal comma. The feedback line read
 *   `Rétt! 500 mg = 0.5 g` and the start block `2.5 kg`, beside an answer field
 *   that reads the comma — ten of the fifteen problems printed a full stop.
 * - The reason under a wrong verdict names only what the chain shows. It used
 *   to default to "the factor is upside down", so a student who built exactly
 *   the right chain and slipped on the arithmetic was told a factor was
 *   inverted.
 * - The "Stuðlar notaðir" panel is the student's chain, not a verdict on it, so
 *   nothing in it may be coloured "right" before anything has been checked.
 * - B11: the right factors in another order are the right chain. The grader
 *   compared position by position and marked a correct reordering wrong.
 * - Since 2026-12-22 the level runs on the shared practice loop: a first wrong
 *   try keeps the answer back and offers `Reyna aftur`, a right second try
 *   counts, and a second wrong try prints the chain and its value.
 */

import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';

import { formatDecimal } from '@shared/utils';

import { Level2 } from '../components/Level2';
import { level2Problems } from '../data/problems';
import { applyFactorPath } from '../utils/grading';
import { clockPastNextGuard } from './next-guard-clock';

/** How a `"1 g / 1000 mg"` factor reads as a button: numerator, then denominator. */
/** A factor as its button prints it, with the Icelandic decimal comma. */
const label = (factor: string) => factor.split(' / ').join('').replace('.', ',');
const invert = (factor: string) => factor.split(' / ').reverse().join(' / ');

function usedPanel(): HTMLElement | null {
  return screen.queryByText('Stuðlar notaðir:')?.parentElement ?? null;
}
/** A click-mode factor button (not its copy in the "Stuðlar notaðir" panel). */
function clickModeButton(factor: string): HTMLButtonElement {
  const panel = usedPanel();
  const found = screen
    .getAllByRole('button')
    .find((b) => b.textContent === label(factor) && !(panel && panel.contains(b)));
  if (!found) throw new Error(`no click-mode button "${factor}"`);
  return found as HTMLButtonElement;
}
function renderProblem(index: number) {
  const onCorrect = vi.fn();
  const onIncorrect = vi.fn();
  const onComplete = vi.fn();
  render(
    <Level2
      onComplete={onComplete}
      onBack={vi.fn()}
      problems={level2Problems.slice(index)}
      onCorrectAnswer={onCorrect}
      onIncorrectAnswer={onIncorrect}
    />
  );
  fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
  fireEvent.click(screen.getByRole('button', { name: /Skipta yfir í hnappalista/ }));
  return { onCorrect, onIncorrect, onComplete };
}
function choose(factors: string[]) {
  for (const f of factors) fireEvent.click(clickModeButton(f));
}
function type(answer: string) {
  fireEvent.change(screen.getByPlaceholderText('Sláðu inn svar'), { target: { value: answer } });
}
function submit(answer: string) {
  type(answer);
  fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
}
/** The verdict panel's text: its icon, `Rétt!` or `Rangt`, and the reason. */
function verdict(): string {
  return document.querySelector('.feedback-panel')?.textContent ?? '';
}
/** `500 mg × (1 g / 1000 mg) = 0,5 g`: the right chain written out to its value. */
function written(index: number): string {
  const problem = level2Problems[index];
  return `${formatDecimal(problem.startValue)} ${problem.startUnit} × ${problem.correctPath
    .map((f) => `(${f})`)
    .join(' × ')} = ${formatDecimal(expected(index))} ${problem.targetUnit}`;
}
function expected(index: number) {
  const p = level2Problems[index];
  return applyFactorPath(p.startValue, p.correctPath);
}

afterEach(cleanup);
clockPastNextGuard();

describe('Level 2 — numbers print with a decimal comma', () => {
  it.each(level2Problems.map((p, i) => [p.id, i] as const))(
    '%s: no decimal point anywhere on the answered screen',
    (_id, index) => {
      const { onCorrect } = renderProblem(index);
      const problem = level2Problems[index];
      // The start block, before anything is chosen.
      expect(document.body.textContent).not.toMatch(/\d\.\d/);

      choose(problem.correctPath);
      submit(formatDecimal(expected(index)));
      expect(onCorrect).toHaveBeenCalledTimes(1);

      expect(verdict()).toContain('Rétt!');
      expect(verdict()).toContain(
        `${formatDecimal(problem.startValue)} ${problem.startUnit} = ${formatDecimal(
          expected(index)
        )} ${problem.targetUnit}.`
      );
      expect(document.body.textContent).not.toMatch(/\d\.\d/);
    }
  );

  it('prints the start value the way the student is asked to write it', () => {
    renderProblem(level2Problems.findIndex((p) => p.startValue === 12.5));
    expect(screen.getByText('12,5')).toBeTruthy();
  });
});

describe('Level 2 — the reason names only what the chain shows', () => {
  const L2_1 = level2Problems.findIndex((p) => p.id === 'L2-1');
  const RIGHT = level2Problems[L2_1].correctPath[0];

  it('does not call a factor upside down when the chain is right and the number is not', () => {
    const { onIncorrect } = renderProblem(L2_1);
    choose([RIGHT]);
    submit('5');
    expect(onIncorrect).toHaveBeenCalledTimes(1);
    expect(verdict()).toContain('Rangt');
    expect(verdict()).not.toMatch(/snúinn/);
    // It says where the slip is, and keeps the answer back on a first try.
    expect(verdict()).toContain('Keðjan er rétt en lokagildið ekki.');
    expect(verdict()).not.toContain('Rétt svar');
    expect(verdict()).not.toContain(formatDecimal(expected(L2_1)));
  });

  it('still names an inverted factor when there is one', () => {
    renderProblem(L2_1);
    choose([invert(RIGHT)]);
    submit('500000');
    expect(verdict()).toMatch(/Stuðullinn snýr öfugt/);
    expect(verdict()).not.toContain('Rétt svar');
  });

  it('does not blame inversion on a chain that inverts nothing', () => {
    // L2-20 (cm³ → L) with its first step right and a mass factor second: wrong,
    // but no factor is upside down, so the feedback may not say one is.
    const index = level2Problems.findIndex((p) => p.id === 'L2-20');
    const { onIncorrect } = renderProblem(index);
    choose([level2Problems[index].correctPath[0], '1000 g / 1 kg']);
    submit(formatDecimal(expected(index)));
    expect(onIncorrect).toHaveBeenCalledTimes(1);
    expect(verdict()).not.toMatch(/snúinn/);
    expect(verdict()).toContain('Athugaðu hvort einingarnar styttist rétt út');
  });
});

describe('Level 2 — B11: the right factors in any order are right', () => {
  // Multiplying commutes, so a chain of exactly the right factors gives the
  // same value and leaves the same unit whichever comes first. Comparing
  // position by position marked these wrong (CURRICULUM_REVIEW.md, B11).
  const twoStep = level2Problems
    .map((p, i) => [p.id, i] as const)
    .filter(([, i]) => level2Problems[i].correctPath.length > 1);

  it('covers every multi-step problem', () => {
    expect(twoStep.length).toBeGreaterThan(0);
  });

  it.each(twoStep)('%s: the reversed chain is graded right', (_id, index) => {
    const { onCorrect, onIncorrect } = renderProblem(index);
    choose([...level2Problems[index].correctPath].reverse());
    submit(formatDecimal(expected(index)));
    expect(onIncorrect).not.toHaveBeenCalled();
    expect(onCorrect).toHaveBeenCalledTimes(1);
    expect(verdict()).toContain('Rétt!');
  });

  it('still needs every right factor, and nothing else', () => {
    const index = level2Problems.findIndex((p) => p.id === 'L2-8');
    const [first, second] = level2Problems[index].correctPath;

    // One right factor short.
    let run = renderProblem(index);
    choose([second]);
    submit(formatDecimal(expected(index)));
    expect(run.onIncorrect).toHaveBeenCalledTimes(1);
    cleanup();

    // The right two plus an inverse that undoes one of them.
    run = renderProblem(index);
    choose([second, first, invert(first)]);
    submit(formatDecimal(expected(index)));
    expect(run.onIncorrect).toHaveBeenCalledTimes(1);
    cleanup();

    // A right factor beside the inverse of the other.
    run = renderProblem(index);
    choose([invert(second), first]);
    submit(formatDecimal(expected(index)));
    expect(run.onIncorrect).toHaveBeenCalledTimes(1);
    expect(verdict()).toMatch(/Stuðullinn snýr öfugt/);
  });
});

describe('Level 2 — the chosen factors are not marked right before checking', () => {
  it('shows an inverted factor in neutral colours', () => {
    renderProblem(0);
    const wrong = invert(level2Problems[0].correctPath[0]);
    choose([wrong]);
    const shown = within(usedPanel() as HTMLElement).getByRole('button');
    expect(shown.textContent).toBe(label(wrong));
    expect(shown.className).not.toMatch(/green/);
  });
});

describe('Level 2 — a second wrong try shows the right value (decisions item 28 (a))', () => {
  // The verdict said only `Rétta leiðin er: <factors>`, so a right chain with a
  // slipped number was told nothing about the number. The chain is written out
  // to the value it gives, once the answer may be printed.
  it.each(level2Problems.map((p, i) => [p.id, i] as const))(
    '%s: the right chain is written out to the value it gives',
    (_id, index) => {
      const problem = level2Problems[index];
      renderProblem(index);
      choose(problem.correctPath);
      submit('7777');
      expect(verdict()).not.toContain('Rétt svar');
      fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
      submit('8888');
      expect(verdict()).toContain(`Rétt svar: ${written(index).replace(/(\d)\.(\d)/g, '$1,$2')}.`);
      expect(verdict()).not.toMatch(/\d\.\d/);
      // The answer is out: no third try.
      expect(screen.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    }
  );
});

describe('Level 2 — the second try', () => {
  const L2_1 = level2Problems.findIndex((p) => p.id === 'L2-1');
  const RIGHT = level2Problems[L2_1].correctPath[0];

  it('keeps the chain and the number, and a right second try counts', () => {
    const { onCorrect, onComplete } = renderProblem(level2Problems.length - 1);
    const index = level2Problems.length - 1;
    choose(level2Problems[index].correctPath);
    submit('7777');
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));

    // What was built and typed is still there to change.
    expect(usedPanel()).not.toBeNull();
    const field = screen.getByPlaceholderText('Sláðu inn svar') as HTMLInputElement;
    expect(field.value).toBe('7777');
    expect(field.readOnly).toBe(false);

    submit(formatDecimal(expected(index)));
    expect(onCorrect).toHaveBeenCalledTimes(1);
    expect(verdict()).toContain('Rétt!');

    // The last problem's button opens the result, which counts the second try.
    fireEvent.click(screen.getByRole('button', { name: 'Sjá niðurstöður' }));
    expect(document.body.textContent).toContain('1 af 1 rétt');
    expect(onComplete).toHaveBeenCalledWith(1, 1);
  });

  it('locks the chain and the number while a verdict shows', () => {
    renderProblem(L2_1);
    choose([RIGHT]);
    submit('5');
    const field = screen.getByPlaceholderText('Sláðu inn svar') as HTMLInputElement;
    expect(field.readOnly).toBe(true);
    // A factor tapped now changes nothing.
    fireEvent.click(clickModeButton(invert(RIGHT)));
    expect(within(usedPanel() as HTMLElement).getAllByRole('button')).toHaveLength(1);
  });

  it('shows no chips and no next-step line under the verdict', () => {
    // The verdict is the panel every game shows: `Rétt!` or `Rangt` and the reason.
    renderProblem(0);
    choose(level2Problems[0].correctPath);
    submit(formatDecimal(expected(0)));
    expect(document.body.textContent).not.toMatch(/Factor-label/i);
    expect(document.querySelector('.feedback-panel')?.textContent).not.toMatch(/Tengd hugtök/);
  });
});
