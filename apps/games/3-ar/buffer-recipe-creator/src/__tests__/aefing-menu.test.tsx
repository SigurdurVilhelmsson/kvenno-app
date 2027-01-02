// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import type { Practice } from '../components/AefingScreen';
import {
  GLASSES,
  ORDER_ITEMS,
  ORDER_SUBTITLE,
  ORDER_TITLE,
  SORT_SUBTITLE,
  SORT_TITLE,
} from '../data/aefingar';

/**
 * The cards of the two practices on the menu. Each carries its own count and is none of
 * the three stig: the first stands before them, the second after. The practice's screen
 * is stood in for here, so the test is about the menu and what it saves.
 */

// Hoisted, because vi.mock factories run before the module body.
const { counts, stub } = vi.hoisted(() => {
  /** What the stand-in practice reports next. */
  const counts = { next: 0 };
  const stub = function Stub({
    practice,
    onComplete,
    onBack,
  }: {
    practice: 'sort' | 'order';
    onComplete: (correct: number, total: number) => void;
    onBack: () => void;
  }) {
    return (
      <main>
        <h1>Æfing: {practice}</h1>
        <button onClick={() => onComplete(counts.next, practice === 'sort' ? 8 : 9)}>
          Sjá niðurstöður
        </button>
        <button onClick={onBack}>Til baka í valmynd</button>
      </main>
    );
  };
  return { counts, stub };
});

vi.mock('../components/AefingScreen', () => ({ AefingScreen: stub }));

const KEY = 'buffer-recipe-creator-progress';

beforeEach(() => {
  localStorage.clear();
  counts.next = 0;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(cleanup);

/** A screen takes 200 ms to fade out, and the next one is there once it has. */
const faded = () => act(() => new Promise((resolve) => setTimeout(resolve, 260)));

function menu() {
  const { container } = render(<App />);
  const ui = within(container);
  const card = (level: string) =>
    container.querySelector<HTMLElement>(`[data-level-card="${level}"]`)!;
  const leave = async () => {
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    await faded();
  };
  const open = async (practice: Practice) => {
    fireEvent.click(card(practice));
    await faded();
  };
  /** Open the practice, have it report `correct`, and come back to the menu. */
  const finish = async (practice: Practice, correct: number) => {
    counts.next = correct;
    await open(practice);
    fireEvent.click(ui.getByRole('button', { name: 'Sjá niðurstöður' }));
    await leave();
  };
  return { container, ui, card, open, leave, finish };
}

const PRACTICES = [
  { id: 'sort', title: SORT_TITLE, subtitle: SORT_SUBTITLE, total: GLASSES.length },
  { id: 'order', title: ORDER_TITLE, subtitle: ORDER_SUBTITLE, total: ORDER_ITEMS.length },
] as const;

describe('the menu cards of the two practices', () => {
  it('stand before part 1 and after part 3, marked as practices', () => {
    const { container, card } = menu();
    expect(
      [...container.querySelectorAll('[data-level-card]')].map((el) =>
        el.getAttribute('data-level-card')
      )
    ).toEqual(['sort', 'level1', 'level2', 'level3', 'order', 'blad']);
    // Nærmynd, the explore part, stays first of all.
    const cards = [...container.querySelectorAll('button')].map((el) => el.textContent ?? '');
    expect(cards.findIndex((text) => text.includes('Nærmynd'))).toBeLessThan(
      cards.findIndex((text) => text.includes(SORT_TITLE))
    );
    for (const { id, title, subtitle } of PRACTICES) {
      expect(card(id).textContent).toContain('Æfing');
      expect(card(id).textContent).toContain(title);
      expect(card(id).textContent).toContain(subtitle);
      expect(card(id).textContent).not.toMatch(/Stig \d/);
    }
  });

  it('open their own practice, and save nothing when it is left unfinished', async () => {
    const { ui, card, open, leave } = menu();
    for (const { id } of PRACTICES) {
      await open(id);
      expect(ui.getByRole('heading', { name: `Æfing: ${id}` })).toBeTruthy();
      await leave();
      expect(card(id).textContent).not.toContain('✓');
    }
    expect(localStorage.getItem(KEY) ?? '').not.toContain('correct');
  });

  it('show the best count once played, each its own', async () => {
    const { card, finish } = menu();
    await finish('sort', 6);
    expect(card('sort').textContent).toContain('✓ 6 af 8 rétt');
    expect(card('order').textContent).not.toContain('✓');
    await finish('sort', 7);
    expect(card('sort').textContent).toContain('✓ 7 af 8 rétt');
    await finish('sort', 3);
    expect(card('sort').textContent).toContain('✓ 7 af 8 rétt');
    await finish('order', 4);
    expect(card('order').textContent).toContain('✓ 4 af 9 rétt');
    expect(card('sort').textContent).toContain('✓ 7 af 8 rétt');
  });

  it('are where the menu returns while they have no count, and the next stig after that', async () => {
    const { card, open, leave, finish } = menu();
    for (const { id } of PRACTICES) {
      await open(id);
      await leave();
      expect(document.activeElement).toBe(card(id));
      await finish(id, 5);
      expect(document.activeElement).toBe(card('level1'));
      // Opened again and left: it has a count, so the menu still points at the stig.
      await open(id);
      await leave();
      expect(document.activeElement).toBe(card('level1'));
    }
  });

  it('are not counted among the three stig, and their counts can be cleared', async () => {
    const { ui, card, finish } = menu();
    expect(ui.queryByText(/stigum lokið/)).toBeNull();
    await finish('sort', 8);
    expect(ui.getByText(/0 af 3 hlutum lokið/)).toBeTruthy();
    fireEvent.click(ui.getByRole('button', { name: 'Endurstilla' }));
    fireEvent.click(ui.getByRole('button', { name: 'Já, endurstilla' }));
    expect(card('sort').textContent).not.toContain('✓');
    expect(ui.queryByText(/stigum lokið/)).toBeNull();
  });

  it('read progress saved before they existed', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level1Completed: true,
        level2Completed: true,
        level3Completed: false,
        results: { level2: { correct: 12, total: 15 } },
      })
    );
    const { ui, card } = menu();
    for (const { id } of PRACTICES) expect(card(id).textContent).not.toContain('✓');
    expect(card('level2').textContent).toContain('✓ 12 af 15 rétt');
    expect(ui.getByText(/2 af 3 hlutum lokið/)).toBeTruthy();
  });

  it('keep the counts of the stig when a practice is saved', async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level1Completed: true,
        level2Completed: true,
        level3Completed: false,
        results: { level2: { correct: 12, total: 15 } },
      })
    );
    const { ui, card, finish } = menu();
    await finish('order', 9);
    expect(card('order').textContent).toContain('✓ 9 af 9 rétt');
    expect(card('level2').textContent).toContain('✓ 12 af 15 rétt');
    expect(ui.getByText(/2 af 3 hlutum lokið/)).toBeTruthy();
  });
});
