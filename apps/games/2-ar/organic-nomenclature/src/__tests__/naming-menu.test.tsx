// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from '../App';
import {
  ACIDS_RIGHT_NAME,
  ALCOHOLS_RIGHT_NAME,
  BENZENE_RIGHT_NAME,
  BONDS_RIGHT_NAME,
  GROUPS_RIGHT_NAME,
  RINGS_RIGHT_NAME,
} from '../components/NamePracticeScreen';
import { PRACTICES, type PracticeId } from '../data/naming-practice';
import {
  finish,
  markParent,
  numberIt,
  pickName,
  predict,
  press,
  setUpNamePlay,
  solutions,
} from './name-play';

/**
 * The naming practices in the game's menu: one practice card each, beside the level it
 * exercises (Siggi, 2026-12-24). The hydrocarbon practices follow Stig 2 and Lengsta
 * keðjan, and the two on the families follow Stig 3.
 * A card opens a section screen with no game header, keeps its own best run where the
 * levels keep theirs, and is where `Til baka` returns to.
 */

setUpNamePlay();

const STORAGE_KEY = 'organic-nomenclature-progress';
const RIGHT: Record<PracticeId, string> = {
  groups: GROUPS_RIGHT_NAME,
  rings: RINGS_RIGHT_NAME,
  bonds: BONDS_RIGHT_NAME,
  benzene: BENZENE_RIGHT_NAME,
  alcohols: ALCOHOLS_RIGHT_NAME,
  acids: ACIDS_RIGHT_NAME,
};
const IDS: PracticeId[] = ['groups', 'rings', 'bonds', 'benzene', 'alcohols', 'acids'];

const card = (id: PracticeId) => document.querySelector<HTMLElement>(`[data-level-card="${id}"]`)!;
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
const cards = () =>
  [...document.querySelectorAll('[data-level-card]')].map((each) =>
    each.getAttribute('data-level-card')
  );

/** Opens a practice from the menu and answers its prediction. */
function openPractice(id: PracticeId) {
  press(new RegExp(PRACTICES[id].title));
  predict(RIGHT[id]);
  return solutions(id);
}

describe('the cards', () => {
  it('stand beside the level they exercise, in the order the booklet teaches', () => {
    render(<App />);
    expect(cards()).toEqual([
      'level1',
      'level2',
      'build',
      'chain',
      'groups',
      'rings',
      'bonds',
      'benzene',
      'level3',
      'alcohols',
      'acids',
    ]);
  });

  it.each(IDS)('%s: a practice card with its title, and no result before a run', (id) => {
    render(<App />);
    expect(card(id).tagName).toBe('BUTTON');
    expect(card(id).textContent).toContain('Æfing');
    expect(card(id).textContent).toContain(PRACTICES[id].title);
    expect(card(id).textContent).not.toMatch(/af \d+ rétt/);
    // Everything here is taught in the IUPAC week, so no card says it goes beyond the course.
    expect(card(id).textContent).not.toContain('Ítarefni');
  });

  it.each(IDS)('%s: opens a section screen with its own bar and no game header', (id) => {
    render(<App />);
    press(new RegExp(PRACTICES[id].title));
    expect(screen.getByRole('heading', { level: 1, name: PRACTICES[id].title })).toBeTruthy();
    expect(screen.getByLabelText('1 af 7')).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Fleiri leikir/ })).toBeNull();
    expect(document.querySelector('[data-level-card]')).toBeNull();
  });

  it.each(IDS)('%s: is where Til baka returns to', async (id) => {
    render(<App />);
    press(new RegExp(PRACTICES[id].title));
    press(/Til baka/);
    await waitFor(() => expect(document.activeElement?.getAttribute('data-level-card')).toBe(id));
  });
});

describe('the result of a run', () => {
  it.each(IDS)('%s: is kept under its own name, and shown on its card alone', (id) => {
    render(<App />);
    const run = openPractice(id);
    finish(run);
    expect(stored().naming).toEqual({ [id]: { correct: 6, total: 6 } });
    press('Til baka í valmynd');
    expect(card(id).textContent).toContain('6 af 6 rétt');
    const other = IDS.find((each) => each !== id)!;
    expect(card(other).textContent).not.toMatch(/af \d+ rétt/);
    expect(card('chain' as PracticeId).textContent).not.toMatch(/af \d+ rétt/);
  });

  it('keeps both practices` results side by side', () => {
    render(<App />);
    finish(openPractice('groups'));
    press('Til baka í valmynd');
    const rings = openPractice('rings');
    // The first ring's name is given a number it does not need, twice: not counted.
    markParent(rings[0]);
    pickName(rings[0], { 0: '1' });
    press('Reyna aftur');
    press('Athuga');
    press('Næsta');
    finish(rings, 1);
    expect(stored().naming).toEqual({
      groups: { correct: 6, total: 6 },
      rings: { correct: 5, total: 6 },
    });
    press('Til baka í valmynd');
    expect(card('groups').textContent).toContain('6 af 6 rétt');
    expect(card('rings').textContent).toContain('5 af 6 rétt');
  });

  it('does not finish a level or touch Lengsta keðjan`s result', () => {
    render(<App />);
    finish(openPractice('groups'));
    press('Til baka í valmynd');
    expect(stored().level1Completed).toBe(false);
    expect(stored().chainCorrect ?? 0).toBe(0);
    expect(screen.queryByText('Til hamingju!')).toBeNull();
  });

  it('is not lowered by a worse run after it', () => {
    render(<App />);
    const run = openPractice('groups');
    finish(run);
    press('Æfa aftur');
    // The second run numbers the first chain from the wrong end.
    markParent(run[0]);
    numberIt(run[0], run[0].wrongTaps!);
    press('Reyna aftur');
    numberIt(run[0]);
    pickName(run[0]);
    press('Næsta');
    finish(run, 1);
    expect(screen.getByText('5 af 6 rétt')).toBeTruthy();
    expect(stored().naming.groups).toEqual({ correct: 6, total: 6 });
  });

  it('is raised by a better run', () => {
    render(<App />);
    const run = openPractice('groups');
    markParent(run[0]);
    numberIt(run[0], run[0].wrongTaps!);
    press('Reyna aftur');
    numberIt(run[0]);
    pickName(run[0]);
    press('Næsta');
    finish(run, 1);
    expect(stored().naming.groups).toEqual({ correct: 5, total: 6 });
    press('Æfa aftur');
    finish(run);
    expect(stored().naming.groups).toEqual({ correct: 6, total: 6 });
  });

  it('counts as progress, so the menu offers to start over, and starting over clears it', () => {
    render(<App />);
    // Nothing is played yet: the menu has nothing to start over from.
    expect(screen.queryByRole('button', { name: 'Endurstilla' })).toBeNull();
    finish(openPractice('rings'));
    press('Til baka í valmynd');
    expect(screen.getByText('0 af 3 stigum lokið')).toBeTruthy();
    press('Endurstilla');
    press(/^Já/);
    expect(card('rings').textContent).not.toMatch(/af \d+ rétt/);
    expect(stored().naming ?? {}).toEqual({});
    expect(screen.queryByRole('button', { name: 'Endurstilla' })).toBeNull();
  });
});
