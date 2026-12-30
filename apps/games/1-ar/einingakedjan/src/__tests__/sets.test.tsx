import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { ExploreScreen } from '../components/ExploreScreen';
import { SETS } from '../data/problems';
import { leaveFor, TITRATION_GAME_HREF } from '../leave';
import { clockPastNextGuard } from './next-guard-clock';

// jsdom does not navigate, so the way out of the game is a stand-in here.
vi.mock('../leave', async (original) => ({
  ...(await original<typeof import('../leave')>()),
  leaveFor: vi.fn(),
}));

/**
 * The menu and what each of its cards opens (`docs/game-ux-standard.md`).
 *
 * The game's problems come in sets that follow the spring course: parts 2 and 3
 * for the weeks on stoichiometry, a set with solutions for after molarity, and
 * a titration set that no first-year card opens. These tests hold the menu to
 * the sets, Kanna to its three things to try, and the set with solutions to
 * the page that teaches molarity before it asks for it.
 */

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  vi.mocked(leaveFor).mockClear();
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
});

afterEach(() => {
  cleanup();
  window.history.replaceState({}, '', '/');
});

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const tapCard = (labelPart: string) =>
  fireEvent.click(
    screen.getAllByRole('button').find((b) => b.getAttribute('aria-label')?.includes(labelPart))!
  );
const card = (id: string) => document.querySelector<HTMLElement>(`[data-phase-card="${id}"]`)!;
const heading = () => screen.getByRole('heading', { level: 1 }).textContent;

describe('the menu', () => {
  it('offers the phases in order, the map before part 2 and the answers after part 3, and no titration', () => {
    render(<App />);
    const cards = Array.from(document.querySelectorAll('[data-phase-card]'));
    expect(cards.map((c) => c.getAttribute('data-phase-card'))).toEqual([
      'kanna',
      'skilja',
      'leidakort',
      'aefa',
      'beita',
      'stenst',
      'lausnir',
    ]);
    expect(card('lausnir').textContent).toContain('Æfing');
    expect(card('lausnir').textContent).toContain('Keðjur með mólstyrk');
    // Titration is taught in the third year: nothing on this menu names it.
    expect(document.body.textContent).not.toMatch(/títr/i);
  });

  it('says how many problems a set holds, from the set', () => {
    render(<App />);
    expect(SETS.aefa).toHaveLength(4);
    expect(SETS.beita).toHaveLength(4);
    expect(SETS.lausnir).toHaveLength(5);
    expect(card('aefa').textContent).toContain('Fjögur dæmi');
    expect(card('beita').textContent).toContain('Fjögur dæmi');
    expect(card('lausnir').textContent).toContain('Fimm dæmi');
  });

  it('marks what is done with Lokið, and nothing else', () => {
    localStorage.setItem(
      'einingakedjan-progress',
      JSON.stringify({ completed: ['kanna', 'aefa'] })
    );
    render(<App />);
    expect(card('kanna').textContent).toContain('✓ Lokið');
    expect(card('aefa').textContent).toContain('✓ Lokið');
    for (const id of ['skilja', 'leidakort', 'beita', 'stenst', 'lausnir']) {
      expect(card(id).textContent, id).not.toContain('Lokið');
    }
    expect(document.body.textContent).not.toMatch(/\d af \d rétt/);
  });

  it('keeps the site header on the menu and off every section', () => {
    render(<App />);
    expect(document.querySelector('header')).not.toBeNull();
    for (const id of ['kanna', 'skilja', 'leidakort', 'aefa', 'beita', 'stenst', 'lausnir']) {
      fireEvent.click(card(id));
      expect(document.querySelector('header'), id).toBeNull();
      // One bar, and so one way back.
      expect(screen.getAllByRole('button', { name: '← Til baka' }), id).toHaveLength(1);
      press('← Til baka');
    }
    expect(document.querySelector('header')).not.toBeNull();
  });
});

