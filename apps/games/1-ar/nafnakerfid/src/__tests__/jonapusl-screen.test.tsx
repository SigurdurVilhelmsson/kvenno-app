/**
 * Jónapúsl, played through the menu as a student would: the pieces follow the buttons, the way on
 * comes with the sixth compound, no picture gives a prediction's answer away, and the section ends
 * `Lokið` with nothing counted.
 */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import { FIRST_PREDICTION, JONAPUSL_TITLE, LATER_PREDICTIONS, PUZZLE_PAGE } from '../data/jonapusl';
import { clockPastNextGuard } from './next-guard-clock';

// Áfram ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const PREDICTIONS = [FIRST_PREDICTION, ...LATER_PREDICTIONS];
const plain = (text: string) => text.replace(/[{}]/g, '');
const page = () => document.body.textContent ?? '';
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const card = () => document.querySelector<HTMLElement>('[data-level-card="pusl"]')!;
const onward = () => screen.queryByRole('button', { name: 'Áfram' });
const line = () => document.querySelector('[data-puzzle-line]')!.textContent;
const made = () => [...document.querySelectorAll('[data-made]')].map((li) => li.textContent);
const counts = () => [...document.querySelectorAll('[data-ion-count]')].map((n) => n.textContent);
const picture = () => document.querySelector('[data-ion-puzzle]');

function open() {
  render(<App />);
  fireEvent.click(card());
}

function predict(index: number, held = true) {
  const { options, outcome } = PREDICTIONS[index];
  const option = options.find(({ id }) => (id === outcome) === held)!;
  fireEvent.click(screen.getByRole('radio', { name: plain(option.label) }));
  press('Sjá hvað gerist');
}

function toPuzzle() {
  open();
  predict(0);
  press('Áfram');
}

/** Lay every compound down. The table opens on one Na⁺ and one O²⁻. */
function makeAll() {
  press('Fleiri Na⁺'); // Na₂O
  press('F⁻');
  press('Færri Na⁺'); // NaF
  press('Mg²⁺');
  press('Fleiri F⁻'); // MgF₂
  press('Al³⁺');
  press('Fleiri F⁻'); // AlF₃
  press('O²⁻');
  press('Fleiri Al³⁺'); // Al₂O₃
  press('Mg²⁺');
  press('Færri Mg²⁺');
  press('Færri O²⁻');
  press('Færri O²⁻'); // MgO
}

function toPredictions(count = 0) {
  toPuzzle();
  makeAll();
  press('Áfram');
  for (let index = 1; index <= count; index++) {
    predict(index);
    press('Áfram');
  }
}

