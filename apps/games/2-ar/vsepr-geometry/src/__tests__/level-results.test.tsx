// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { clockPastNextGuard } from './next-guard-clock';
import {
  POOL,
  answerAngle,
  answerCount,
  check,
  explain,
  hint,
  next,
  pickShape,
  playChoice,
  playMolecule,
  retry,
  startLevel2,
  startLevel3,
  startQuiz,
  verdict,
  type How,
  type Ui,
} from './play';

/**
 * No running score (mobile-pass decision 1, ruled (b)), and one result for every level
 * (docs/game-ux-standard.md). A level counts its right answers, a right second try included,
 * and ends on the shared result screen, `N af M rétt`; the menu shows each level's best run.
 * Opening a hint never changes the count (decision 2 (b)), save part 2's second angle hint,
 * which states the answer (item 1 as applied, call 3). Part 2 counts its three steps with an
 * answer per molecule and not the written explanation, which nobody reads.
 *
 * There is no "all done" screen: a level ends on its result and the result returns to the
 * menu. The old one told a student who had played only part 3 that every level was done.
 *
 * Queries are scoped to each rendered container (the repo runs vitest with `retry: 2` and no
 * RTL auto-cleanup).
 */

const RUNNING_SCORE = [/\bStig:\s*\d/, /\d+\s*stig\b/];
const STORAGE_KEY = 'vsepr-geometry-progress';
let unmount: (() => void) | null = null;

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  unmount?.();
  unmount = null;
  localStorage.clear();
});

function expectNoScore(container: HTMLElement) {
  for (const pattern of RUNNING_SCORE) expect(container.textContent).not.toMatch(pattern);
}

const HOWS: How[] = ['correct', 'wrong', 'second', 'twice'];

/** Play every question of a choice level, a different way each time. */
function playChoices(
  ui: ReturnType<typeof within>,
  container: HTMLElement,
  level: 1 | 3,
  questions: number,
  openHint: boolean
) {
  let right = 0;
  for (let q = 0; q < questions; q++) {
    if (openHint) hint(ui);
    expectNoScore(container);
    if (playChoice(ui, container, level, HOWS[q % HOWS.length])) right++;
  }
  return right;
}

describe('1. VSEPR-kenning', () => {
  for (const openHint of [false, true]) {
    it(`reports right answers of 8, ${openHint ? 'with' : 'without'} the hint open`, () => {
      const { ui, container, unmount: done, onComplete } = startQuiz();
      unmount = done;
      expect(onComplete).not.toHaveBeenCalled();
      const right = playChoices(ui, container, 1, 8, openHint);
      expect(right).toBe(4);
      expect(onComplete).toHaveBeenCalledWith(4, 8);
      expect(container.querySelector('[data-result]')?.textContent).toBe('4 af 8 rétt');
    });
  }
});

describe('2. Spá fyrir um lögun', () => {
  it('reports 30 of 30 for ten molecules right, and shows no score on the way', () => {
    const { ui, container, unmount: done, onComplete } = startLevel2();
    unmount = done;
    for (const m of POOL) {
      expectNoScore(container);
      playMolecule(ui, container, m);
    }
    expect(onComplete).toHaveBeenCalledWith(30, 30);
    expect(container.querySelector('[data-result]')?.textContent).toBe('30 af 30 rétt');
  });

  it('counts a right second try, not a step wrong twice, and not the explanation', () => {
    const { ui, container, unmount: done, onComplete } = startLevel2();
    unmount = done;
    const [first, second, ...rest] = POOL;

    // Water: the count wrong twice, the rest right.
    answerCount(ui, container, first.bondingPairs + 1, first.lonePairs);
    expect(verdict(container)).toContain('Rangt');
    retry(ui);
    answerCount(ui, container, first.bondingPairs + 1, first.lonePairs);
    next(ui);
    pickShape(ui, first.shape);
    check(ui);
    next(ui);
    answerAngle(ui, container, first.angle);
    next(ui);
    // Ten characters are enough: the explanation has no verdict and no count.
    explain(ui, container, 'Fjögur svæði.');

    // Ammonia: the count wrong, then right.
    answerCount(ui, container, second.bondingPairs, second.lonePairs + 1);
    retry(ui);
    answerCount(ui, container, second.bondingPairs, second.lonePairs);
    expect(verdict(container)).toContain('Rétt!');
    next(ui);
    pickShape(ui, second.shape);
    check(ui);
    next(ui);
    answerAngle(ui, container, second.angle);
    next(ui);
    explain(ui, container);

    for (const m of rest) playMolecule(ui, container, m);
    expect(onComplete).toHaveBeenCalledWith(29, 30);
  });
});