describe('the titration set', () => {
  it('opens at its address', () => {
    window.history.replaceState({}, '', '/?sett=titrun');
    render(<App />);

    expect(heading()).toBe('Keðjur í títrun');
    expect(screen.getByText(`1/${SETS.titrun.length}`)).toBeTruthy();
    expect(document.querySelector('[data-item-start]')?.textContent).toContain('Títrun');
  });

  // Only pH Títrun links to the set, so that is where its way back leads, and
  // not to a first-year menu the student never saw (Siggi, 2026-12-24).
  it('leads back to pH Títrun, by the bar and by Escape, and never to the first-year menu', () => {
    window.history.replaceState({}, '', '/?sett=titrun');
    render(<App />);

    press('← Til baka');
    expect(vi.mocked(leaveFor).mock.calls).toEqual([[TITRATION_GAME_HREF]]);
    // The set stays on screen while the browser leaves: no menu of this game opens.
    expect(heading()).toBe('Keðjur í títrun');
    expect(document.querySelectorAll('[data-phase-card]')).toHaveLength(0);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(vi.mocked(leaveFor).mock.calls).toEqual([[TITRATION_GAME_HREF], [TITRATION_GAME_HREF]]);
  });

  it('names an address that the build emits a game at', () => {
    const [, year, slug] = /^\/efnafraedi\/([^/]+)\/games\/([^/.]+)\.html$/.exec(
      TITRATION_GAME_HREF
    )!;
    const build = readFileSync(
      join(__dirname, '../../../../../../scripts/build-games.mjs'),
      'utf8'
    );
    expect(build).toContain(`['${year}', '${slug}', '${slug}']`);
  });

  it('leaves the other sets with their way back to this menu', () => {
    render(<App />);
    fireEvent.click(card('aefa'));
    press('← Til baka');
    expect(vi.mocked(leaveFor)).not.toHaveBeenCalled();
    expect(document.querySelectorAll('[data-phase-card]')).toHaveLength(7);
  });

  it('does not open at any other address', () => {
    window.history.replaceState({}, '', '/?sett=annad');
    render(<App />);
    expect(document.querySelectorAll('[data-phase-card]')).toHaveLength(7);
  });
});

