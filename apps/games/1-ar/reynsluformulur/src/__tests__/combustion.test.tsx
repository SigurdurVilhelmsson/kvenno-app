// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  BEITA_EXTRAS,
  BEITA_TAUGHT,
  COMBUSTION_MESSAGES,
  combustionSteps,
  judgeCombustion,
} from '../components/beitaItems';
import { BeitaScreen } from '../components/BeitaScreen';
import { COMBUSTION_PROBLEMS, formulaText, solveCombustion } from '../data/combustion';
import { clockPastNextGuard } from './next-guard-clock';
import { answerBeita, openCombustion, playBeita, press } from './play';

clockPastNextGuard();
beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(cleanup);

const solve = (id: string) => solveCombustion(COMBUSTION_PROBLEMS.find((p) => p.id === id)!);

describe('combustion analysis, against the book (ch04/m68716)', () => {
  it("reproduces the book's answers", () => {
    expect(formulaText(solve('polyetylen').empirical)).toBe('CH₂');
    expect(formulaText(solve('polystyren').empirical)).toBe('CH');
    const naftalen = solve('naftalen');
    expect(formulaText(naftalen.empirical)).toBe('C₅H₄');
    expect(naftalen.n).toBe(2);
    expect(formulaText(naftalen.molecular!)).toBe('C₁₀H₈');
    expect(naftalen.hByDifference).toBe(true);
  });

  it('carbon never weighs more than the sample', () => {
    for (const p of COMBUSTION_PROBLEMS) {
      const s = solveCombustion(p);
      expect(s.massC).toBeLessThan(p.sample);
      expect(s.massC + s.massH).toBeLessThanOrEqual(p.sample * 1.02);
    }
  });
});

describe('grading a combustion answer', () => {
  const p = (id: string) => COMBUSTION_PROBLEMS.find((q) => q.id === id)!;

  it('names the common slips', () => {
    expect(judgeCombustion(p('polyetylen'), 1, 2)).toBe('right');
    // Forgetting the two H per water halves the hydrogen: CH.
    expect(judgeCombustion(p('polyetylen'), 1, 1)).toBe('half-h');
    expect(judgeCombustion(p('polyetylen'), 2, 1)).toBe('swapped');
    expect(judgeCombustion(p('naftalen'), 10, 8)).toBe('right');
    expect(judgeCombustion(p('naftalen'), 5, 4)).toBe('empirical');
    expect(judgeCombustion(p('polystyren'), 3, 7)).toBe('wrong');
  });
});

describe('what a wrong combustion answer is told', () => {
  it('never opens by repeating the verdict, which the panel has said', () => {
    for (const message of Object.values(COMBUSTION_MESSAGES)) {
      expect(message).not.toMatch(/^(Ekki rétt|Rangt|Ekki alveg)/);
    }
  });

  it('works every problem through to the formula the grader wants', () => {
    for (const problem of COMBUSTION_PROBLEMS) {
      const s = solveCombustion(problem);
      const steps = combustionSteps(problem).split('\n');
      expect(steps, problem.name).toHaveLength(s.molecular ? 6 : 5);
      steps.forEach((step, i) => expect(step, problem.name).toMatch(new RegExp(`^${i + 1}\\. `)));
      expect(steps.at(-1), problem.name).toContain(formulaText(s.molecular ?? s.empirical));
      expect(combustionSteps(problem)).not.toMatch(/\d\.\d/);
    }
  });
});

describe('the combustion problems in part 3', () => {
  const [FIRST] = BEITA_EXTRAS;

  /** Part 3 past its counted problems, on the first analysis. */
  function open(onComplete = vi.fn()) {
    const view = render(<BeitaScreen onComplete={onComplete} onBack={() => {}} />);
    openCombustion(view.container);
    return { ...view, onComplete };
  }

  it('says what went wrong first, and shows the working only after a second wrong try', () => {
    const { container } = open();
    const ui = within(container);

    // Forgetting the two H per water halves the hydrogen: CH for CH₂.
    answerBeita(container, FIRST, { c: 1, h: 1 });
    expect(ui.getByText('Rangt')).toBeTruthy();
    expect(container.textContent).toContain('tvö vetnisatóm');
    expect(container.textContent).not.toContain('Massi C =');

    // Reyna aftur returns focus to the first field.
    press(container, 'Reyna aftur');
    expect(document.activeElement).toBe(ui.getByLabelText('Fjöldi C'));

    answerBeita(container, FIRST, { c: 3, h: 7 });
    expect(container.textContent).toContain('Massi C =');
    expect(container.textContent).toContain('Reynsluformúlan er CH₂');
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });

  it('plays all three and comes back to the same result, reporting nothing more', () => {
    const { container, onComplete } = open();
    const ui = within(container);

    answerBeita(container, FIRST, { c: 1, h: 1 });
    press(container, 'Reyna aftur');
    answerBeita(container, FIRST);
    expect(ui.getByText('Rétt!')).toBeTruthy();
    expect(container.textContent).toContain('Massi C =');
    press(container, 'Næsta');

    playBeita(container, 1, BEITA_EXTRAS.length, BEITA_EXTRAS);

    // Back at the result of the counted problems, which was reported once.
    const counted = BEITA_TAUGHT.length;
    expect(onComplete).toHaveBeenCalledOnce();
    expect(onComplete).toHaveBeenCalledWith(counted, counted);
    expect(ui.getByText(`${counted} af ${counted} rétt`)).toBeTruthy();
  });
});
