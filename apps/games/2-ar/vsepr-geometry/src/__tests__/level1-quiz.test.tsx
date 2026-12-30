// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PART1_QUESTIONS } from '../data/part1';
import { clockPastNextGuard } from './next-guard-clock';
import { check, options, playChoice, question, retry, startQuiz, verdict } from './play';

/**
 * Part 1's questions, as a student meets them.
 *
 * Three questions ask which shape a molecule has, and the picture beside them was
 * labelled with the shape ("Línuleg sameind (CO₂)…"), which is the answer, for anyone
 * using a screen reader. The options also carried English glosses, and a wrong answer
 * printed the right option's explanation, which opens "Rétt!", under "Rangt".
 *
 * Queries are scoped to the rendered container (the repo runs vitest with `retry: 2` and
 * no RTL auto-cleanup), and the level is unmounted afterwards.
 */

const SHAPE_NAMES = [
  'Línuleg',
  'Þríhyrn',
  'Bogin',
  'Ferflötung',
  'pýramídi',
  'Áttflötung',
  'tvípýramídi',
];

let unmount: (() => void) | null = null;

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();

beforeEach(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  unmount?.();
  unmount = null;
});

function start() {
  const level = startQuiz();
  unmount = level.unmount;
  return level;
}

describe('Part 1 questions do not give the answer away', () => {
  it("the picture's accessible name does not name the shape", () => {
    const { ui, container } = start();
    for (let q = 0; q < 8; q++) {
      const picture = container.querySelector('svg[role="img"]');
      if (picture) {
        const label = picture.getAttribute('aria-label') ?? '';
        for (const name of SHAPE_NAMES) {
          expect(label, `question ${q + 1}`).not.toContain(name);
        }
        expect(label, `question ${q + 1}`).not.toMatch(/\b[lb]p\b/);
      }
      playChoice(ui, container, 1, 'correct');
    }
  });

  it('no option carries an English gloss', () => {
    const { ui, container } = start();
    for (let q = 0; q < 8; q++) {
      expect(options(container)).toHaveLength(4);
      for (const option of options(container)) {
        expect(option.textContent, `question ${q + 1}`).not.toMatch(/\([A-Z][a-z]+\)/);
      }
      playChoice(ui, container, 1, 'correct');
    }
  });

  it('no wrong option’s reason names the right option', () => {
    // A first wrong try is told this reason and then tries again.
    for (const challenge of PART1_QUESTIONS) {
      const right = challenge.options.find((o) => o.correct)!;
      for (const option of challenge.options.filter((o) => !o.correct)) {
        expect(option.explanation, challenge.question).not.toContain(right.text);
        expect(option.explanation, challenge.question).not.toMatch(/^Rétt/);
      }
    }
  });
});

describe('the verdict', () => {
  /** Move to question 2 (water), whose right option's own note opens "Rétt!". */
  function toWaterQuestion() {
    const level = start();
    playChoice(level.ui, level.container, 1, 'correct');
    expect(question(level.container)).toMatch(/í vatni \(H₂O\)/);
    return level;
  }

  const pickOption = (container: HTMLElement, text: RegExp) =>
    fireEvent.click(options(container).find((o) => text.test(o.textContent ?? ''))!);

  it('says what is wrong with a first wrong answer, and keeps the right one back', () => {
    const { ui, container } = toWaterQuestion();
    pickOption(container, /2 svæði rafeindaþéttleika/);
    check(ui);
    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).toContain('Þú taldir aðeins tengin.');
    expect(container.textContent).not.toContain('Rétt!');
    expect(container.textContent).not.toMatch(/= 4 svæði rafeindaþéttleika/);
    expect(container.textContent).not.toContain('Rétt svar');
  });

  it('gives the answer and names the misconception after a second wrong answer', () => {
    // Every wrong answer got the electron-versus-molecular-geometry note. A
    // wrong domain count now gets the domain-count note written for it.
    const { ui, container } = toWaterQuestion();
    pickOption(container, /6 svæði rafeindaþéttleika/);
    check(ui);
    expect(container.textContent).not.toContain(
      'Eintengi, tvítengi og þrítengi eru hvert um sig eitt svæði'
    );
    retry(ui);
    pickOption(container, /3 svæði rafeindaþéttleika/);
    check(ui);
    expect(verdict(container)).toContain('Rangt');
    expect(verdict(container)).toContain('Rétt svar: 4 svæði rafeindaþéttleika');
    expect(verdict(container)).toMatch(/2 tengisvæði \+ 2 ótengd pör = 4 svæði rafeindaþéttleika/);
    expect(container.textContent).toContain(
      'Eintengi, tvítengi og þrítengi eru hvert um sig eitt svæði'
    );
    expect(container.textContent).not.toContain('sameindaröðun');
    expect(container.textContent).not.toContain('Rétt!');
  });

  it('says "Rétt!" once after a right answer', () => {
    const { ui, container } = toWaterQuestion();
    pickOption(container, /4 svæði rafeindaþéttleika/);
    check(ui);
    // The panel's own heading; the option's note has lost its "Rétt!".
    expect(container.textContent!.match(/Rétt!/g)).toHaveLength(1);
    expect(verdict(container)).toMatch(/2 tengisvæði \+ 2 ótengd pör = 4 svæði rafeindaþéttleika/);
  });
});
