// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App, { YEAR_3_SECTIONS } from '../App';

/**
 * The game stands on two years' lists: the Year 3 hub carries a card for it under the elective
 * EFNA3LÍ05 and opens it with `?ar=3`. Opened that way it leads back to that list, and its menu
 * names the sections the elective uses.
 */

const open = (search: string) => {
  window.history.replaceState(null, '', `/${search}`);
  return render(<App />).container;
};
const lists = (container: HTMLElement) =>
  [...container.querySelectorAll('a[href$="/games/"]')].map((a) => a.getAttribute('href'));
const note = (container: HTMLElement) => container.querySelector('[data-course-sections]');

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

describe('Lífræn nafnagift opened from the Year 3 list', () => {
  it('leads back to that list from the header and from the visible link', () => {
    expect(lists(open('?ar=3'))).toEqual(['/efnafraedi/3-ar/games/', '/efnafraedi/3-ar/games/']);
  });

  it('names the sections the elective uses as the menu names them', () => {
    const container = open('?ar=3');
    expect(note(container)?.textContent).toBe(YEAR_3_SECTIONS);
    const heading = 'Framhald í EFNA3LÍ05';
    expect(YEAR_3_SECTIONS).toContain(heading);
    const part = container.querySelector('#framhald')?.closest('section');
    expect(part?.querySelector('h2')?.textContent).toBe(heading);
    expect(part?.querySelectorAll('[data-level-card]')).toHaveLength(4); // „æfingarnar fjórar“
  });
});

describe('Lífræn nafnagift opened any other way', () => {
  it.each(['', '?ar=1', '?ar='])('leads back to its own list (%s)', (search) => {
    const container = open(search);
    expect(lists(container)).toEqual(['/efnafraedi/2-ar/games/', '/efnafraedi/2-ar/games/']);
    expect(note(container)).toBeNull();
  });
});