describe('Jónapúsl', () => {
  it('opens on a prediction whose picture does not close, with the section named', () => {
    open();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(JONAPUSL_TITLE);
    expect(page()).toContain('1/5');
    expect(picture()!.textContent!.match(/Cl⁻/g)!.length).toBeLessThan(3);
    expect(page()).not.toContain('CaCl₂');
    predict(0, false);
    expect(page()).toContain('Spáin stóðst ekki');
    expect(page()).toContain('CaCl₂ kalsíumklóríð');
  });

  it('follows the buttons, and says what is left over', () => {
    toPuzzle();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(PUZZLE_PAGE.heading);
    expect(counts()).toEqual(['1', '1']);
    expect(line()).toBe('1 gat er opið.');
    expect(made()).toEqual([]);
    press('Fleiri Na⁺');
    expect(counts()).toEqual(['2', '1']);
    expect(line()).toBe('Allt passar: Na₂O, natríumoxíð.');
    expect(made()).toEqual(['Na₂O natríumoxíð']);
    press('Mg²⁺');
    expect(line()).toBe('2 tappar standa út af.');
    // What was made stays made.
    expect(made()).toEqual(['Na₂O natríumoxíð']);
  });

  it('does not take a set that has the right ratio with too many ions', () => {
    toPuzzle();
    press('Fleiri O²⁻');
    press('Mg²⁺');
    press('Fleiri Mg²⁺');
    expect(counts()).toEqual(['2', '2']);
    expect(line()).toBe('Allt passar, en sama hlutfall fæst með færri jónum.');
    expect(made()).toEqual([]);
  });

  it('never lays down more pieces than the picture holds, and keeps focus at the limit', () => {
    toPuzzle();
    const more = (ion: string) => screen.getByRole('button', { name: `Fleiri ${ion}` });
    press('Fleiri Na⁺');
    more('Na⁺').focus();
    press('Fleiri Na⁺');
    expect(more('Na⁺').getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(more('Na⁺'));
    press('Fleiri Na⁺');
    expect(counts()).toEqual(['3', '1']);
    press('Færri O²⁻');
    expect(counts()).toEqual(['3', '1']);
    // Two aluminium ions fill it, so the third piece goes when the metal changes.
    press('Al³⁺');
    expect(counts()).toEqual(['2', '1']);
    expect(more('Al³⁺').getAttribute('aria-disabled')).toBe('true');
  });

  it('opens the way on with the sixth compound and not before', () => {
    toPuzzle();
    makeAll();
    expect(made()).toEqual([
      'NaF natríumflúoríð',
      'Na₂O natríumoxíð',
      'MgF₂ magnesíumflúoríð',
      'MgO magnesíumoxíð',
      'AlF₃ álflúoríð',
      'Al₂O₃ áloxíð',
    ]);
    expect(page()).toContain(PUZZLE_PAGE.found[0]);
    expect(onward()).not.toBeNull();
    cleanup();
    localStorage.clear();
    toPuzzle();
    press('Fleiri Na⁺');
    press('F⁻');
    press('Færri Na⁺');
    press('Mg²⁺');
    press('Fleiri F⁻');
    press('Al³⁺');
    press('Fleiri F⁻');
    press('O²⁻');
    press('Fleiri Al³⁺');
    expect(made()).toHaveLength(5);
    expect(onward()).toBeNull();
  });

  it('names the two copper oxides but draws their ions only after the prediction', () => {
    toPredictions(1);
    expect(page()).toContain('Cu₂O kopar(I)oxíð');
    expect(picture()).toBeNull();
    predict(2);
    expect(document.querySelectorAll('[data-ion-puzzle]')).toHaveLength(2);
  });

  it('keeps the bracketed formula out of the picture until it is asked for', () => {
    toPredictions();
    const captions = () =>
      [...document.querySelectorAll('figcaption')].map((caption) => caption.textContent);
    expect(captions()).toEqual(['? kalsíumnítrat']);
    // Nor may the picture say it to a screen reader.
    expect(picture()!.getAttribute('aria-label')).toBe('1 Ca²⁺ og 2 NO₃⁻. Allt passar.');
    predict(1);
    expect(captions()).toEqual(['Ca(NO₃)₂ kalsíumnítrat']);
  });

  it('closes on the three ways of naming, and moves focus to the verdict', async () => {
    toPredictions(2);
    expect(page()).not.toContain('koldíoxíð');
    expect(document.querySelector('[data-three-ways]')).toBeNull();
    predict(3);
    const ways = document.querySelector<HTMLElement>('[data-three-ways]')!;
    expect(within(ways).getAllByRole('listitem')).toHaveLength(3);
    await waitFor(() => expect(document.activeElement!.textContent).toMatch(/^Spáin stóðst/));
    expect(document.activeElement!.contains(ways)).toBe(true);
  });

  it('ends on the menu as finished, with nothing counted and Stig 1 next', async () => {
    toPredictions(3);
    expect(card().textContent).toContain('Lokið');
    expect(card().textContent).not.toMatch(/\d af \d/);
    await waitFor(() =>
      expect(document.activeElement?.getAttribute('data-level-card')).toBe('level1')
    );
    act(() => cleanup());
    render(<App />);
    expect(card().textContent).toContain('Lokið');
  });
});
