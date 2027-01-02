/**
 * Ediksýrutilraunin on the game's menu.
 *
 * The lab is the class's Tilraun 4 and uses what the three levels teach, so its card
 * stands last, marked `Tilraun`. It keeps its own best run beside the levels', and it is
 * no level: finishing it completes none of the three. A student who leaves it comes back
 * to its own card. `ediksyrubekkur-screen.test.tsx` plays the lab itself.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { EDIKSYRUBEKKUR_TITLE, STEPS } from '../data/ediksyrubekkur';
import { stubBrowser } from './play';
import {
  COUNT,
  forward,
  item,
  LAST,
  ORDER,
  pick,
  playFrom,
  playTo,
  press,
  settle,
  wrongOf,
} from './playLab';

const STORAGE_KEY = 'ph-titration-progress';

beforeAll(stubBrowser);
beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

const card = () => document.querySelector<HTMLElement>('[data-level-card="tilraun"]');
const levelCard = (level: number) =>
  document.querySelector<HTMLElement>(`[data-level-card="level${level}"]`);
const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
const text = () => document.body.textContent ?? '';

/** The menu's lab card, pressed, and the screens swapped. */
function openLab(): void {
  settle();
  fireEvent.click(card()!);
  settle();
}
/** From the result screen back to the menu. */
function toMenu(): void {
  press('Til baka í valmynd');
  settle();
}
/** The run with its last question wrong at both tries. */
function playOneWrong(): void {
  playTo(LAST);
  const [first, second] = wrongOf(item(LAST));
  pick(first.text);
  press('Athuga');
  press('Reyna aftur');
  pick(second.text);
  press('Athuga');
  forward(LAST);
}

describe('Ediksýrutilraunin on the menu', () => {
  it('stands last, after the levels and the link to the chains, marked as the class’s lab', () => {
    render(<App />);
    const cards = [...document.querySelectorAll('[data-level-card]')].map((el) =>
      el.getAttribute('data-level-card')
    );
    expect(cards).toEqual(['ferill', 'level1', 'level2', 'level3', 'blad', 'tilraun']);
    const chains = document.querySelector('[data-chain-practice]')!;
    expect(chains.compareDocumentPosition(card()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    expect(card()!.textContent).toContain('Tilraun');
    expect(card()!.textContent).toContain(EDIKSYRUBEKKUR_TITLE);
    // The worksheet's own title, so the class knows which lab it is.
    expect(card()!.textContent).toContain('Títrun ediksýru með NaOH');
    expect(card()!.textContent).toContain('Æfðu þig fyrir tilraunina');
    expect(card()!.textContent).not.toContain('rétt');
    expect(card()!.textContent).not.toContain('Lokið');
    // Nothing is done yet, so there is nothing to start over.
    expect(text()).not.toContain('stigum lokið');
    expect(screen.queryByRole('button', { name: 'Endurstilla' })).toBeNull();
  });

  it('opens the lab at its first step and leads back to its own card', () => {
    render(<App />);
    openLab();
    expect(card()).toBeNull();
    expect(screen.getByRole('heading', { name: EDIKSYRUBEKKUR_TITLE })).toBeTruthy();
    expect(screen.getByText(`1/${STEPS}`)).toBeTruthy();
    expect(screen.getByText(item('naoh').prompt)).toBeTruthy();
    // The lab opens with its own bar: the game's header went with the menu.
    expect(document.querySelector('header')).toBeNull();

    press(/Til baka/);
    settle();
    expect(card()).not.toBeNull();
    // The lab is no level: focus comes back to its card, not to the next level.
    expect(document.activeElement).toBe(card());
    // A run left before its result records nothing.
    expect(card()!.textContent).not.toContain('rétt');
    expect(saved().tilraunTotal).toBeUndefined();
    expect(text()).not.toContain('stigum lokið');
  });

  it('keeps the run’s count on its card, and completes no level', () => {
    render(<App />);
    openLab();
    playFrom(ORDER[0]);
    expect(saved().tilraunCorrect).toBe(COUNT);
    expect(saved().tilraunTotal).toBe(COUNT);
    toMenu();

    expect(card()!.textContent).toContain(`${COUNT} af ${COUNT} rétt`);
    expect(document.activeElement).toBe(card());
    for (const level of [1, 2, 3]) {
      expect(levelCard(level)!.textContent, `level ${level}`).not.toMatch(/\d af \d+ rétt/);
      expect(levelCard(level)!.textContent, `level ${level}`).not.toContain('Lokið');
    }
    expect(saved().level1Completed).toBe(false);
    expect(saved().level2Completed).toBe(false);
    expect(saved().level3Completed).toBe(false);
    // The line counts levels, and it is there so the lab's result can be cleared.
    expect(text()).toContain('Framvinda: 0 af 3 hlutum lokið');
    expect(screen.getByRole('button', { name: 'Endurstilla' })).toBeTruthy();
  });

  it('keeps the best run when a later one is worse, and takes a better one', () => {
    render(<App />);
    openLab();
    playOneWrong();
    toMenu();
    expect(card()!.textContent).toContain(`${COUNT - 1} af ${COUNT} rétt`);

    // A better run replaces it.
    openLab();
    playFrom(ORDER[0]);
    toMenu();
    expect(card()!.textContent).toContain(`${COUNT} af ${COUNT} rétt`);

    // A worse one does not.
    openLab();
    playOneWrong();
    toMenu();
    expect(card()!.textContent).toContain(`${COUNT} af ${COUNT} rétt`);
    expect(saved().tilraunCorrect).toBe(COUNT);
  });

  it('counts a second run played from the result screen', () => {
    render(<App />);
    openLab();
    playOneWrong();
    expect(saved().tilraunCorrect).toBe(COUNT - 1);
    press('Æfa aftur');
    playFrom(ORDER[0]);
    expect(saved().tilraunCorrect).toBe(COUNT);
    toMenu();
    expect(card()!.textContent).toContain(`${COUNT} af ${COUNT} rétt`);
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
    expect(saved().tilraunTotal).toBeUndefined();
    // Nothing is left to reset, so the line is gone.
    expect(text()).not.toContain('stigum lokið');
    expect(screen.queryByRole('button', { name: 'Endurstilla' })).toBeNull();
  });

  it('leaves the levels’ own saved results alone', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        level1Completed: true,
        level1Correct: 5,
        level1Total: 7,
        level2Completed: false,
        level3Completed: false,
      })
    );
    render(<App />);
    expect(text()).toContain('Framvinda: 1 af 3 hlutum lokið');
    expect(card()!.textContent).not.toContain('rétt');

    openLab();
    playFrom(ORDER[0]);
    toMenu();
    expect(levelCard(1)!.textContent).toContain('5 af 7 rétt');
    expect(card()!.textContent).toContain(`${COUNT} af ${COUNT} rétt`);
    expect(text()).toContain('Framvinda: 1 af 3 hlutum lokið');
    expect(saved().level1Correct).toBe(5);
    expect(saved().level1Total).toBe(7);
    // Back from the lab the student stands at its card, though a level is still to do.
    expect(document.activeElement).toBe(card());
  });

  it('shows a result saved before the lab had its count as it was saved', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        level1Completed: false,
        level2Completed: false,
        level3Completed: false,
        tilraunCorrect: 7,
        tilraunTotal: COUNT,
      })
    );
    render(<App />);
    expect(card()!.textContent).toContain(`7 af ${COUNT} rétt`);
    expect(text()).toContain('Framvinda: 0 af 3 hlutum lokið');
  });
});
