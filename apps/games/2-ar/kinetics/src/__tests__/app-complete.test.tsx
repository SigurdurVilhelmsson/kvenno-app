// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';

import App from '../App';
import { clockPastNextGuard } from './next-guard-clock';
import { advance, clickOption } from './playthrough';
import { challenges } from '../data/level3-questions';

/**
 * Levels are not gated (Siggi's ruling, 2026-08-29), so a student may play Stig 3 first. The
 * game once sent them to a completion screen — "Til hamingju! Þú hefur lokið öllum stigum!" —
 * with Stig 1 and Stig 2 never played.
 *
 * Since 2026-12-22 there is no such screen at all: a game has a menu, section screens and a
 * result, nothing else (docs/game-ux-standard.md). A level ends on its own result screen, the
 * result is recorded when that screen opens, and the way on is back to the menu.
 */
function playLevel3(container: HTMLElement) {
  const ui = within(container);
  fireEvent.click(ui.getByText(/^Stig 3:/));
  fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
  for (const challenge of challenges) {
    clickOption(container, challenge.options.find((o) => o.correct)!.text);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    advance(ui);
  }
}

const KEY = 'kinetics-progress';
const saved = () => JSON.parse(localStorage.getItem(KEY) ?? '{}');

// Næsta ignores a press within 400 ms of appearing; these tests press it at once.
clockPastNextGuard();

describe('the end of a level', () => {
  beforeEach(() => localStorage.removeItem(KEY));

  it('is its result screen, which records the run as it opens', () => {
    const { container, unmount } = render(<App />);
    const ui = within(container);
    playLevel3(container);
    expect(ui.getByRole('heading', { level: 1, name: 'Stig 3: Hvarfgangur' })).toBeTruthy();
    expect(container.querySelector('[data-result]')?.textContent).toBe(
      `${challenges.length} af ${challenges.length} rétt`
    );
    // Recorded already: no button "finishes" the level.
    expect(saved()).toMatchObject({
      level3Completed: true,
      level3Correct: challenges.length,
      level3Total: challenges.length,
    });
    expect(container.textContent).not.toContain('Þú hefur lokið öllum stigum');

    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    // Back on the menu, with Stig 3 marked done and the other two not.
    expect(container.textContent).toContain('1 af 3 stigum lokið');
    unmount();
  });

  it('is the same screen when it is the last of the three, with no congratulation screen', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level1Completed: true,
        level1Score: 100,
        level2Completed: true,
        level2Score: 100,
        level3Completed: false,
        level3Score: 0,
        totalGamesPlayed: 2,
      })
    );
    const { container, unmount } = render(<App />);
    const ui = within(container);
    playLevel3(container);
    expect(container.querySelector('[data-result]')).not.toBeNull();
    expect(container.textContent).not.toContain('Til hamingju');
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(container.textContent).toContain('3 af 3 stigum lokið');
    unmount();
  });

  it('keeps the best run when the level is run again from its result', () => {
    const { container, unmount } = render(<App />);
    const ui = within(container);
    playLevel3(container);
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    // A new run of the same level, from its first item, with every answer wrong.
    expect(ui.getByLabelText(`1 af ${challenges.length}`)).toBeTruthy();
    for (const challenge of challenges) {
      clickOption(container, challenge.options.find((o) => !o.correct)!.text);
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      advance(ui);
    }
    expect(container.querySelector('[data-result]')?.textContent).toBe(
      `0 af ${challenges.length} rétt`
    );
    expect(saved().level3Correct).toBe(challenges.length);
    unmount();
  });
});

describe('starting over', () => {
  beforeEach(() => localStorage.removeItem(KEY));

  it('asks twice before it wipes the saved progress', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ level1Completed: true, level1Correct: 4, level1Total: 6 })
    );
    const { container, unmount } = render(<App />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: 'Endurstilla' }));
    expect(container.textContent).toContain('✓ 4 af 6 rétt');
    fireEvent.click(ui.getByRole('button', { name: 'Já, endurstilla' }));
    expect(container.textContent).not.toContain('4 af 6 rétt');
    expect(ui.queryByRole('button', { name: 'Endurstilla' })).toBeNull();
    unmount();
  });
});
