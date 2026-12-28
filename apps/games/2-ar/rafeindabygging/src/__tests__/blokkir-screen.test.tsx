// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EXTRA_LABEL, EXTRAS_OPEN } from '@shared/components';
import { elementOf } from '@shared/data/periodic-table';

import App from '../App';
import { BlokkirScreen } from '../components/BlokkirScreen';
import { BLOKKIR_ITEMS, BLOKKIR_TITLE, EXCEPTION, RULE, type BlokkirItem } from '../data/blokkir';
import { fitting, shortForm } from '../engine/blokkir';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * Blokkir lotukerfisins played through its real cells and buttons: the walk that ends when all
 * four blocks and their widths are found, the page with the rule, and the ten items.
 *
 * Queries are scoped to the render's container because the repo runs vitest with `retry: 2`.
 */

clockPastNextGuard();
beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState({}, '', '/');
  vi.restoreAllMocks();
});

const z = (symbol: string) => elementOf(symbol).z;
/** The squares that give each block its width, after vetni, where the walk starts. */
const EDGES = ['Be', 'B', 'Ne', 'Sc', 'Zn', 'La', 'Yb'];

function tools(container: HTMLElement) {
  const ui = within(container);
  const cell = (at: number) => container.querySelector(`[data-z="${at}"]`) as HTMLElement;
  const press = (name: string | RegExp) => fireEvent.click(ui.getByRole('button', { name }));
  const type = (text: string) =>
    fireEvent.change(ui.getByRole('textbox'), { target: { value: text } });
  return {
    ui,
    container,
    cell,
    press,
    type,
    pickGas: (gas: string) => fireEvent.click(ui.getByRole('radio', { name: `[${gas}]` })),
    verdict: () => container.querySelector('.feedback-panel')?.textContent ?? '',
    key: (block: string) => container.querySelector(`[data-block-key="${block}"]`)!.textContent,
    toPractice: () => {
      for (const symbol of EDGES) fireEvent.click(cell(z(symbol)));
      press('Áfram');
      press('Byrja');
    },
    /** Answers the item on screen through its own controls. */
    answer: (item: BlokkirItem, right = true) => {
      if (item.kind === 'write') {
        const [core, ...rest] = shortForm(right ? item.z : item.z + 1).split(' ');
        fireEvent.click(ui.getByRole('radio', { name: core }));
        type(rest.join(' '));
      } else {
        const at = item.kind === 'find' ? item.z : fitting(item.pattern)[1];
        fireEvent.click(cell(right ? at : at + 1));
      }
      press('Athuga');
    },
    next: () =>
      fireEvent.click(
        ui.queryByRole('button', { name: 'Næsta' }) ??
          ui.getByRole('button', { name: 'Sjá niðurstöður' })
      ),
  };
}

function open(extras = false) {
  const onComplete = vi.fn();
  const { container } = render(
    <BlokkirScreen onComplete={onComplete} onBack={vi.fn()} exceptionsAsExtras={extras} />
  );
  return { ...tools(container), onComplete };
}

describe('the walk', () => {
  it('goes on only when the first and last square of all four blocks are found', () => {
    const game = open();
    expect(game.container.querySelector('[data-walk-card]')!.textContent).toContain('Vetni (H)');
    expect(game.key('s')).toBe('shve breitt?');
    expect(game.key('f')).toBe('fófundið');
    for (const symbol of EDGES) {
      expect(game.ui.queryByRole('button', { name: 'Áfram' })).toBeNull();
      fireEvent.click(game.cell(z(symbol)));
    }
    expect(['s', 'p', 'd', 'f'].map(game.key)).toEqual([
      's2 reitir',
      'p6 reitir',
      'd10 reitir',
      'f14 reitir',
    ]);
    game.press('Áfram');
    expect(game.container.textContent).toContain(RULE.heading);
  });

  it('can be walked with the arrows alone, and says where the last electron went', () => {
    const game = open();
    const card = () => game.container.querySelector('[data-walk-card]')!.textContent;
    for (let i = 0; i < 25; i++) game.press('Frumefnið á eftir');
    expect(card()).toContain('Járn (Fe), sætistala 26');
    expect(card()).toContain('Síðasta rafeindin fór í 3d.');
    for (let i = 0; i < 3; i++) game.press('Frumefnið á eftir');
    expect(card()).toContain('Undantekning: reglan gæfi [Ar] 4s² 3d⁹');
  });
});

