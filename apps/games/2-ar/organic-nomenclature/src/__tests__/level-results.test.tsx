// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { Level1, LEVEL1_ITEMS } from '../components/Level1';
import { Level2, molecules } from '../components/Level2';
import { LEVEL3_ITEMS, Level3 } from '../components/Level3';
import {
  BUILD_CHALLENGES,
  StructureFromNameChallenge,
} from '../components/StructureFromNameChallenge';
import { LAYOUT } from '../utils/progress';
import {
  advance,
  begin,
  bond,
  check,
  clockPastGuards,
  openHint,
  options,
  press,
  retry,
  throughLevel1Teaching,
  throughLevel3Teaching,
  typeName,
  verdictText,
  type Ui,
} from './play';

/**
 * No running score (mobile-pass decision 1, ruled (b)). Every level and Byggja showed a
 * `Stig: N` pill beside the question counter, part 2 paid 10, 5 or 2 by attempt, and the menu
 * and the end screen added the levels up into `Heildarstig`. Now each section counts its right
 * answers and reports `N af M rétt` to its card on the menu; a hint never changes the count
 * (decision 2 (b)).
 *
 * The counting rule since the move to the shared design (2026-12-23) is the standard's: a
 * right answer counts, at the first try or the second, and one given after the game printed
 * it does not, because the answer is printed only when no try is left. A name that cannot be
 * read is asked for again and uses no try.
 *
 * Queries are scoped to each rendered container (the repo runs vitest with `retry: 2` and no
 * RTL auto-cleanup).
 */

const RUNNING_SCORE = [/\bStig:\s*\d/, /\d+\s*stig\b/];
const STORAGE_KEY = 'organic-nomenclature-progress';

clockPastGuards();
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  localStorage.clear();
});

function expectNoScore(container: HTMLElement) {
  for (const pattern of RUNNING_SCORE) expect(container.textContent).not.toMatch(pattern);
}
const isRight = (container: HTMLElement) => /Rétt!/.test(verdictText(container));
const result = (container: HTMLElement) =>
  container.querySelector('[data-result]')?.textContent ?? '';

/** Answers every question with one pick each, and says how many of the picks were right. */
function pickThrough(ui: Ui, container: HTMLElement, count: number): number {
  let right = 0;
  for (let q = 0; q < count; q++) {
    expectNoScore(container);
    const shown = options(container);
    fireEvent.click(shown[q % shown.length]);
    check(ui);
    if (isRight(container)) right++;
    expectNoScore(container);
    advance(ui);
  }
  return right;
}

