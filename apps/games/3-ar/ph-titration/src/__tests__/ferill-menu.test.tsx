/**
 * Teiknaðu ferilinn on the game's menu.
 *
 * The practice asks for a sketch of a titration curve before one is seen, so its card
 * stands first, before Nærmynd and the levels, which all show the curve. It keeps its own
 * best run and is no level. The practice is stood in for here;
 * `ferill-screen.test.tsx` plays it.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { FERILL_CARD, FERILL_TITLE, ITEMS } from '../data/ferill';
import { stubBrowser } from './play';
import { press, settle } from './playLab';

// Hoisted, because vi.mock factories run before the module body.
const { counts, practice } = vi.hoisted(() => {
  /** What the stand-in practice reports next. */
  const counts = { next: 0 };
  const practice = function Stub({
    onComplete,
    onBack,
  }: {
    onComplete: (correct: number, total: number) => void;
    onBack: () => void;
  }) {
    return (
      <main>
        <h1>Ferill-skjár</h1>
        <button onClick={() => onComplete(counts.next, 8)}>Sjá niðurstöður</button>
        <button onClick={onBack}>Til baka</button>
      </main>
    );
  };
  return { counts, practice };
});

vi.mock('../components/FerillScreen', () => ({ FerillScreen: practice }));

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

const card = () => document.querySelector<HTMLElement>('[data-level-card="ferill"]');
const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
const text = () => document.body.textContent ?? '';

/** Open the practice, end a run with this count, and come back to the menu. */
function run(correct: number): void {
  counts.next = correct;
  fireEvent.click(card()!);
  settle();
  press('Sjá niðurstöður');
  press('Til baka');
  settle();
}

describe('Teiknaðu ferilinn on the menu', () => {
  it('stands before everything that shows the curve, marked as a practice', () => {
    render(<App />);
    settle();
    expect(card()!.textContent).toContain('Æfing');
    expect(card()!.textContent).toContain(FERILL_TITLE);
    expect(card()!.textContent).toContain(FERILL_CARD);
    expect(card()!.textContent).not.toContain('rétt');
    for (const later of ['Nærmynd', '1. Títrunarferlar og litvísar']) {
      const heading = screen.getByText(later);
      expect(
        card()!.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
        later
      ).toBeTruthy();
    }
  });

  it('opens the practice and leads back to its own card, with nothing saved', () => {
    render(<App />);
    settle();
    fireEvent.click(card()!);
    settle();
    screen.getByRole('heading', { name: 'Ferill-skjár' });
    // The practice opens with its own bar: the game's header went with the menu.
    expect(document.querySelector('header')).toBeNull();
    press('Til baka');
    settle();
    expect(document.activeElement).toBe(card());
    expect(card()!.textContent).not.toContain('rétt');
    expect(saved().ferillTotal).toBeUndefined();
  });

  it('keeps the best run, completes no level, and is cleared by the reset', () => {
    render(<App />);
    settle();
    run(5);
    expect(card()!.textContent).toContain('5 af 8 rétt');
    run(7);
    expect(card()!.textContent).toContain('7 af 8 rétt');
    run(6);
    expect(card()!.textContent).toContain('7 af 8 rétt');
    expect(saved()).toMatchObject({ ferillCorrect: 7, ferillTotal: 8, level1Completed: false });
    // The line counts levels, and it is there so the practice's result can be cleared.
    expect(text()).toContain('0 af 3 hlutum lokið');

    press('Endurstilla');
    press('Já, endurstilla');
    expect(card()!.textContent).not.toContain('rétt');
    expect(saved().ferillTotal).toBeUndefined();
    expect(text()).not.toContain('stigum lokið');
  });

  it("leaves the levels' and the lab's saved results alone", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        level1Completed: true,
        level1Correct: 5,
        level1Total: 7,
        level2Completed: false,
        level3Completed: false,
        tilraunCorrect: 9,
        tilraunTotal: 12,
      })
    );
    render(<App />);
    settle();
    run(8);
    expect(saved()).toMatchObject({
      level1Correct: 5,
      level1Total: 7,
      tilraunCorrect: 9,
      tilraunTotal: 12,
      ferillCorrect: 8,
    });
    expect(text()).toContain('1 af 3 hlutum lokið');
  });

  it('stands in for a run of eight items', () => {
    expect(ITEMS).toHaveLength(8);
  });
});