describe('Part 2, the angle hint', () => {
  // Item 1 as applied, call 3 (Siggi 2026-10-23): the second hint states the angle, so a right
  // angle after it is not counted, as an answer the game had already shown. The first only
  // points at the reasoning, and stays free (decision 2).
  function playFirstWithHint(tiers: 1 | 2) {
    const { ui, container, unmount: done, onComplete } = startLevel2();
    unmount = done;
    const [first, ...rest] = POOL;
    answerCount(ui, container, first.bondingPairs, first.lonePairs);
    next(ui);
    pickShape(ui, first.shape);
    check(ui);
    next(ui);
    hint(ui);
    if (tiers === 2) hint(ui);
    answerAngle(ui, container, first.angle);
    const said = verdict(container);
    next(ui);
    explain(ui, container);
    for (const m of rest) playMolecule(ui, container, m);
    return { said, onComplete };
  }

  it('does not count a right angle after the hint that states it', () => {
    const { said, onComplete } = playFirstWithHint(2);
    expect(said).toContain('Rétt!');
    expect(said).toContain('Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.');
    expect(onComplete).toHaveBeenCalledWith(29, 30);
  });

  it('still counts it after the first hint alone', () => {
    const { said, onComplete } = playFirstWithHint(1);
    expect(said).toContain('Rétt!');
    expect(said).not.toContain('telst ekki með');
    expect(onComplete).toHaveBeenCalledWith(30, 30);
  });
});

describe('3. Svigrúmablöndun og skautun', () => {
  for (const openHint of [false, true]) {
    it(`reports right answers of 16, ${openHint ? 'with' : 'without'} the hint open`, () => {
      const { ui, container, unmount: done, onComplete } = startLevel3();
      unmount = done;
      const right = playChoices(ui, container, 3, 16, openHint);
      expect(right).toBe(8);
      expect(onComplete).toHaveBeenCalledWith(8, 16);
      expect(container.querySelector('[data-result]')?.textContent).toBe('8 af 16 rétt');
    });
  }
});

function startApp() {
  const rendered = render(<App />);
  unmount = rendered.unmount;
  return { ui: within(rendered.container), container: rendered.container };
}

const card = (container: HTMLElement, level: number) =>
  container.querySelector(`[data-level-card="${level}"]`) as HTMLElement;

/** Opens part 3 from the menu and goes past its teaching page. */
function openLevel3(ui: Ui, container: HTMLElement) {
  fireEvent.click(card(container, 3));
  fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
}

describe('the menu', () => {
  it('shows "N af M rétt" per level and no total', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ level1Completed: true, level1Correct: 6, level1Total: 8 })
    );
    const { container } = startApp();
    expect(card(container, 1).textContent).toContain('✓ 6 af 8 rétt');
    expectNoScore(container);
    expect(container.textContent).not.toMatch(/Heildar ?stig/);
  });

  it('shows a level saved in points as done, with no count', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        level1Completed: true,
        level1Score: 90,
        level2Completed: false,
        level2Score: 0,
        level3Completed: false,
        level3Score: 0,
        totalGamesPlayed: 1,
      })
    );
    const { container } = startApp();
    expect(card(container, 1).textContent).toContain('✓ Lokið');
    expect(container.textContent).not.toContain('90');
  });

  it('gets the result of a level played, by way of its result screen', () => {
    const { ui, container } = startApp();
    openLevel3(ui, container);
    const right = playChoices(ui, container, 3, 16, false);
    expect(container.querySelector('[data-result]')?.textContent).toBe(`${right} af 16 rétt`);
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(card(container, 3).textContent).toContain(`✓ ${right} af 16 rétt`);
    // Two levels were never played: nothing says the game is finished.
    expect(container.textContent).not.toContain('lokið öllum stigum');
    expect(container.textContent).toContain('1 af 3 hlutum lokið');
  });

  it('has no "all done" screen when the last level completes the set', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        level1Completed: true,
        level1Correct: 7,
        level1Total: 8,
        level2Completed: true,
        level2Score: 300,
      })
    );
    const { ui, container } = startApp();
    openLevel3(ui, container);
    playChoices(ui, container, 3, 16, false);
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(container.textContent).not.toContain('Til hamingju');
    expect(container.textContent).not.toContain('lokið öllum stigum');
    expect(card(container, 1).textContent).toContain('✓ 7 af 8 rétt');
    expect(card(container, 2).textContent).toContain('✓ Lokið');
    expect(card(container, 3).textContent).toContain('✓ 8 af 16 rétt');
    expect(container.textContent).toContain('3 af 3 hlutum lokið');
    expect(container.textContent).not.toMatch(/Heildar ?stig/);
    expect(container.textContent).not.toContain('300');
  });

  it('keeps the best run of a level', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ level3Completed: true, level3Correct: 15, level3Total: 16 })
    );
    const { ui, container } = startApp();
    openLevel3(ui, container);
    playChoices(ui, container, 3, 16, false);
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(card(container, 3).textContent).toContain('✓ 15 af 16 rétt');
  });
});
