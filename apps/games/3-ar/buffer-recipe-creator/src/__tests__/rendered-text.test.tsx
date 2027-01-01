// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { parseStudentNumber } from '@shared/utils';

import App from '../App';
import Level1 from '../components/Level1';
import Level2, { LEVEL2_ROUND_ITEMS } from '../components/Level2';
import Level3, { LEVEL3_ROUND_ITEMS } from '../components/Level3';
import { LEVEL1_CHALLENGES } from '../data/level1-challenges';
import { LEVEL2_ROUNDS } from '../data/level2-puzzles';
import { LEVEL3_ROUNDS } from '../data/level3-puzzles';
import { BUFFER_PROBLEMS } from '../data/problems';
import { solveBuffer, solveStockRecipe } from '../engine/buffer';
import { clockPastNextGuard } from './next-guard-clock';
import {
  RATIO,
  WRONG,
  onward,
  openHints,
  playDirection,
  playRatio,
  press,
  truth2,
  truth3,
  type,
  typed,
} from './play';

/**
 * What the components themselves print, as a student sees it.
 *
 * **Why this exists.** `decimal-comma.test.ts` reads the data files and bans
 * `toFixed` in components, which left everything a component writes directly:
 * until 2026-09-23 part 1 printed its pKa raw as `4.74` beside "Markmiðs-pH
 * 4,74", the simulator's buttons read `+0.01 M` while their accessible names
 * said `0,01`, and the answer fields' placeholders were `t.d. 1.58`,
 * `t.d. 7.76` and `t.d. 12.24`. Those last were worse than a full stop: they
 * are the answers to the first puzzle of part 2 and of part 3, printed in the
 * box before the student has typed anything.
 */

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.body.innerHTML = '';
});

/** Text nodes plus every attribute a student reads or hears. */
function printed(container: HTMLElement): string[] {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const out: string[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.parentElement?.closest('style')) out.push(node.textContent ?? '');
  }
  for (const el of Array.from(container.querySelectorAll('[placeholder],[aria-label],[title]'))) {
    for (const attr of ['placeholder', 'aria-label', 'title']) {
      const v = el.getAttribute(attr);
      if (v) out.push(v);
    }
  }
  return out;
}

/**
 * Step through every screen of the game, collecting what it prints and its
 * placeholders: each puzzle of parts 2 and 3 with every hint open, once
 * wrong on the first try of each step (the named mistake), once wrong twice
 * (the printed answer and the working) and once right.
 */
function walk() {
  const seen: string[] = [];
  const placeholders = { level2: new Set<string>(), level3: new Set<string>() };
  const record = (level?: 'level2' | 'level3') => {
    seen.push(...printed(document.body));
    if (!level) return;
    for (const el of Array.from(document.querySelectorAll('input[placeholder]'))) {
      placeholders[level].add(el.getAttribute('placeholder')!);
    }
  };

  render(<App />);
  record();
  cleanup();
  localStorage.clear();

  render(<Level1 onComplete={() => {}} onBack={() => {}} />);
  record();
  LEVEL1_CHALLENGES.forEach(() => {
    const forward = () => screen.getByRole('button', { name: 'Áfram' }) as HTMLButtonElement;
    for (let taps = 0; forward().disabled && taps < 30; taps += 1) {
      const low = (screen.getByRole('status').textContent ?? '').includes('of lágt');
      press(low ? 'Bæta við basasameind' : 'Fjarlægja basasameind');
      record();
    }
    // The finished buffer, tried with each reagent and until it is used up.
    press('Sterk sýra: + 0,01 mól');
    record();
    press('Sterkur basi: + 0,05 mól');
    press('Sterkur basi: + 0,05 mól');
    record();
    fireEvent.click(forward());
  });
  record();
  cleanup();
  localStorage.clear();

  // The second time through poses the second round: the browser remembers the first.
  for (const [round, how] of (['twice', 'right'] as const).entries()) {
    render(<Level2 onComplete={() => {}} onBack={() => {}} />);
    record('level2');
    press('Byrja');
    for (const puzzle of LEVEL2_ROUNDS[round]) {
      const t = truth2(puzzle);
      openHints();
      record('level2');
      playDirection(puzzle, how);
      openHints();
      record('level2');
      // The inverted ratio and the moles for the masses: the named mistakes.
      type(RATIO, typed(1 / t.ratio));
      press('Athuga');
      record('level2');
      press('Reyna aftur');
      type(RATIO, how === 'twice' ? WRONG : typed(t.ratio));
      press('Athuga');
      openHints();
      record('level2');
      type('Massi sýru', typed(t.acidMoles));
      type('Massi basa', typed(t.baseMoles));
      press('Athuga');
      record('level2');
      press('Reyna aftur');
      type('Massi sýru', how === 'twice' ? WRONG : typed(t.acidMass));
      type('Massi basa', how === 'twice' ? WRONG : typed(t.baseMass));
      press('Athuga');
      record('level2');
      onward();
    }
    record('level2');
    cleanup();

    render(<Level3 onComplete={() => {}} onBack={() => {}} />);
    record('level3');
    press('Byrja');
    for (const puzzle of LEVEL3_ROUNDS[round]) {
      const t = truth3(puzzle);
      openHints();
      record('level3');
      playRatio(t.ratio, how);
      openHints();
      record('level3');
      type('Mól sýru', typed(t.baseMoles, 6));
      type('Mól basa', typed(t.acidMoles, 6));
      press('Athuga');
      record('level3');
      press('Reyna aftur');
      type('Mól sýru', how === 'twice' ? WRONG : typed(t.acidMoles, 6));
      type('Mól basa', how === 'twice' ? WRONG : typed(t.baseMoles, 6));
      press('Athuga');
      openHints();
      record('level3');
      type('Rúmmál sýru', typed(t.acidVolume / 1000, 6));
      type('Rúmmál basa', typed(t.baseVolume / 1000, 6));
      press('Athuga');
      record('level3');
      press('Reyna aftur');
      type('Rúmmál sýru', how === 'twice' ? WRONG : typed(t.acidVolume));
      type('Rúmmál basa', how === 'twice' ? WRONG : typed(t.baseVolume));
      press('Athuga');
      record('level3');
      onward();
    }
    record('level3');
    cleanup();
  }
  localStorage.clear();
  return { seen, placeholders };
}