describe('Kanna', () => {
  const tried = () =>
    Array.from(document.querySelectorAll('[data-tried]')).map(
      (li) => li.getAttribute('data-tried') === 'true'
    );

  it('shows what is left to try where the button will stand, and Áfram once all three are tried', () => {
    const onComplete = vi.fn();
    render(<ExploreScreen onComplete={onComplete} onBack={() => {}} />);
    expect(screen.getByRole('status').textContent).toBe('Prófaðu þetta þrennt (0/3)');
    expect(screen.queryByRole('button', { name: 'Áfram' })).toBeNull();

    // 1: the molar mass of magnesium, then turned over.
    tapCard(': 24,31 g Mg');
    expect(tried()).toEqual([false, false, false]);
    press('Snúa við hlutfalli númer 1');
    expect(tried()).toEqual([true, false, false]);
    expect(screen.getByRole('status').textContent).toBe('Prófaðu þetta þrennt (1/3)');

    // 2: the molar mass of MgO straight onto grams of magnesium.
    press('Hreinsa keðjuna');
    tapCard(': 40,30 g MgO');
    expect(tried()).toEqual([true, true, false]);

    // 3: two ratios in a row.
    tapCard(': 24,31 g Mg');
    expect(tried()).toEqual([true, true, true]);
    expect(screen.queryByRole('status')).toBeNull();

    press('Áfram');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('names the rule only once all three are tried', () => {
    render(<ExploreScreen onComplete={() => {}} onBack={() => {}} />);
    const rule = () => document.querySelector('[data-info-box="remember"]');
    tapCard(': 40,30 g MgO');
    tapCard(': 24,31 g Mg');
    expect(rule()).toBeNull();
    press('Snúa við hlutfalli númer 2');
    expect(rule()?.textContent).toContain('sömu einingu af sama efni');
  });

  it('says to turn a card over only where that would help', () => {
    render(<ExploreScreen onComplete={() => {}} onBack={() => {}} />);
    tapCard(': 24,31 g Mg');
    expect(document.body.textContent).toContain('Prófaðu að snúa spjaldinu við.');
    press('Snúa við hlutfalli númer 1');
    expect(document.body.textContent).toContain('útkoman er eining sem hefur merkingu');
    press('Hreinsa keðjuna');
    tapCard(': 40,30 g MgO');
    expect(document.body.textContent).not.toContain('Prófaðu að snúa spjaldinu við.');
    expect(document.body.textContent).toContain('þótt spjaldinu sé snúið við');
  });

  it('keeps a tick once it is earned, and says it to a screen reader', () => {
    render(<ExploreScreen onComplete={() => {}} onBack={() => {}} />);
    tapCard(': 24,31 g Mg');
    tapCard(': 40,30 g MgO');
    press('Hreinsa keðjuna');

    expect(tried()).toEqual([false, false, true]);
    const done = document.querySelectorAll('[data-tried="true"]')[0];
    expect(done.textContent).toContain('Búið: ');
  });

  it('counts a turn only of the card the suggestion names', () => {
    render(<ExploreScreen onComplete={() => {}} onBack={() => {}} />);
    tapCard(': 40,30 g MgO');
    press('Snúa við hlutfalli númer 1');
    // Turning MgO's molar mass is the second suggestion's card, not the first's.
    expect(tried()).toEqual([false, true, false]);
  });

  it('grades nothing', () => {
    render(<ExploreScreen onComplete={() => {}} onBack={() => {}} />);
    tapCard(': 40,30 g MgO');
    expect(screen.queryByRole('group', { name: 'Niðurstaða' })).toBeNull();
    expect(document.body.textContent).not.toMatch(/Rétt!|Rangt/);
    expect(screen.queryByRole('button', { name: 'Athuga' })).toBeNull();
  });
});

describe('1. Hlutfall sem brot', () => {
  it('teaches the two ratios parts 2 and 3 use, and goes on to the map', () => {
    render(<App />);
    fireEvent.click(card('skilja'));

    expect(heading()).toBe('1. Hlutfall sem brot');
    expect(screen.getByRole('group', { name: 'Mólmassi' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Eðlismassi' })).toBeTruthy();
    // Molarity is taught where it is first needed, on the page of its own set.
    expect(screen.queryByRole('group', { name: 'Mólstyrkur' })).toBeNull();

    press('Áfram');
    expect(heading()).toBe('Flæðiritið');
  });
});

describe('the set with solutions', () => {
  it('opens on the page that teaches molarity, and Byrja brings its first problem', () => {
    render(<App />);
    fireEvent.click(card('lausnir'));

    expect(heading()).toBe('Keðjur með mólstyrk');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      'Mólstyrkur er líka hlutfall'
    );
    const lesson = screen.getByRole('group', { name: 'Mólstyrkur' });
    expect(within(lesson).getByRole('button').textContent).toContain('Snúa hlutfallinu við');
    // Teach before test: no problem yet, and nothing to check.
    expect(document.querySelector('[data-item-start]')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Athuga' })).toBeNull();

    press('Byrja');
    expect(heading()).toBe('Keðjur með mólstyrk');
    expect(screen.getByText(`1/${SETS.lausnir.length}`)).toBeTruthy();
    expect(document.querySelector('[data-item-start]')?.textContent).toContain(
      '250 mL af 0,100 M NaOH-lausn'
    );
    // Its chains are run at once: the prediction belongs to part 2.
    tapCard('1000 mL');
    press('Athuga');
    expect(screen.queryByText(/Hvaða eining stendur eftir/)).toBeNull();
  });
});
