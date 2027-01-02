// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App, { YEAR_1_SECTIONS, YEAR_3_SECTIONS } from '../App';
import { GILDI_TITLE } from '../components/GildiScreen';
import { LEVEL1_TITLE } from '../components/Level1';
import { LEVEL2_TITLE } from '../components/Level2';
import { LEVEL3_TITLE } from '../components/Level3';
import { PAPER_TASKS_YEAR_1 } from '../data/bladaverkefni';
import { BLOKKIR_TITLE } from '../data/blokkir';
import { SVIGRUM_TITLE } from '../data/svigrum';

/**
 * A first-year opens this second-year game from the Year 1 list of games.
 *
 * EFNA2AT02 ends on rafeindaskipan, so the Year 1 hub carries a card for the game and opens it
 * with `?ar=1` (Siggi, 2026-12-23: the hub "gets a card for Rafeindabygging under EFNA2AT02 that
 * opens the same game and names the sections first-years use"). The game is the same one. What
 * the address changes is the way back, which leads to the list the student came from, and one
 * line on the menu that names the sections that course uses, since it teaches no quantum
 * numbers. Opened any other way, the game is as it was.
 */

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState({}, '', '/');
  vi.restoreAllMocks();
});

const open = (search: string) => {
  window.history.replaceState({}, '', `/efnafraedi/2-ar/games/rafeindabygging.html${search}`);
  return render(<App />).container;
};
const links = (container: HTMLElement) =>
  [...container.querySelectorAll('a')]
    .filter((a) => a.textContent?.includes('Fleiri viðfangsefni') || a.getAttribute('aria-label'))
    .filter((a) => /\/games\/$/.test(a.getAttribute('href') ?? ''))
    .map((a) => a.getAttribute('href'));
const note = (container: HTMLElement) => container.querySelector('[data-course-sections]');

describe('Rafeindabygging opened from the Year 1 list', () => {
  it('leads back to the Year 1 list from the header and from the visible link', () => {
    expect(links(open('?ar=1'))).toEqual(['/efnafraedi/1-ar/games/', '/efnafraedi/1-ar/games/']);
  });

  it('poses a paper task on configurations in place of the one on quantum numbers', () => {
    const firstTask = (container: HTMLElement) => {
      fireEvent.click(container.querySelector('[data-level-card="blad"]')!);
      return [...container.querySelectorAll('h2')].map((h) => h.textContent).join();
    };
    expect(firstTask(open('?ar=1'))).toContain('Full rafeindaskipan og þéttað form');
    cleanup();
    sessionStorage.clear();
    expect(firstTask(open(''))).toContain('Rafeindirnar í fosfór');
    const text = JSON.stringify(PAPER_TASKS_YEAR_1);
    expect(text).not.toMatch(/skammtatal|skammtatöl/);
    expect(text).toContain('[Ar] 4s² 3d¹⁰ 4p³');
  });

  it('names the sections the first-year course uses, as their cards name them', () => {
    const container = open('?ar=1');
    expect(note(container)?.textContent).toBe(YEAR_1_SECTIONS);
    // A part is named without its number, which the hub's card does not explain.
    const level = (title: string) => title.replace(/^\d\. /, '');
    for (const name of [level(LEVEL2_TITLE), level(LEVEL3_TITLE), GILDI_TITLE]) {
      expect(YEAR_1_SECTIONS).toContain(name);
    }
    for (const [id, title] of [
      ['2', LEVEL2_TITLE],
      ['3', LEVEL3_TITLE],
      ['gildi', GILDI_TITLE],
    ]) {
      expect(container.querySelector(`[data-level-card="${id}"]`)?.textContent).toContain(title);
    }
    for (const name of [level(LEVEL1_TITLE), 'Kanna', SVIGRUM_TITLE]) {
      expect(YEAR_1_SECTIONS).not.toContain(name);
    }
  });

  it('shows the same nine cards, in the same order', () => {
    const cards = (container: HTMLElement) =>
      [...container.querySelectorAll('[data-level-card]')].map((card) =>
        card.getAttribute('data-level-card')
      );
    const first = cards(open('?ar=1'));
    cleanup();
    expect(first).toEqual(cards(open('')));
    expect(first).toEqual([
      'kanna',
      '1',
      '2',
      'svigrum',
      '3',
      'gildi',
      'edalgos',
      'blad',
      'blokkir',
    ]);
  });

  it('keeps the way back after a section is opened and left', () => {
    const container = open('?ar=1');
    fireEvent.click(container.querySelector('[data-level-card="kanna"]') as HTMLElement);
    expect(note(container)).toBeNull();
    const back = [...container.querySelectorAll('button')].find((b) =>
      /Til baka/.test(b.getAttribute('aria-label') ?? b.textContent ?? '')
    );
    fireEvent.click(back as HTMLElement);
    expect(links(container)).toEqual(['/efnafraedi/1-ar/games/', '/efnafraedi/1-ar/games/']);
    expect(note(container)).not.toBeNull();
  });
});

describe('Rafeindabygging opened from the Year 3 list', () => {
  // EFNA3RL05 begins on a review of this game and on the heavier elements.
  it('leads back to that list and names the section the elective adds', () => {
    const container = open('?ar=3');
    expect(links(container)).toEqual(['/efnafraedi/3-ar/games/', '/efnafraedi/3-ar/games/']);
    expect(note(container)?.textContent).toBe(YEAR_3_SECTIONS);
    expect(YEAR_3_SECTIONS).toContain(BLOKKIR_TITLE);
  });
});

describe('Rafeindabygging opened any other way', () => {
  it.each(['', '?ar=2', '?ar=', '?sett=1'])('leads back to its own list (%s)', (search) => {
    const container = open(search);
    expect(links(container)).toEqual(['/efnafraedi/2-ar/games/', '/efnafraedi/2-ar/games/']);
    expect(note(container)).toBeNull();
  });
});
