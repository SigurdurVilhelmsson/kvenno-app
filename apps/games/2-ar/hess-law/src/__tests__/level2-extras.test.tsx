// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EXTRAS_NOTE, EXTRAS_OPEN, EXTRA_LABEL } from '@shared/components';

import { Level2 } from '../components/Level2';
import {
  advance,
  clockPastNextGuard,
  EXTRAS,
  openExtras,
  skipPuzzle,
  solvePuzzle,
  solveTaught,
  TAUGHT,
} from './level-play';

/**
 * Stig 2 counts its taught puzzles only (Siggi, 2026-12-23: "Each level counts its taught
 * items only: Hess Stig 2 ends N af 6 rétt. The Ítarefni items follow, marked, and a student
 * may stop before them."). The six puzzles end in the result; the result offers the two
 * Born-Haber puzzles; they are played marked and uncounted and lead back to the same result.
 */

clockPastNextGuard();
afterEach(cleanup);

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<Level2 onComplete={onComplete} onBack={onBack} />);
  const ui = within(container);
  return {
    container,
    ui,
    onComplete,
    onBack,
    result: () => container.querySelector('[data-result]')?.textContent ?? null,
    // The bar's position, `3/6`, which it labels `3 af 6` for a screen reader.
    position: () => ui.queryByLabelText(/^\d+ af \d+$/)?.textContent ?? null,
    heading: () => container.querySelector('h2')?.textContent ?? '',
  };
}

describe('Stig 2 and its Ítarefni puzzles', () => {
  it('is six counted puzzles and two that follow', () => {
    expect(TAUGHT).toHaveLength(6);
    expect(EXTRAS).toHaveLength(2);
  });

  it('numbers the counted puzzles out of six and ends after the sixth', () => {
    const { container, ui, onComplete, result, position } = open();
    TAUGHT.forEach((puzzle, i) => {
      expect(position()).toBe(`${i + 1}/6`);
      expect(result()).toBeNull();
      solvePuzzle(ui, container, puzzle);
      const last = i === TAUGHT.length - 1;
      expect(ui.queryByRole('button', { name: 'Sjá niðurstöður' }) !== null).toBe(last);
      advance(ui);
    });
    expect(result()).toBe('6 af 6 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(6, 6);
  });

  it('offers the Ítarefni puzzles on the result, and lets a student leave without', () => {
    const { container, ui, onBack } = open();
    solveTaught(ui, container);
    const box = container.querySelector('[data-result-extras]');
    expect(box?.textContent).toContain(EXTRAS_NOTE);
    expect(box?.querySelector('[data-extra-mark]')?.textContent).toBe(EXTRA_LABEL);
    expect(ui.getByRole('button', { name: EXTRAS_OPEN })).toBeTruthy();
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('plays them marked, numbered out of two, and back to the same result', () => {
    const { container, ui, onComplete, result, position, heading } = open();
    // One counted puzzle passed with Sleppa, so the result is not a full one.
    TAUGHT.forEach((puzzle, i) => {
      if (i === 2) skipPuzzle(ui, container);
      else {
        solvePuzzle(ui, container, puzzle);
        advance(ui);
      }
    });
    expect(result()).toBe('5 af 6 rétt');

    openExtras(ui);
    EXTRAS.forEach((puzzle, i) => {
      expect(result()).toBeNull();
      expect(position()).toBe(`${i + 1}/2`);
      expect(heading()).toContain(puzzle.title);
      expect(container.querySelector('h2 [data-extra-mark]')).toBeTruthy();
      solvePuzzle(ui, container, puzzle);
      advance(ui);
    });

    // Two more solved, and the count is where it was. Nothing was reported again.
    expect(result()).toBe('5 af 6 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(5, 6);
  });

  it('counts none of them when they are the only puzzles solved', () => {
    const { container, ui, onComplete, result } = open();
    for (let i = 0; i < TAUGHT.length; i++) skipPuzzle(ui, container);
    expect(result()).toBe('0 af 6 rétt');
    openExtras(ui);
    for (const puzzle of EXTRAS) {
      solvePuzzle(ui, container, puzzle);
      advance(ui);
    }
    expect(result()).toBe('0 af 6 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(0, 6);
  });

  it('can be opened again from the result, from the first of them', () => {
    const { container, ui, heading } = open();
    solveTaught(ui, container);
    openExtras(ui);
    skipPuzzle(ui, container);
    skipPuzzle(ui, container);
    openExtras(ui);
    expect(heading()).toContain(EXTRAS[0].title);
    // The first one's cards as it hands them out: nothing chosen, nothing turned.
    expect(container.querySelectorAll('[data-equation-card][aria-pressed="true"]')).toHaveLength(0);
  });

  it('starts the counted puzzles again on `Æfa aftur`, also after the Ítarefni ones', () => {
    const { container, ui, onComplete, result, position, heading } = open();
    solveTaught(ui, container);
    openExtras(ui);
    for (const puzzle of EXTRAS) {
      solvePuzzle(ui, container, puzzle);
      advance(ui);
    }
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    expect(position()).toBe('1/6');
    expect(heading()).toContain(TAUGHT[0].title);
    expect(container.querySelector('h2 [data-extra-mark]')).toBeNull();
    for (let i = 0; i < TAUGHT.length; i++) skipPuzzle(ui, container);
    expect(result()).toBe('0 af 6 rétt');
    expect(onComplete).toHaveBeenLastCalledWith(0, 6);
  });
});
