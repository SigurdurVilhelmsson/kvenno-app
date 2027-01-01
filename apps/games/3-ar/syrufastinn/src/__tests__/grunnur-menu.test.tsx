// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { GRUNNUR_SUBTITLE, GRUNNUR_TITLE, ITEMS } from '../data/grunnur';

/**
 * The card of Sýrur, basar og pH on the menu. It is a practice the four phases build on:
 * it stands before them, carries its own count, and is none of the four. The section
 * screens are stood in for here, so the test is about the menu and what it saves.
 */

// Hoisted, because vi.mock factories run before the module body.
const { counts, practice, teaching } = vi.hoisted(() => {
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
        <h1>Grunnur-skjár</h1>
        <button onClick={() => onComplete(counts.next, 17)}>Sjá niðurstöður</button>
        <button onClick={onBack}>Til baka í valmynd</button>
      </main>
    );
  };
  const teaching = (heading: string) =>
    function Stub({ onComplete, onBack }: { onComplete: () => void; onBack: () => void }) {
      return (
        <main>
          <h1>{heading}</h1>
          <button onClick={onComplete}>Áfram</button>
          <button onClick={onBack}>Til baka</button>
        </main>
      );
    };
  return { counts, practice, teaching };
});

vi.mock('../components/GrunnurScreen', () => ({ GrunnurScreen: practice }));
vi.mock('../components/ExploreScreen', () => ({ ExploreScreen: teaching('Kanna-skjár') }));
vi.mock('../components/UnderstandScreen', () => ({ UnderstandScreen: teaching('part 1-skjár') }));

const KEY = 'syrufastinn-progress';

beforeEach(() => {
  localStorage.clear();
  counts.next = 0;
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(cleanup);

function menu() {
  const { container } = render(<App />);
  const ui = within(container);
  const card = () => container.querySelector<HTMLElement>('[data-phase-card="grunnur"]')!;
  /** Open the practice, have it report `correct`, and come back to the menu. */
  const finish = (correct: number) => {
    counts.next = correct;
    fireEvent.click(card());
    fireEvent.click(ui.getByRole('button', { name: 'Sjá niðurstöður' }));
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
  };
  return { container, ui, card, finish };
}

describe('the menu card of Sýrur, basar og pH', () => {
  it('stands first, before Kanna, Nærmynd and the three parts, marked as a practice', () => {
    const { container, card } = menu();
    expect(card().textContent).toContain('Æfing');
    expect(card().textContent).toContain(GRUNNUR_TITLE);
    expect(card().textContent).toContain(GRUNNUR_SUBTITLE);

    const cards = [...container.querySelectorAll('main button')].filter(
      (button) => /Nærmynd/.test(button.textContent ?? '') || button.hasAttribute('data-phase-card')
    );
    expect(cards.map((button) => button.getAttribute('data-phase-card') ?? 'naermynd')).toEqual([
      'grunnur',
      'kanna',
      'naermynd',
      'skilja',
      'rodun',
      'aefa',
      'upphaf',
      'beita',
    ]);
  });

  it('carries no number, and the parts after it start at 1', () => {
    const { ui, card } = menu();
    expect(ui.getByRole('button', { name: /1\. Sýrufastajafnan/ })).toBeTruthy();
    expect(ui.getByRole('button', { name: /3\. Ka, Kb og klofnunarhlutfall/ })).toBeTruthy();
    expect(card().textContent).not.toMatch(/\d\. /);
  });

  it('opens the practice, and shows no result before one is saved', () => {
    const { ui, card } = menu();
    expect(card().textContent).not.toContain('✓');
    fireEvent.click(card());
    expect(ui.getByRole('heading', { name: 'Grunnur-skjár' })).toBeTruthy();
    // Left without a result: nothing is saved.
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(card().textContent).not.toContain('✓');
    expect(localStorage.getItem(KEY) ?? '').not.toContain('grunnur');
  });

  it('shows its count once played, and keeps the best one', () => {
    const { card, finish } = menu();
    finish(12);
    expect(card().textContent).toContain(`✓ 12 af ${ITEMS.length} rétt`);
    finish(15);
    expect(card().textContent).toContain(`✓ 15 af ${ITEMS.length} rétt`);
    finish(9);
    expect(card().textContent).toContain(`✓ 15 af ${ITEMS.length} rétt`);
  });

  it('is where the menu returns while it has no count, and the next phase once it has one', () => {
    const { container, ui, card, finish } = menu();
    const kanna = () => container.querySelector<HTMLElement>('[data-phase-card="kanna"]');

    // Left unfinished: back on the menu, focus is on the practice's own card.
    fireEvent.click(card());
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(document.activeElement).toBe(card());

    // With a count it is done, and the menu goes on to the first phase not yet done.
    finish(12);
    expect(document.activeElement).toBe(kanna());

    // Opened again and left: it has a count, so the menu still points at the phase.
    fireEvent.click(card());
    fireEvent.click(ui.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(document.activeElement).toBe(kanna());
  });

  it('is not counted among the parts done', () => {
    const { ui, finish } = menu();
    finish(17);
    expect(ui.getByText(/0 af 3 hlutum lokið/)).toBeTruthy();

    // Nor is Kanna: the line counts the numbered parts.
    fireEvent.click(ui.getByRole('button', { name: /Kanna/ }));
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    fireEvent.click(ui.getByRole('button', { name: /Til baka/ }));
    expect(ui.getByText(/1 af 3 hlutum lokið/)).toBeTruthy();
  });

  it('is cleared with the rest of the saved progress', () => {
    const { ui, card, finish } = menu();
    finish(17);
    fireEvent.click(ui.getByRole('button', { name: 'Endurstilla' }));
    fireEvent.click(ui.getByRole('button', { name: 'Já, endurstilla' }));
    expect(card().textContent).not.toContain('✓');
    expect(ui.queryByText(/hlutum lokið/)).toBeNull();
  });

  it('reads progress saved before the card existed', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        completed: ['kanna', 'skilja', 'aefa'],
        results: { aefa: { correct: 5, total: 7 } },
      })
    );
    const { ui, card } = menu();
    expect(card().textContent).not.toContain('✓');
    expect(ui.getByText(/2 af 3 hlutum lokið/)).toBeTruthy();
    expect(ui.getByText('✓ 5 af 7 rétt')).toBeTruthy();
  });
});