describe('the practice', () => {
  it('counts ten right answers and reports them once', () => {
    const game = open();
    game.toPractice();
    for (const item of BLOKKIR_ITEMS) {
      expect(game.ui.queryByText('Undantekning')).toBeNull();
      game.answer(item);
      expect(game.verdict()).toContain('Rétt!');
      if (item.note) expect(game.verdict()).toContain(item.note.slice(0, 30));
      game.next();
    }
    expect(game.container.textContent).toContain('10 af 10 rétt');
    expect(game.onComplete).toHaveBeenCalledTimes(1);
    expect(game.onComplete).toHaveBeenCalledWith(10, 10);
  });

  it('keeps the answer back after a first wrong try, counts a right second, prints it after two', () => {
    const game = open();
    game.toPractice();
    BLOKKIR_ITEMS.forEach((item, i) => {
      game.answer(item, false);
      expect(game.verdict()).toContain('Rangt');
      expect(game.verdict()).not.toContain('Rétt svar');
      expect(game.container.querySelector('[data-exception-mark]')).toBeNull();
      game.press('Reyna aftur');
      const second = i % 2 === 0;
      game.answer(item, second);
      expect(game.verdict()).toContain(second ? 'Rétt!' : 'Rétt svar: ');
      expect(game.ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
      game.next();
    });
    expect(game.onComplete).toHaveBeenCalledWith(5, 10);
  });

  it('asks again for text it cannot read, or for the noble gas, and uses no try', () => {
    const game = open();
    game.toPractice();
    game.type('sirkon');
    game.press('Athuga');
    expect(game.ui.getByRole('alert').textContent).toContain('ekki hægt að lesa sem');
    game.type('5s2 4d2');
    game.press('Athuga');
    expect(game.ui.getByRole('alert').textContent).toContain('Veldu eðalgasið');
    expect(game.verdict()).toBe('');
    game.pickGas('Kr');
    expect(game.ui.queryByRole('alert')).toBeNull();
    fireEvent.keyDown(game.ui.getByRole('textbox'), { key: 'Enter' });
    expect(game.verdict()).toContain('Rétt!');
  });

  it('drops an Enter right after `Reyna aftur`, which puts focus in the field', () => {
    const game = open();
    game.toPractice();
    game.answer(BLOKKIR_ITEMS[0], false);
    // From here the clock stands still but for the steps below.
    let now = performance.now();
    vi.mocked(performance.now).mockImplementation(() => now);
    game.press('Reyna aftur');
    now += 100;
    fireEvent.keyDown(game.ui.getByRole('textbox'), { key: 'Enter' });
    expect(game.verdict()).toBe('');
    now += 1000;
    fireEvent.keyDown(game.ui.getByRole('textbox'), { key: 'Enter' });
    expect(game.verdict()).toContain('Rétt svar');
  });

  it('rings the pick, not the answer, until the answer is out, and then paints the way', () => {
    const game = open();
    game.toPractice();
    for (const item of BLOKKIR_ITEMS.slice(0, 3)) {
      game.answer(item);
      game.next();
    }
    game.answer(BLOKKIR_ITEMS[3], false);
    expect(game.cell(51).className).not.toMatch(/ring-sky|bg-teal/);
    expect(game.cell(52).className).toContain('ring-kvenno-orange');
    game.press('Reyna aftur');
    game.press('Athuga');
    expect(game.cell(51).className).toContain('ring-sky-600');
    expect(game.cell(37).className).toContain('bg-violet-200');
  });

  it('accepts every element that fits a pattern', () => {
    const at = BLOKKIR_ITEMS.findIndex((i) => i.kind === 'pattern');
    const pattern = BLOKKIR_ITEMS[at] as Extract<BlokkirItem, { kind: 'pattern' }>;
    for (const fits of fitting(pattern.pattern)) {
      const game = open();
      game.toPractice();
      for (const item of BLOKKIR_ITEMS.slice(0, at)) {
        game.answer(item);
        game.next();
      }
      fireEvent.click(game.cell(fits));
      game.press('Athuga');
      expect(game.verdict()).toContain('Rétt!');
      cleanup();
    }
  });
});

describe('opened from the Year 1 list', () => {
  const regular = BLOKKIR_ITEMS.slice(0, 8);
  const exceptions = BLOKKIR_ITEMS.slice(8);

  it('counts the eight that follow the rule, and offers the two others after the result', () => {
    const game = open(true);
    for (const symbol of EDGES) fireEvent.click(game.cell(z(symbol)));
    game.press('Áfram');
    expect(game.container.textContent).not.toContain(EXCEPTION.text);
    game.press('Byrja');
    for (const item of regular) {
      game.answer(item);
      expect(game.container.querySelector('[data-extra-mark]')).toBeNull();
      game.next();
    }
    expect(game.container.textContent).toContain('8 af 8 rétt');
    game.press(new RegExp(EXTRAS_OPEN));
    expect(game.container.textContent).toContain(EXCEPTION.heading);
    expect(game.container.textContent).toContain(EXTRA_LABEL);
    game.press('Byrja');
    for (const item of exceptions) {
      expect(game.container.querySelector('[data-extra-mark]')?.textContent).toBe(EXTRA_LABEL);
      game.answer(item, false);
      game.next();
    }
    expect(game.container.textContent).toContain('8 af 8 rétt');
    expect(game.onComplete.mock.calls.every(([c, t]) => c === 8 && t === 8)).toBe(true);
  });

  it('is what ?ar=1 opens, and the menu keeps its best count', () => {
    window.history.replaceState({}, '', '/efnafraedi/2-ar/games/rafeindabygging.html?ar=1');
    const { container } = render(<App />);
    const game = tools(container);
    const card = () => container.querySelector('[data-level-card="blokkir"]') as HTMLElement;
    expect(card().textContent).toContain(BLOKKIR_TITLE);
    fireEvent.click(card());
    game.toPractice();
    for (const item of regular) {
      game.answer(item);
      game.next();
    }
    game.press(/Til baka/);
    expect(card().textContent).toContain('8 af 8 rétt');
    // A practice, not a level.
    expect(container.textContent).toContain('0 af 3 hlutum lokið');
  });
});