describe('every screen, stepped through', () => {
  it('prints no decimal point anywhere', () => {
    const { seen } = walk();
    expect(seen.join(' ').length).toBeGreaterThan(50000);
    for (const text of seen) {
      const hit = text.match(/.{0,30}\d\.\d.{0,30}/);
      expect(hit?.[0], 'a number printed with a full stop').toBeUndefined();
    }
  });

  it('shows no placeholder or example the level would accept as an answer', () => {
    const { placeholders } = walk();
    expect(placeholders.level2.size).toBeGreaterThanOrEqual(2);
    expect(placeholders.level3.size).toBeGreaterThanOrEqual(2);
    // The line for an empty field gives an example too ("t.d. 3,50").
    for (const [level, items] of [
      ['level2', LEVEL2_ROUND_ITEMS.flat()],
      ['level3', LEVEL3_ROUND_ITEMS.flat()],
    ] as const) {
      for (const step of items.flatMap((item) => item.steps)) {
        if (step.kind === 'fields') placeholders[level].add(step.empty);
      }
    }

    const answers2 = LEVEL2_ROUNDS.flat().flatMap((pz) => {
      const r = solveBuffer(BUFFER_PROBLEMS.find((p) => p.id === pz.problemId)!);
      return [
        { value: r.ratio, tol: pz.ratioTolerance },
        { value: r.acidMass, tol: pz.massTolerance },
        { value: r.baseMass, tol: pz.massTolerance },
      ];
    });
    const answers3 = LEVEL3_ROUNDS.flat().flatMap((pz) => {
      const r = solveStockRecipe(
        BUFFER_PROBLEMS.find((p) => p.id === pz.problemId)!,
        pz
      );
      return [
        { value: r.ratio, tol: 0.1 },
        { value: r.acidMoles, tol: 0.1 },
        { value: r.baseMoles, tol: 0.1 },
        { value: r.acidVolume, tol: pz.volumeTolerance },
        { value: r.baseVolume, tol: pz.volumeTolerance },
      ];
    });

    for (const [level, answers] of [
      ['level2', answers2],
      ['level3', answers3],
    ] as const) {
      for (const text of placeholders[level]) {
        const match = text.match(/\d+(?:[.,]\d+)?(?=\.?$)/);
        if (!match) continue; // a name, not a number
        const shown = parseStudentNumber(match[0].replace('.', ','));
        for (const { value, tol } of answers) {
          expect(
            Math.abs(shown - value) / value,
            `${level} placeholder "${text}" is an answer (${value})`
          ).toBeGreaterThan(tol);
        }
      }
    }
  });
});
