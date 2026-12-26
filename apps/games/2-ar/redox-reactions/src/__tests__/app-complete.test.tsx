// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import { KER_ITEMS } from '../data/kerspenna';
import { clockPastNextGuard } from './next-guard-clock';
import { LEVEL3_TOTAL, advance, answerKerspenna, answerLevel3, check } from './playthrough';

/**
 * Levels are not gated (Siggi's ruling, 2026-08-29), so a student may play Stig 3 first. The
 * game once sent them to a completion screen ("Til hamingju! Þú hefur lokið öllum stigum!")
 * with Stig 1 and Stig 2 never played, and later showed that screen once all three were done.
 *
 * Since 2026-12-22 there is no such screen at all: a game has a menu, section screens and a
 * result, nothing else (docs/game-ux-standard.md). A level ends on its own result screen, the
 * result is recorded when that screen opens, and the way on is back to the menu. Queries are
 * scoped to the rendered container (vitest `retry: 2`, no RTL auto-cleanup).
 */
const KEY = 'redox-reactions-progress';
const saved = () => JSON.parse(localStorage.getItem(KEY) ?? '{}');

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  localStorage.clear();
});

type Ui = ReturnType<typeof within>;

/** Every step of Stig 3 from wherever its first item is on screen, all right or all wrong. */
function playSteps(ui: Ui, right: boolean) {
  for (let index = 0; index < LEVEL3_TOTAL; index++) {
    answerLevel3(ui, index, right);
    check(ui);
    advance(ui);
  }
}

function openLevel3(ui: Ui) {
  fireEvent.click(ui.getByRole('button', { name: /Stig 3: Stilla redox-jöfnur/ }));
  fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
}

describe('the end of a level', () => {
  it('is its result screen, which records the run as it opens', () => {
    const { container } = render(<App />);
    const ui = within(container);
    openLevel3(ui);
    playSteps(ui, true);
    expect(ui.getByRole('heading', { level: 1, name: 'Stig 3: Stilla redox-jöfnur' })).toBeTruthy();
    expect(container.querySelector('[data-result]')?.textContent).toBe(
      `${LEVEL3_TOTAL} af ${LEVEL3_TOTAL} rétt`
    );
    // Recorded already: no button "finishes" the level.
    expect(saved()).toMatchObject({
      level3Completed: true,
      level3Correct: LEVEL3_TOTAL,
      level3Total: LEVEL3_TOTAL,
    });
    expect(container.textContent).not.toContain('Þú hefur lokið öllum stigum');

    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    // Back on the menu, with Stig 3 marked done and the other two not.
    expect(container.textContent).toContain('1 af 3 stigum lokið');
    expect(ui.getByRole('button', { name: /Stig 1: Oxunartölur/ })).toBeTruthy();
  });

  it('is the same screen when it is the last of the three, with no congratulation screen', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level1Completed: true,
        level1Score: 90,
        level2Completed: true,
        level2Score: 320,
        level3Completed: false,
        level3Score: 0,
        totalGamesPlayed: 2,
      })
    );
    const { container } = render(<App />);
    const ui = within(container);
    openLevel3(ui);
    playSteps(ui, true);
    expect(container.querySelector('[data-result]')).not.toBeNull();
    expect(container.textContent).not.toMatch(/Til hamingju|Hvað lærðir þú/);
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(container.textContent).toContain('3 af 3 stigum lokið');
  });

  it('keeps the best run when the level is run again from its result', () => {
    const { container } = render(<App />);
    const ui = within(container);
    openLevel3(ui);
    playSteps(ui, true);
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    // A new run of the same level, from its first step, with every answer wrong.
    expect(ui.getByLabelText(`1 af ${LEVEL3_TOTAL}`)).toBeTruthy();
    playSteps(ui, false);
    expect(container.querySelector('[data-result]')?.textContent).toBe(`0 af ${LEVEL3_TOTAL} rétt`);
    expect(saved().level3Correct).toBe(LEVEL3_TOTAL);
  });
});

describe('Kerspenna, the practice beside the levels', () => {
  it('records its best count on its card and is not counted as a level', () => {
    const { container } = render(<App />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: /Kerspenna/ }));
    for (const name of ['Áfram', 'Áfram', 'Byrja']) {
      fireEvent.click(ui.getByRole('button', { name }));
    }
    for (const item of KER_ITEMS) {
      answerKerspenna({ container, ui }, item, true);
      check(ui);
      advance(ui);
    }
    expect(container.querySelector('[data-result]')?.textContent).toBe(
      `${KER_ITEMS.length} af ${KER_ITEMS.length} rétt`
    );
    expect(saved()).toMatchObject({
      kerspennaCorrect: KER_ITEMS.length,
      kerspennaTotal: KER_ITEMS.length,
    });
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    const card = ui.getByRole('button', { name: /Kerspenna/ });
    expect(card.textContent).toContain('Æfing');
    expect(card.textContent).toContain(`✓ ${KER_ITEMS.length} af ${KER_ITEMS.length} rétt`);
    expect(container.textContent).toContain('0 af 3 stigum lokið');
  });
});

describe('starting over', () => {
  it('asks twice before it wipes the saved progress', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ level1Completed: true, level1Correct: 7, level1Total: 10 })
    );
    const { container } = render(<App />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: 'Endurstilla' }));
    expect(container.textContent).toContain('✓ 7 af 10 rétt');
    fireEvent.click(ui.getByRole('button', { name: 'Já, endurstilla' }));
    expect(container.textContent).not.toContain('7 af 10 rétt');
    expect(ui.queryByRole('button', { name: 'Endurstilla' })).toBeNull();
  });
});
