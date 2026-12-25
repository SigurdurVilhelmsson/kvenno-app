import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { KannaScreen } from '../components/KannaScreen';
import { LAST_WORDS, OPENING_WORDS, SEARCH_WORDS, twoFigures } from '../data/kanna';
import { COMBINATIONS, FLASKS, spreadOf, valuesOf } from '../engine/kanna';
import { clockPastNextGuard } from './next-guard-clock';
import { choose, OTHER_MIXTURES, playKannaToMixtures, position, press } from './play';

/**
 * Kanna, played by the labels a student meets: the constant is found before it is named, the
 * way on waits for the find and then stays, and nothing on the way is graded.
 */

clockPastNextGuard();

beforeEach(() => {
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(cleanup);

const shown = (sentence: string) => sentence.replace(/[{}]/g, '');
const text = () => (document.body.textContent ?? '').replace(/\s+/g, ' ');
const has = (name: string) => screen.queryByRole('button', { name }) !== null;
const values = () =>
  [...document.querySelectorAll('[data-value]')].map((cell) => cell.textContent ?? '');

function open() {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  render(<KannaScreen onComplete={onComplete} onBack={onBack} />);
  return { onComplete, onBack };
}
function openSearch() {
  const spies = open();
  choose('Jafnmikið í báðum');
  press('Sjá hvað gerist');
  press('Áfram');
  return spies;
}

describe('the first page: two flasks filled from opposite ends', () => {
  it('shows how they were filled, and how they end only after the prediction', () => {
    open();
    expect(position()).toBe('1/4');
    const flasks = () => document.querySelector('[data-opening-flasks]')!;
    expect(flasks().getAttribute('data-opening-flasks')).toBe('start');
    expect(flasks().textContent).toContain('[NO₂] = 0,10 M');
    expect(flasks().textContent).toContain('[N₂O₄] = 0,05 M');
    expect(text()).not.toContain('0,0162');

    choose('Flösku 1, sem byrjaði með NO₂');
    press('Sjá hvað gerist');
    expect(flasks().getAttribute('data-opening-flasks')).toBe('end');
    expect(flasks().textContent!.match(/\[NO₂\] = 0,0162 M/g)).toHaveLength(2);
    expect(flasks().textContent!.match(/\[N₂O₄\] = 0,0419 M/g)).toHaveLength(2);
    expect(text()).toContain('Spáin stóðst ekki');
    expect(text()).toContain(shown(OPENING_WORDS.explanation));
  });
});

describe('the search', () => {
  it('opens with nothing tried, no number and no way on, and does not say what K is', () => {
    openSearch();
    expect(position()).toBe('2/4');
    expect(values()).toEqual(FLASKS.map(() => '?'));
    expect(document.querySelector('[data-bar]')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe(SEARCH_WORDS.goal);
    expect(has('Áfram')).toBe(false);
    expect(text()).not.toMatch(/fasti|Kc|160/);
  });

  it('shows what each combination gives in all five flasks, and by how much it misses', () => {
    openSearch();
    for (const { id, label } of COMBINATIONS.filter((c) => c.id !== 'veldi')) {
      press(label);
      expect(values(), id).toEqual(valuesOf(id).map(twoFigures));
      expect(screen.getByRole('button', { name: label }).getAttribute('aria-pressed')).toBe('true');
      expect(screen.getByRole('status').textContent, id).toBe(
        shown(SEARCH_WORDS.mixed(spreadOf(valuesOf(id))))
      );
      expect(has('Áfram'), id).toBe(false);
    }
  });

  it('names the constant once it is found, and leaves focus on the button pressed', async () => {
    openSearch();
    const button = screen.getByRole('button', { name: '[N₂O₄] / [NO₂]²' });
    button.focus();
    fireEvent.click(button);
    expect(values()).toEqual(FLASKS.map(() => '160'));
    const found = screen.getByRole('group', { name: 'Niðurstaða' });
    expect(found.textContent).toContain('Sama talan, 160, í öllum fimm.');
    expect(found.textContent).toContain('jafnvægisfasti, K');
    expect(found.textContent).toContain('Kc = [N₂O₄] / [NO₂]²');
    await waitFor(() => expect(has('Áfram')).toBe(true));
    expect(document.activeElement).toBe(button);
  });

  it('keeps the way on while the student looks at another combination', () => {
    openSearch();
    press('[N₂O₄] / [NO₂]²');
    press('[N₂O₄] / [NO₂]');
    expect(has('Áfram')).toBe(true);
    expect(screen.getByRole('status').textContent).toContain('Ekki sama talan');
    press('Áfram');
    expect(position()).toBe('3/4');
  });
});

describe('the second reaction', () => {
  it('gives what the flasks hold, and the four fractions only after the prediction', () => {
    openSearch();
    press('[N₂O₄] / [NO₂]²');
    press('Áfram');
    expect(text()).toContain(shown(LAST_WORDS.setup));
    expect(document.querySelector('[data-iodide-values]')).toBeNull();
    choose('2·[HI] / ([H₂]·[I₂])');
    press('Sjá hvað gerist');
    const table = within(document.querySelector('[data-iodide-values]') as HTMLElement);
    const row = table.getByRole('row', { name: /^\[HI\]² \/ \(\[H₂\]·\[I₂\]\)/ });
    expect(
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual(['50', '50', '50']);
    expect(text()).toContain('Spáin stóðst ekki');
    expect(text()).toContain(shown(LAST_WORDS.explanation));
  });
});

describe('the run', () => {
  it('ends after the four mixtures, once', () => {
    const { onComplete, onBack } = open();
    playKannaToMixtures();
    expect(position()).toBe('4/4');
    expect(onComplete).not.toHaveBeenCalled();
    for (const name of OTHER_MIXTURES) press(name);
    press('Áfram');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onBack).not.toHaveBeenCalled();
  });

  it('grades nothing: no verdict word, no count, nothing green or red', () => {
    open();
    const plain = () => {
      expect(text()).not.toMatch(/Rétt|Rangt|af \d+ rétt/);
      expect(document.body.innerHTML).not.toMatch(/(bg|text|border)-(green|red|emerald)-/);
    };
    plain();
    choose('Flösku 1, sem byrjaði með NO₂');
    press('Sjá hvað gerist');
    plain();
    press('Áfram');
    press('[N₂O₄]·[NO₂]');
    plain();
    press('[N₂O₄] / [NO₂]²');
    plain();
  });
});
