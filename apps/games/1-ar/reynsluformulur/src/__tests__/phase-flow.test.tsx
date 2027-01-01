import { fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { AEFA_ITEMS } from '../components/aefaItems';
import { BEITA_TAUGHT, BEITA_TAUGHT_ROUNDS } from '../components/beitaItems';
import { clockPastNextGuard } from './next-guard-clock';
import { answerBeita, playBeita, playCrucible, playTable, playTables, press } from './play';

/**
 * The game on the platform's one interface (`docs/game-ux-standard.md`): a
 * menu of four cards, section screens that each open with `← Til baka`, the
 * section's name and the position, and results that read `N af M rétt`.
 *
 * Kanna ends on `Áfram` and part 1 on `Byrja`, and each opens the phase that
 * follows it. They once dropped the student back on the menu instead; the
 * buttons then named a place they did not go.
 */

clockPastNextGuard();

beforeEach(() => {
  localStorage.clear();
  window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

afterEach(() => {
  vi.restoreAllMocks();
});

const card = (container: HTMLElement, phase: string) =>
  container.querySelector<HTMLButtonElement>(`[data-phase-card="${phase}"]`)!;
const open = (container: HTMLElement, phase: string) => fireEvent.click(card(container, phase));

describe('the teaching phases lead on to the next phase', () => {
  it('Kanna → part 1 → part 2, each marked Lokið on the menu', () => {
    const { container, unmount } = render(<App />);
    const ui = within(container);

    open(container, 'kanna');
    expect(ui.getByRole('heading', { level: 1, name: 'Kanna' })).toBeTruthy();
    playCrucible(container);
    expect(ui.getByLabelText('5 af 5')).toBeTruthy();
    press(container, 'Áfram');

    expect(ui.getByRole('heading', { level: 1, name: '1. Frá massa að formúlu' })).toBeTruthy();
    expect(ui.getByLabelText('1 af 4')).toBeTruthy();
    for (let i = 0; i < 3; i++) press(container, 'Áfram');
    expect(ui.getByLabelText('4 af 4')).toBeTruthy();
    // Nothing steps back: what was said about each column is still there.
    expect(ui.queryByRole('button', { name: /Fyrri/ })).toBeNull();
    expect(container.textContent).toContain('Massi: Hugsaðu þér 100 g sýni.');
    press(container, 'Byrja');

    // Part 2 opens on percent composition (decision 3, 2026-11-15); the link skips to the table.
    expect(ui.getByRole('heading', { level: 1, name: '2. Reikna reynsluformúlu' })).toBeTruthy();
    expect(container.textContent).toContain('Prósentusamsetning');
    press(container, 'Beint í reynsluformúluna');
    expect(container.textContent).toContain('Reynsluformúla · dálkur 1 af 3');

    press(container, '← Til baka');
    expect(card(container, 'kanna').textContent).toContain('Lokið');
    expect(card(container, 'skilja').textContent).toContain('Lokið');
    // part 2 was opened and left: no result yet.
    expect(card(container, 'aefa').textContent).not.toMatch(/Lokið|rétt/);
    unmount();
  });
});

describe('the counted phases end in N af M rétt, on the screen and on the card', () => {
  it('2. Reikna reynsluformúlu', () => {
    const { container, unmount } = render(<App />);
    const total = AEFA_ITEMS.length;

    open(container, 'aefa');
    // One compound with its values printed, the rest right.
    playTable(container, AEFA_ITEMS[0], 2);
    press(container, 'Næsta');
    playTables(container, 1, total - 1);
    playTable(container, AEFA_ITEMS[total - 1]);
    press(container, 'Sjá niðurstöður');

    expect(container.querySelector('[data-result]')!.textContent).toBe(
      `${total - 1} af ${total} rétt`
    );
    press(container, 'Til baka í valmynd');
    expect(card(container, 'aefa').textContent).toContain(`${total - 1} af ${total} rétt`);
    unmount();
  });

  it('part 3, and the card keeps the best run', () => {
    const { container, unmount } = render(<App />);
    const total = BEITA_TAUGHT.length;

    open(container, 'beita');
    press(container, 'Byrja');
    playBeita(container, 0, total - 1);
    answerBeita(container, BEITA_TAUGHT[total - 1]);
    press(container, 'Sjá niðurstöður');
    press(container, 'Til baka í valmynd');
    expect(card(container, 'beita').textContent).toContain(`${total} af ${total} rétt`);

    // The next run has other compounds, and a worse one does not take the result away.
    const second = BEITA_TAUGHT_ROUNDS[1];
    open(container, 'beita');
    press(container, 'Byrja');
    answerBeita(container, second[0], { n: '99' });
    press(container, 'Næsta');
    playBeita(container, 1, total - 1, second);
    answerBeita(container, second[total - 1]);
    press(container, 'Sjá niðurstöður');
    expect(container.querySelector('[data-result]')!.textContent).toBe(
      `${total - 1} af ${total} rétt`
    );
    press(container, 'Til baka í valmynd');
    expect(card(container, 'beita').textContent).toContain(`${total} af ${total} rétt`);
    unmount();
  });

  it('a phase finished before results were counted still shows Lokið', () => {
    localStorage.setItem(
      'reynsluformulur-progress',
      JSON.stringify({ completed: ['kanna', 'aefa'] })
    );
    const { container, unmount } = render(<App />);
    expect(card(container, 'aefa').textContent).toContain('Lokið');
    expect(card(container, 'beita').textContent).not.toMatch(/Lokið|rétt/);
    unmount();
  });
});