describe('1. Forskeyti og viðskeyti', () => {
  it('shows no score on the way and reports right answers of 10', () => {
    const onComplete = vi.fn();
    const { container } = render(<Level1 onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    throughLevel1Teaching(ui);
    const right = pickThrough(ui, container, LEVEL1_ITEMS.length);
    expect(LEVEL1_ITEMS).toHaveLength(10);
    expect(onComplete).toHaveBeenCalledWith(right, 10);
    expect(result(container)).toBe(`${right} af 10 rétt`);
  });
});

describe('2. Alkanar, alkenar og alkýnar', () => {
  function startNaming() {
    const onComplete = vi.fn();
    const { container } = render(<Level2 onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    begin(ui);
    press(ui, 'Skrifa nafnið í staðinn');
    return { ui, container, onComplete };
  }
  const name = (ui: Ui, container: HTMLElement, answer: string) => {
    typeName(container, answer);
    check(ui);
  };

  for (const withHint of [false, true]) {
    it(`reports every molecule named right, ${withHint ? 'with' : 'without'} the hint`, () => {
      const { ui, container, onComplete } = startNaming();
      for (const m of molecules) {
        expectNoScore(container);
        if (withHint) openHint(ui);
        name(ui, container, m.correctName);
        expect(isRight(container), m.correctName).toBe(true);
        expectNoScore(container);
        advance(ui);
      }
      expect(onComplete).toHaveBeenCalledWith(molecules.length, molecules.length);
      expect(result(container)).toBe('15 af 15 rétt');
    });
  }

  it('counts a name given right at the second try, and not one the game had printed', () => {
    const { ui, container, onComplete } = startNaming();
    const [first, second, ...rest] = molecules;
    // The first: wrong, then right. The verdict in between does not hold the name.
    name(ui, container, 'própen');
    expect(verdictText(container)).toMatch(/Rangt/);
    expect(verdictText(container)).not.toContain('Rétt svar');
    expect(verdictText(container)).not.toContain(first.correctName);
    retry(ui);
    name(ui, container, first.correctName);
    expect(isRight(container)).toBe(true);
    advance(ui);
    // The second: wrong twice. The name is printed and no try is left.
    name(ui, container, 'própen');
    retry(ui);
    name(ui, container, 'penten');
    expect(verdictText(container)).toContain(`Rétt svar: ${second.correctName}.`);
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
    advance(ui);
    for (const m of rest) {
      name(ui, container, m.correctName);
      advance(ui);
    }
    expect(onComplete).toHaveBeenCalledWith(molecules.length - 1, molecules.length);
  });

  it('asks again for a name it cannot read, without using a try', () => {
    const { ui, container, onComplete } = startNaming();
    name(ui, container, 'xyz');
    expect(verdictText(container)).toBe('');
    expect(within(container).getByRole('alert').textContent).toContain(
      'Þetta er ekki hægt að lesa sem nafn.'
    );
    // Both tries are still there: wrong, then right, counts.
    name(ui, container, 'própen');
    expect(ui.getByRole('button', { name: 'Reyna aftur' })).toBeTruthy();
    retry(ui);
    name(ui, container, molecules[0].correctName);
    expect(isRight(container)).toBe(true);
    advance(ui);
    for (const m of molecules.slice(1)) {
      name(ui, container, m.correctName);
      advance(ui);
    }
    expect(onComplete).toHaveBeenCalledWith(molecules.length, molecules.length);
  });

  it('reads a typed name without its accents, in capitals, or with the number in front', () => {
    const { ui, container } = startNaming();
    const typed: Record<string, string> = {
      etan: 'Etan',
      bútan: 'butan',
      'bút-1-en': '1-búten',
      'pent-2-ýn': '2-Pentyn',
      etýn: 'ETYN',
      '2-metýlprópan': '2-Metýl própan',
    };
    for (const m of molecules) {
      name(ui, container, typed[m.correctName] ?? m.correctName);
      expect(isRight(container), typed[m.correctName] ?? m.correctName).toBe(true);
      advance(ui);
    }
  });
});

describe('Byggja sameindir', () => {
  /** Builds the chain a name asks for, from the four carbons the screen opens with. */
  function build(ui: Ui, container: HTMLElement, index: number) {
    const { target } = BUILD_CHALLENGES[index];
    for (let n = 4; n < target.carbons; n++) press(ui, 'Bæta við kolefni');
    for (let n = 4; n > target.carbons; n--) press(ui, 'Fjarlægja kolefni');
    for (const { position, type } of target.bonds) {
      fireEvent.click(bond(container, position));
      if (type === 'triple') fireEvent.click(bond(container, position));
    }
  }

  for (const withHint of [false, true]) {
    it(`reports the names built right, ${withHint ? 'with' : 'without'} the hint`, () => {
      const onComplete = vi.fn();
      const { container } = render(
        <StructureFromNameChallenge onComplete={onComplete} onBack={vi.fn()} />
      );
      const ui = within(container);
      begin(ui);
      // Every other name is built right; the others are checked as the chain opens, which
      // is none of the names asked.
      let right = 0;
      for (let i = 0; i < BUILD_CHALLENGES.length; i++) {
        expectNoScore(container);
        if (withHint) openHint(ui);
        if (i % 2 === 0) build(ui, container, i);
        check(ui);
        expect(isRight(container), BUILD_CHALLENGES[i].name).toBe(i % 2 === 0);
        if (isRight(container)) right++;
        expectNoScore(container);
        advance(ui);
      }
      expect(right).toBe(5);
      expect(onComplete).toHaveBeenCalledWith(5, 10);
      expect(result(container)).toBe('5 af 10 rétt');
    });
  }

  it('counts a chain corrected at the second try, which stays as it was built', () => {
    const onComplete = vi.fn();
    const { container } = render(
      <StructureFromNameChallenge onComplete={onComplete} onBack={vi.fn()} />
    );
    const ui = within(container);
    begin(ui);
    // própan: the four carbons it opens with are one too many.
    check(ui);
    expect(verdictText(container)).toContain('Fjöldi kolefna passar ekki við forskeyti nafnsins.');
    expect(verdictText(container)).not.toContain('Rétt svar');
    retry(ui);
    expect(container.querySelectorAll('[data-chain] button')).toHaveLength(3);
    press(ui, 'Fjarlægja kolefni');
    check(ui);
    expect(isRight(container)).toBe(true);
    advance(ui);
    for (let i = 1; i < BUILD_CHALLENGES.length; i++) {
      build(ui, container, i);
      check(ui);
      advance(ui);
    }
    expect(onComplete).toHaveBeenCalledWith(10, 10);
  });
});

describe('3. Fimm virknihópar', () => {
  it('shows no score on the way and reports right answers of its eleven taught questions', () => {
    const onComplete = vi.fn();
    const { container } = render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    throughLevel3Teaching(ui);
    const right = pickThrough(ui, container, LEVEL3_ITEMS.length);
    expect(LEVEL3_ITEMS).toHaveLength(11);
    expect(onComplete).toHaveBeenCalledWith(right, 11);
    expect(result(container)).toBe(`${right} af 11 rétt`);
  });
});

describe('the menu', () => {
  const card = (container: HTMLElement, id: string) =>
    container.querySelector(`[data-level-card="${id}"]`)?.textContent ?? '';

  it('shows "N af M rétt" per level and no total', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ level2Completed: true, level2Correct: 12, level2Total: 15 })
    );
    const { container } = render(<App />);
    expect(card(container, 'level2')).toContain('✓ 12 af 15 rétt');
    expect(container.textContent).not.toMatch(/Heildar ?stig|Leikir spilaðir/);
    expect(container.textContent).not.toMatch(/\d+\s*stig\b/);
  });

  it('shows a level saved in points as done, with no count', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        level1Completed: true,
        level1Score: 80,
        level2Completed: false,
        level2Score: 0,
        level3Completed: false,
        level3Score: 0,
        totalGamesPlayed: 1,
      })
    );
    const { container } = render(<App />);
    expect(card(container, 'level1')).toContain('✓ Lokið');
    expect(container.textContent).not.toContain('80');
  });

  it('moves a part 2 result out of ten, saved when Byggja was behind part 2, to its card', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ level2Completed: true, level2Correct: 6, level2Total: 10 })
    );
    const { container } = render(<App />);
    // Read as moved from the first render: never "6 af 10 rétt" on a level of fifteen.
    expect(card(container, 'build')).toContain('✓ 6 af 10 rétt');
    expect(card(container, 'level2')).toContain('✓ Lokið');
    expect(card(container, 'level2')).not.toContain('af 10');
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({
        level2Completed: true,
        buildCorrect: 6,
        buildTotal: 10,
        layout: LAYOUT,
      })
    );
  });

  it('shows a part 3 result out of eighteen, saved while its Ítarefni counted, as done', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ level3Completed: true, level3Correct: 16, level3Total: 18, layout: 2 })
    );
    const { container } = render(<App />);
    // Never "16 af 18 rétt" on a level of eleven, from the first render.
    expect(card(container, 'level3')).toContain('✓ Lokið');
    expect(card(container, 'level3')).not.toContain('af 18');
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({
        level3Completed: true,
        layout: LAYOUT,
      })
    );
  });

  it('has a card for each section, every practice marked Æfing', () => {
    const { container } = render(<App />);
    const cards = [...container.querySelectorAll('[data-level-card]')].map((c) =>
      c.getAttribute('data-level-card')
    );
    expect(cards).toEqual([
      'level1',
      'level2',
      'build',
      'chain',
      'groups',
      'rings',
      'bonds',
      'benzene',
      'level3',
      'alcohols',
      'acids',
      'blad',
      'halogens',
      'amines',
      'forms',
      'structure',
    ]);
    expect(card(container, 'build')).toMatch(/^.?\s*Æfing|Æfing/);
    const practices = cards.filter(
      (id) => !id!.startsWith('level') && id !== 'build' && id !== 'blad'
    ) as string[];
    expect(practices).toHaveLength(11);
    for (const practice of practices) {
      expect(card(container, practice)).toContain('Æfing');
    }
    for (const level of ['level1', 'level2', 'level3']) {
      expect(card(container, level)).not.toContain('Æfing');
    }
  });
});
