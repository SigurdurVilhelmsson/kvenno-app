// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { EXTRA_LABEL } from '@shared/components';

import App, { YEAR_3_SECTIONS } from '../App';

/**
 * EFNA2EH05 gives oxidation and reduction one week, and its handout leaves cells and cell
 * potentials for later. Kerspenna goes beyond the course, so its card carries the shared
 * mark for extras (Siggi, 2026-12-23). Part 3 carries it too since 2026-12-31: "Balancing redox
 * equations is in EFNA3RL05" (Siggi), which replaces the ruling of 23 December. A marked section
 * stays and counts as before; the mark only says the course does not ask for it.
 *
 * Whole equations in acid and in base (2026-12-28) go beyond that course too. They and the cells
 * are what EFNA3RL05, the third year's elective, uses this game for, so opened from the Year 3
 * list nothing is marked.
 */
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState({}, '', '/');
});

const card = (container: HTMLElement, id: string) => {
  const found = container.querySelector<HTMLElement>(`[data-level-card="${id}"]`);
  if (!found) throw new Error(`no card ${id} on the menu`);
  return found;
};

describe('the menu’s mark for extras', () => {
  it.each(['3', 'syra', 'basi', 'kerspenna'])('stands on %s', (id) => {
    const { container } = render(<App />);
    expect(card(container, id).querySelector('[data-extra-mark]')?.textContent).toBe(EXTRA_LABEL);
  });

  it('stands on no card the course teaches', () => {
    const { container } = render(<App />);
    for (const id of ['naermynd', '1', '2', 'malmabekkur']) {
      expect(card(container, id).querySelector('[data-extra-mark]')).toBeNull();
    }
    expect(container.querySelectorAll('[data-extra-mark]')).toHaveLength(4);
  });
});

describe('the game opened from the Year 3 list', () => {
  const open = (search: string) => {
    window.history.replaceState({}, '', `/efnafraedi/2-ar/games/redox-reactions.html${search}`);
    return render(<App />).container;
  };
  const lists = (container: HTMLElement) =>
    [...container.querySelectorAll('a')]
      .map((a) => a.getAttribute('href') ?? '')
      .filter((href) => /\/games\/$/.test(href));

  it('leads back to that list, says what the elective uses and marks nothing', () => {
    const container = open('?ar=3');
    expect(lists(container)).toEqual(['/efnafraedi/3-ar/games/', '/efnafraedi/3-ar/games/']);
    expect(container.querySelector('[data-course-sections]')?.textContent).toBe(YEAR_3_SECTIONS);
    expect(container.querySelectorAll('[data-extra-mark]')).toHaveLength(0);
  });

  it.each(['', '?ar=1', '?ar='])('is the only way it changes (%s)', (search) => {
    const container = open(search);
    expect(lists(container)).toEqual(['/efnafraedi/2-ar/games/', '/efnafraedi/2-ar/games/']);
    expect(container.querySelector('[data-course-sections]')).toBeNull();
  });
});
