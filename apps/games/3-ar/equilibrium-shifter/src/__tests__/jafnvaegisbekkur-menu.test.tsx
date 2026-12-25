/**
 * Jafnvægistilraunin on the game's menu.
 *
 * The lab is the class's demonstration and opens the game (Siggi, 2026-12-24): its
 * card stands first, marked `Tilraun`. It keeps its own best run, apart from
 * Æfingahamur's, and a finished lab is no practice of the modes, so it opens no
 * Keppnishamur. `jafnvaegisbekkur-screen.test.tsx` plays the lab itself.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from '../App';
import { JAFNVAEGISBEKKUR_TITLE, STEPS } from '../data/jafnvaegisbekkur';
import { advance, playSetup, savedProblems, STORAGE_KEY } from './play';
import {
  COUNT,
  forward,
  item,
  ORDER,
  pick,
  playFrom,
  playTo,
  press,
  settle,
  wrongOf,
} from './playLab';

const LAB_KEY = 'equilibrium-shifter-tilraun';

playSetup();

const card = () => document.querySelector<HTMLElement>('[data-menu-card="jafnvaegisbekkur"]');
const savedLab = () => JSON.parse(localStorage.getItem(LAB_KEY) ?? '{}');

/** The menu's lab card, pressed, and the screens swapped. */
function openLab(): void {
  press(new RegExp(JAFNVAEGISBEKKUR_TITLE));
  advance(300);
}
/** From the result screen back to the menu. */
function toMenu(): void {
  press('Til baka í valmynd');
  advance(300);
  settle();
}

describe('Jafnvægistilraunin on the menu', () => {
  it('stands first, marked as the class’s lab, with no result yet', () => {
    render(<App />);
    const cards = [...document.querySelectorAll('button')].filter((button) =>
      /Æfingahamur|Jafnvægistilraunin/.test(button.textContent ?? '')
    );
    expect(cards).toHaveLength(2);
    expect(cards[0]).toBe(card());
    expect(card()!.textContent).toContain('Tilraun');
    expect(card()!.textContent).toContain(JAFNVAEGISBEKKUR_TITLE);
    expect(card()!.textContent).toContain('Jafnvægi í efnahvörfum');
    expect(card()!.textContent).not.toContain('rétt');
    expect(card()!.textContent).not.toContain('Lokið');
  });

  it('opens the lab at its first step and leads back to the menu', () => {
    render(<App />);
    openLab();
    expect(card()).toBeNull();
    expect(screen.getByRole('heading', { name: JAFNVAEGISBEKKUR_TITLE })).toBeTruthy();
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(item('kscn').prompt)).toBeTruthy();

    press(/Til baka/);
    advance(300);
    expect(card()).not.toBeNull();
    // A run left before its result records nothing.
    expect(card()!.textContent).not.toContain('rétt');
    expect(savedLab()).toEqual({});
  });

  it('keeps the run’s count on its card', () => {
    render(<App />);
    openLab();
    playFrom(ORDER[0]);
    expect(savedLab()).toEqual({ correct: COUNT, total: COUNT });
    toMenu();
    expect(card()!.textContent).toContain(`${COUNT} af ${COUNT} rétt`);
  });

  it('keeps the best run when a later one is worse, and takes a better one', () => {
    render(<App />);
    // First run: the last question wrong.
    openLab();
    playTo('vermi');
    pick(wrongOf(item('vermi'))[0].text);
    press('Athuga');
    forward('vermi');
    toMenu();
    expect(card()!.textContent).toContain(`${COUNT - 1} af ${COUNT} rétt`);

    // A better run replaces it.
    openLab();
    playFrom(ORDER[0]);
    toMenu();
    expect(card()!.textContent).toContain(`${COUNT} af ${COUNT} rétt`);

    // A worse one does not.
    openLab();
    playTo('vermi');
    pick(wrongOf(item('vermi'))[0].text);
    press('Athuga');
    forward('vermi');
    toMenu();
    expect(card()!.textContent).toContain(`${COUNT} af ${COUNT} rétt`);
    expect(savedLab()).toEqual({ correct: COUNT, total: COUNT });
  });

  it('opens no Keppnishamur: a finished lab is not a finished problem of the modes', () => {
    render(<App />);
    openLab();
    playFrom(ORDER[0]);
    toMenu();
    expect(savedProblems()).toBe(0);
    const start = screen.getByRole('button', { name: 'Byrja Keppnishamur' }) as HTMLButtonElement;
    expect(start.disabled).toBe(true);
    expect(document.body.textContent).toContain('(5 eftir)');
    expect(document.body.textContent).toContain('Verkefni kláruð: 0');
  });

  it('clears the lab’s result with the menu’s reset', () => {
    render(<App />);
    openLab();
    playFrom(ORDER[0]);
    toMenu();
    expect(card()!.textContent).toContain(`${COUNT} af ${COUNT} rétt`);

    press('Endurstilla');
    press('Já, endurstilla');
    expect(card()!.textContent).not.toContain('rétt');
    expect(savedLab()).toEqual({});
    // Nothing is left to reset, so the line is gone.
    expect(screen.queryByRole('button', { name: 'Endurstilla' })).toBeNull();
  });

  it('shows a run saved under another count as finished', () => {
    localStorage.setItem(LAB_KEY, JSON.stringify({ correct: 5, total: COUNT + 1 }));
    render(<App />);
    expect(card()!.textContent).toContain('Lokið');
    expect(card()!.textContent).not.toContain('5 af');
  });

  it('leaves the modes’ own saved progress alone', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        currentLevel: 0,
        problemsCompleted: 3,
        lastPlayedDate: '2026-01-01T00:00:00.000Z',
        totalTimeSpent: 0,
        levelProgress: {},
      })
    );
    render(<App />);
    openLab();
    playFrom(ORDER[0]);
    toMenu();
    expect(savedProblems()).toBe(3);
    expect(document.body.textContent).toContain('(2 eftir)');
  });
});
