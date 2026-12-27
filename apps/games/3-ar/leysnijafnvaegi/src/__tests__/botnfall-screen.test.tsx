// @vitest-environment jsdom
/**
 * `Hvenær myndast botnfall?`, played by the labels a student meets: the five pages, what each
 * asks for before it lets go, and what it says once that is done. The numbers have their own
 * test (`botnfall.test.ts`); here it is held that the screen shows those numbers and no others,
 * that Ksp is named only once the student has closed in on it, and that nothing is graded.
 */
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BotnfallScreen } from '../components/BotnfallScreen';
import {
  BY_HAND,
  GRID_WORDS,
  LAST_WORDS,
  OPENING_WORDS,
  QUANTITIES,
  SEARCH_WORDS,
  SORT_WORDS,
  TITLE,
  power,
} from '../data/botnfall';
import {
  GLASSES,
  OPENING,
  SEARCH_STEPS,
  bracketOf,
  columnsBy,
  mixedColumns,
  searchCloudy,
  type Glass,
} from '../engine/botnfall';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();

beforeEach(() => {
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(cleanup);

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  const { container } = render(<BotnfallScreen onComplete={onComplete} onBack={onBack} />);
  const ui = within(container);
  const button = (name: string | RegExp) => ui.getByRole('button', { name });
  const press = (name: string | RegExp) => fireEvent.click(button(name));
  const has = (name: string | RegExp) => ui.queryByRole('button', { name }) !== null;
  const text = () => (container.textContent ?? '').replace(/\s+/g, ' ');
  return { container, ui, button, press, has, text, onComplete, onBack };
}
type Play = ReturnType<typeof open>;

/** A sentence of the data file as the screen shows it: without the braces around its numbers. */
const shown = (sentence: string) => sentence.replace(/[{}]/g, '');

const predict = (play: Play, label: string) => {
  fireEvent.click(play.ui.getByRole('radio', { name: shown(label) }));
  play.press('Sjá hvað gerist');
};
const optionOf = (options: { id: string; label: string }[], id: string) =>
  options.find((option) => option.id === id)!.label;

const glassName = (glass: Glass) =>
  new RegExp(`^\\[Ag⁺\\] ${power(glass.agExponent)} M og \\[Cl⁻\\] ${power(glass.clExponent)} M`);
const mix = (play: Play, glass: Glass) => play.press(glassName(glass));
const unmixed = GLASSES.filter((g) => g.id !== OPENING.cloudy.id && g.id !== OPENING.clear.id);

const toGrid = (play: Play) => {
  predict(play, optionOf(OPENING_WORDS.options, OPENING_WORDS.outcome));
  play.press('Áfram');
};
const toSort = (play: Play) => {
  toGrid(play);
  for (const glass of unmixed.slice(0, BY_HAND)) mix(play, glass);
  play.press(GRID_WORDS.rest);
  play.press('Áfram');
};
const toSearch = (play: Play) => {
  toSort(play);
  play.press('[Ag⁺] · [Cl⁻]');
  play.press('Áfram');
};
const testStep = (play: Play, step: number) => {
  const buttons = within(play.container.querySelector('[data-search-steps]') as HTMLElement);
  fireEvent.click(
    buttons.getAllByRole('button')[SEARCH_STEPS.indexOf(step as (typeof SEARCH_STEPS)[number])]
  );
};
const toLast = (play: Play) => {
  toSearch(play);
  testStep(play, 1.6);
  testStep(play, 2);
  play.press('Áfram');
};

describe('the first page: does torleyst always come down?', () => {
  it('shows no outcome before the prediction, then both glasses, equal in both ions', () => {
    const play = open();
    expect(play.ui.getByRole('heading', { level: 1 }).textContent).toBe(TITLE);
    expect(play.text()).toContain(OPENING_WORDS.setup);
    expect(play.container.querySelector('[data-opening-glasses]')).toBeNull();
    expect(play.text()).not.toContain('Skýjað');

    predict(play, optionOf(OPENING_WORDS.options, 'jafnt'));
    const glasses = play.container.querySelector('[data-opening-glasses]')!.textContent!;
    expect(glasses).toContain('Skýjað10⁻² M af hvorri jón');
    expect(glasses).toContain('Tært10⁻⁶ M af hvorri jón');
    expect(play.text()).toContain('Spáin stóðst ekki');
    expect(play.text()).toContain(OPENING_WORDS.explanation);
  });

  it('says so when the prediction held', () => {
    const play = open();
    predict(play, optionOf(OPENING_WORDS.options, 'styrkur'));
    expect(play.text()).toContain('Spáin stóðst');
    expect(play.text()).not.toContain('Spáin stóðst ekki');
  });
});

describe('the grid', () => {
  it('opens with the two glasses of the prediction mixed and the other fourteen not', () => {
    const play = open();
    toGrid(play);
    for (const glass of GLASSES) {
      const name = play.button(glassName(glass)).getAttribute('aria-label') ?? '';
      const known = !unmixed.includes(glass);
      expect(/skýjað|tært/.test(name), glass.id).toBe(known);
    }
    expect(play.text()).toContain(GRID_WORDS.left(0));
  });

  it('offers the rest after four glasses of the student’s own, not before', () => {
    const play = open();
    toGrid(play);
    // A glass that is already mixed is not one of the four, nor is the same glass twice.
    mix(play, OPENING.cloudy);
    mix(play, unmixed[0]);
    mix(play, unmixed[0]);
    expect(play.text()).toContain(GRID_WORDS.left(1));
    for (const [i, glass] of unmixed.slice(1, BY_HAND).entries()) {
      expect(play.has(GRID_WORDS.rest)).toBe(false);
      mix(play, glass);
      if (i + 2 < BY_HAND) expect(play.text()).toContain(GRID_WORDS.left(i + 2));
    }
    expect(play.has(GRID_WORDS.rest)).toBe(true);
    expect(play.has('Áfram')).toBe(false);
  });

  it('says how each glass came out as it is mixed', () => {
    const play = open();
    toGrid(play);
    for (const glass of unmixed) {
      mix(play, glass);
      expect(play.ui.getByRole('status').textContent, glass.id).toBe(
        `[Ag⁺] ${power(glass.agExponent)} M og [Cl⁻] ${power(glass.clExponent)} M: glasið ${
          glass.cloudy ? 'verður skýjað' : 'helst tært'
        }.`
      );
    }
    // All sixteen by hand is a way through too.
    expect(play.has(GRID_WORDS.rest)).toBe(false);
    expect(play.has('Áfram')).toBe(true);
  });

  it('moves focus to what the grid showed once every glass is mixed', async () => {
    const play = open();
    toGrid(play);
    for (const glass of unmixed.slice(0, BY_HAND)) mix(play, glass);
    play.press(GRID_WORDS.rest);
    expect(play.text()).toContain(GRID_WORDS.done(6, 10));
    expect(play.text()).toContain(GRID_WORDS.drawn);
    await waitFor(() =>
      expect(document.activeElement).toBe(play.ui.getByRole('group', { name: 'Niðurstaða' }))
    );
  });
});

describe('sorting by one number', () => {
  it('lets go only when the product has been tried, and keeps the way on after that', () => {
    const play = open();
    toSort(play);
    expect(play.text()).toContain(SORT_WORDS.goal);
    for (const { id, label } of QUANTITIES.filter((q) => q.id !== 'margfeldi')) {
      play.press(label);
      expect(play.button(label).getAttribute('aria-pressed')).toBe('true');
      expect(play.text(), id).toContain(SORT_WORDS.mixed(mixedColumns(id)));
      expect(play.has('Áfram'), id).toBe(false);
    }
    play.press('[Ag⁺] · [Cl⁻]');
    expect(play.text()).toContain(shown(SORT_WORDS.found));
    expect(play.has('Áfram')).toBe(true);

    // Looking back at another number says what it did, and takes nothing away.
    play.press('[Ag⁺]');
    expect(play.text()).toContain(SORT_WORDS.mixed(mixedColumns('ag')));
    expect(play.has('Áfram')).toBe(true);
  });

  it('stacks all sixteen glasses for each number, and marks the columns that mix both kinds', () => {
    const play = open();
    toSort(play);
    for (const { id, label } of QUANTITIES) {
      play.press(label);
      const columns = [...play.container.querySelectorAll('[data-column]')];
      expect(columns, id).toHaveLength(columnsBy(id).length);
      expect(play.container.querySelectorAll('[data-column="mixed"]'), id).toHaveLength(
        mixedColumns(id)
      );
      const glasses = play.container.querySelectorAll('[data-column] svg');
      expect(glasses, id).toHaveLength(GLASSES.length);
    }
  });

  it('never says one column in the plural', () => {
    for (const { id } of QUANTITIES) expect(mixedColumns(id), id).not.toBe(1);
  });
});

describe('closing in on the border', () => {
  it('starts from the two ends the grid showed, with the name and the value held back', () => {
    const play = open();
    toSearch(play);
    expect(play.text()).toContain(shown(SEARCH_WORDS.between(1e-10, 1e-8)));
    expect(play.text()).not.toContain('Ksp');
    expect(play.text()).not.toContain('1,8 × 10⁻¹⁰');
    expect(play.has('Áfram')).toBe(false);
  });

  it('narrows with each glass, and names Ksp when nothing is left to test between', () => {
    const play = open();
    toSearch(play);
    const tested: number[] = [SEARCH_STEPS[0], SEARCH_STEPS[SEARCH_STEPS.length - 1]];
    for (const step of [5, 2, 1.4] as const) {
      testStep(play, step);
      tested.push(step);
      const { clear, cloudy } = bracketOf(tested as Parameters<typeof bracketOf>[0]);
      expect(play.text()).toContain(shown(SEARCH_WORDS.tested(step * 1e-10, searchCloudy(step))));
      expect(play.text()).toContain(shown(SEARCH_WORDS.between(clear! * 1e-10, cloudy! * 1e-10)));
      expect(play.text(), String(step)).not.toContain('Ksp');
      expect(play.has('Áfram'), String(step)).toBe(false);
    }
    testStep(play, 1.6);
    expect(play.text()).toContain(shown(SEARCH_WORDS.named));
    expect(play.container.querySelector('[data-ksp-mark]')).not.toBeNull();
    expect(play.has('Áfram')).toBe(true);
  });

  it('leaves focus on the glass the student tested', () => {
    const play = open();
    toSearch(play);
    testStep(play, 1.6);
    const last = within(
      play.container.querySelector('[data-search-steps]') as HTMLElement
    ).getByRole('button', { name: /^2,0/ });
    last.focus();
    fireEvent.click(last);
    expect(play.has('Áfram')).toBe(true);
    expect(document.activeElement).toBe(last);
  });
});

describe('the last page: a hundred times more silver ion', () => {
  it('holds the product at Ksp in both rows, and ends the search', () => {
    const play = open();
    toLast(play);
    expect(play.text()).toContain(shown(LAST_WORDS.setup));
    // The table stands there from the start, with the number asked for left open.
    const asked = [...play.container.querySelectorAll('[data-last-table] tbody tr')].map(
      (row) => row.querySelectorAll('td')[1].textContent
    );
    expect(asked[1]).toBe('?');
    predict(play, optionOf(LAST_WORDS.options, 'eins'));
    const rows = [...play.container.querySelectorAll('[data-last-table] tbody tr')].map((row) =>
      [...row.querySelectorAll('td')].map((cell) => (cell.textContent ?? '').replace(/\s+/g, ' '))
    );
    expect(rows).toEqual([
      ['1,0 × 10⁻⁵ M', '1,8 × 10⁻⁵ M', '1,8 × 10⁻¹⁰'],
      ['1,0 × 10⁻³ M', '1,8 × 10⁻⁷ M', '1,8 × 10⁻¹⁰'],
    ]);
    expect(play.text()).toContain(LAST_WORDS.explanation);
    expect(play.onComplete).not.toHaveBeenCalled();
    play.press('Áfram');
    expect(play.onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('the whole search', () => {
  it('counts the pages in its bar, and grades nothing on any of them', () => {
    const play = open();
    const page = (n: number) => {
      expect(play.ui.getByLabelText(`${n} af 5`)).toBeTruthy();
      expect(play.has('Athuga')).toBe(false);
      expect(play.text()).not.toMatch(/Rétt|Rangt|rétt|stig\b/);
    };
    page(1);
    toGrid(play);
    page(2);
    for (const glass of unmixed.slice(0, BY_HAND)) mix(play, glass);
    play.press(GRID_WORDS.rest);
    page(2);
    play.press('Áfram');
    page(3);
    play.press('[Ag⁺] · [Cl⁻]');
    play.press('Áfram');
    page(4);
    testStep(play, 1.6);
    testStep(play, 2);
    page(4);
    play.press('Áfram');
    page(5);
  });

  it('writes every number with a comma and no stray marks', () => {
    const play = open();
    const clean = (where: string) => {
      expect(play.text(), where).not.toMatch(/\d\.\d/);
      expect(play.text(), where).not.toMatch(/[{}]|\bNaN\b|undefined|Infinity/);
    };
    clean('1');
    toGrid(play);
    clean('2');
    for (const glass of unmixed) mix(play, glass);
    clean('2, mixed');
    play.press('Áfram');
    for (const { label } of QUANTITIES) {
      play.press(label);
      clean(label);
    }
    play.press('Áfram');
    for (const step of SEARCH_STEPS) {
      testStep(play, step);
      clean(`4, ${step}`);
    }
    play.press('Áfram');
    clean('5');
    predict(play, optionOf(LAST_WORDS.options, LAST_WORDS.outcome));
    clean('5, shown');
  });

  it('goes back to the menu from any page', () => {
    const play = open();
    toGrid(play);
    play.press(/Til baka/);
    expect(play.onBack).toHaveBeenCalledTimes(1);
    expect(play.onComplete).not.toHaveBeenCalled();
  });
});
