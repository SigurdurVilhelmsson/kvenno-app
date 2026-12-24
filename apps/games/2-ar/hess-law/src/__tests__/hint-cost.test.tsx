// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { render, cleanup, within } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';

import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { CHALLENGES } from '../data/challenges';
import {
  advance,
  answerLevel1,
  answerLevel3,
  begin,
  clockPastNextGuard,
  level1Options,
  playAll,
  readLevel3Answer,
  solvePuzzle,
  TAUGHT,
} from './level-play';

// Level 3 used to award 20 points for an unaided correct answer and 10 for one
// where the hint had been opened, and its button said so: "Sýna vísbendingu
// (-10 stig)". The penalty contradicts the April 2026 restructure, whose rule is
// that hint use is never penalised; it went in Aug 2026, as a flat 20.
//
// Points went altogether in Oct 2026 (mobile-pass decision 1 (b)): each level now
// reports how many it was answered right, and a hint must not change that count
// (decision 2 (b)). Each level is played through twice, once opening every hint,
// and must report the same result. This drives the real components rather than
// scanning source, so it fails if a charge comes back in any shape.

afterEach(cleanup);
clockPastNextGuard();

function playLevel1(openHints: boolean) {
  const onComplete = vi.fn();
  const { container } = render(<Level1 onComplete={onComplete} onBack={vi.fn()} />);
  const ui = within(container);
  begin(ui);
  CHALLENGES.forEach((_, i) => {
    answerLevel1(ui, level1Options(i).right, openHints);
    advance(ui);
  });
  return onComplete;
}

function playLevel2(openHints: boolean) {
  const onComplete = vi.fn();
  const { container } = render(<Level2 onComplete={onComplete} onBack={vi.fn()} />);
  const ui = within(container);
  // The puzzles the level counts, and then the Ítarefni ones its result offers.
  playAll(ui, (puzzle) => solvePuzzle(ui, container, puzzle, openHints));
  return onComplete;
}

/** Stig 3's six answers, read off its own last verdict after answering 0 twice. */
function level3Answers() {
  const { container, unmount } = render(<Level3 onComplete={vi.fn()} onBack={vi.fn()} />);
  const ui = within(container);
  begin(ui);
  const answers: string[] = [];
  for (let i = 0; i < 6; i++) {
    answers.push(readLevel3Answer(ui, container));
    advance(ui);
  }
  unmount();
  return answers;
}

function playLevel3(answers: string[], openHints: boolean) {
  const onComplete = vi.fn();
  const { container } = render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);
  const ui = within(container);
  begin(ui);
  for (const answer of answers) {
    answerLevel3(ui, answer, openHints);
    expect(ui.getByText('Rétt!')).toBeTruthy();
    advance(ui);
  }
  return onComplete;
}

describe('hess-law: a hint never changes the result', () => {
  it('Stig 1 reports 6 of 6 with or without the hint open', () => {
    expect(playLevel1(false)).toHaveBeenCalledWith(6, 6);
    cleanup();
    expect(playLevel1(true)).toHaveBeenCalledWith(6, 6);
  });

  it('Stig 2 reports every counted puzzle solved with or without the hint open', () => {
    expect(playLevel2(false)).toHaveBeenCalledWith(TAUGHT.length, TAUGHT.length);
    cleanup();
    expect(playLevel2(true)).toHaveBeenCalledWith(TAUGHT.length, TAUGHT.length);
  });

  it('Stig 3 reports 6 of 6 with or without the hint open', () => {
    const answers = level3Answers();
    expect(playLevel3(answers, false)).toHaveBeenCalledWith(6, 6);
    cleanup();
    expect(playLevel3(answers, true)).toHaveBeenCalledWith(6, 6);
  });
});

describe('hess-law hint label', () => {
  it('is the shared `Vísbending` on every level, with no price beside it', () => {
    // One level in the document at a time: Stig 2 pins its bars, which a page with a
    // text field (Stig 3) refuses.
    const levels = [
      () => render(<Level1 onComplete={() => {}} onBack={() => {}} />),
      () => render(<Level2 onComplete={() => {}} onBack={() => {}} />),
      () => render(<Level3 onComplete={() => {}} onBack={() => {}} />),
    ];
    for (const open of levels) {
      const ui = within(open().container);
      const start = ui.queryByRole('button', { name: 'Byrja' });
      if (start) begin(ui);
      const button = ui.getByRole('button', { name: /Vísbending/ });
      expect(button.textContent?.trim()).toMatch(/^(💡\s*)?Vísbending$/);
      cleanup();
    }
  });

  it("Stig 3's text quotes no price for a hint", () => {
    // The game shipped "(-10 stig)", and "(-10 points)" and "(-10 punktów)" in the two
    // languages that went with the switcher on 2026-12-24. A digit beside a points or grade
    // word is the shape to catch, in the level's own source now that its text lives there.
    const source = readFileSync(join(__dirname, '..', 'components', 'Level3.tsx'), 'utf8');
    // (A word boundary after the word keeps class names such as `-mt-3 pointer-coarse:` out.)
    expect(source).not.toMatch(/-\s?\d+\s*(stig\b|punkt|points?\b)/i);
    expect('Sýna vísbendingu (-10 stig)').toMatch(/-\s?\d+\s*(stig\b|punkt|points?\b)/i);
    // The hint's own label is the shared button's, not a string of the level's.
    expect(source).not.toMatch(/Sýna vísbendingu/);
  });
});
