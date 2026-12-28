// @vitest-environment jsdom
/**
 * `Hvenær myndast botnfall?` on the game's menu.
 *
 * Its card stands first, before Nærmynd, which prints Ksp from its first scene. Nothing in it is
 * counted, so the card says `Lokið`; it is none of the four phases, so the menu's count of
 * phases leaves it out; and its last page leads into the common-ion effect, which is Kanna. The
 * search itself is stood in for here; `botnfall-screen.test.tsx` plays it.
 */
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { TITLE } from '../data/botnfall';

// Hoisted, because vi.mock factories run before the module body.
const { search } = vi.hoisted(() => {
  const search = function Stub({
    onComplete,
    onBack,
  }: {
    onComplete: () => void;
    onBack: () => void;
  }) {
    return (
      <main>
        <h1>Leitar-skjár</h1>
        <button onClick={onComplete}>Áfram</button>
        <button onClick={onBack}>Til baka</button>
      </main>
    );
  };
  return { search };
});

vi.mock('../components/BotnfallScreen', () => ({ BotnfallScreen: search }));

const KEY = 'leysnijafnvaegi-progress';

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

function open() {
  const { container } = render(<App />);
  const ui = within(container);
  const press = (name: string | RegExp) => fireEvent.click(ui.getByRole('button', { name }));
  const card = () => container.querySelector<HTMLElement>('[data-phase-card="botnfall"]');
  const text = () => container.textContent ?? '';
  const saved = () => JSON.parse(localStorage.getItem(KEY) ?? '{}');
  return { container, ui, press, card, text, saved };
}

describe('the opening search on the menu', () => {
  it('stands before Nærmynd and every phase', () => {
    const { container, card, text } = open();
    expect(container.querySelector('button.game-card')).toBe(card());
    expect(card()?.textContent).toContain(TITLE);
    expect(card()?.textContent).toContain('Kanna');
    expect(text().indexOf(TITLE)).toBeLessThan(text().indexOf('Nærmynd'));
  });

  it('goes on to Hve mikið leysist? at its end, and the menu then says Lokið', () => {
    const { ui, press, card, text, saved } = open();
    expect(card()?.textContent).not.toContain('Lokið');
    press(new RegExp(TITLE.replace('?', '\\?')));
    expect(ui.getByRole('heading', { name: 'Leitar-skjár' })).toBeTruthy();
    press('Áfram');
    expect(ui.getByRole('heading', { level: 1 }).textContent).toBe('Hve mikið leysist?');
    expect(saved().botnfall).toBe(true);
    press(/Til baka/);
    expect(card()?.textContent).toContain('Lokið');
    // None of the three parts: their count has not moved.
    expect(text()).toContain('0 af 3 hlutum lokið');
    expect(text()).not.toMatch(/\d af \d+ rétt/);
  });

  it('gives its card the focus back when it is left before the end, and saves nothing', async () => {
    const { press, card, saved } = open();
    press(new RegExp(TITLE.replace('?', '\\?')));
    press(/Til baka/);
    await waitFor(() => expect(document.activeElement).toBe(card()));
    expect(saved().botnfall).toBeFalsy();
    expect(card()?.textContent).not.toContain('Lokið');
  });

  it('is forgotten with the rest when the student starts over', () => {
    localStorage.setItem(KEY, JSON.stringify({ completed: [], botnfall: true }));
    const { press, card, saved } = open();
    expect(card()?.textContent).toContain('Lokið');
    press('Endurstilla');
    press('Já, endurstilla');
    expect(saved().botnfall).toBeFalsy();
    expect(card()?.textContent).not.toContain('Lokið');
  });
});
