// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { gildiOption, playGildi, radios, startGildi, wrongGildi } from './playthrough';
import { GildiScreen, answerOf, isAnswer } from '../components/GildiScreen';
import { GILDI_ITEMS } from '../data/gildi';

/**
 * Gildisrafeindir og jónir on the shared practice loop (docs/game-ux-standard.md, 2026-12-22):
 * an option is picked and then checked with `Athuga`, where a tap used to commit it; a wrong
 * first try shows the slip of the option chosen and keeps the answer back; the options carry
 * no mark of right or wrong. `second-try.test.tsx` holds the counting.
 */

const next = () =>
  fireEvent.click(
    screen.queryByRole('button', { name: 'Næsta' }) ??
      screen.getByRole('button', { name: 'Sjá niðurstöður' })
  );

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  let t = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (t += 500));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Gildisrafeindir og jónir screen', () => {
  it('opens from the menu with its name focused, and returns to the menu', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Gildisrafeindir og jónir/ }));
    expect(document.activeElement?.tagName).toBe('H1');
    expect(document.activeElement?.textContent).toBe('Gildisrafeindir og jónir');
    fireEvent.click(screen.getByRole('button', { name: '← Til baka' }));
    expect(screen.getByRole('button', { name: /Stig 1: Skammtatölur/ })).toBeTruthy();
  });

  it('shows the picked element’s symbol, valence and ion', () => {
    render(<GildiScreen onComplete={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Súrefni' }));
    expect(screen.getByRole('img', { name: 'O, 6 punktar: tvö pör og tveir stakir' })).toBeTruthy();
    expect(screen.getByText('O²⁻:')).toBeTruthy();
  });

  it('plays all ten right and ends with the count', () => {
    const run = playGildi('correct');
    expect(run).toMatchObject({ correct: 10, total: 10, reports: 1 });
    expect(run.result).toContain('10 af 10 rétt');
    expect(run.result).toContain('Næst: Lewis-formúlur');
  });

  it('records the best count on its menu card', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Gildisrafeindir og jónir/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
    for (const [i, item] of GILDI_ITEMS.entries()) {
      const value = i === 0 ? wrongGildi(item).value : answerOf(item);
      fireEvent.click(gildiOption(screen, item, value));
      fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
      next();
    }
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    const card = screen.getByRole('button', { name: /Gildisrafeindir og jónir/ });
    expect(card.textContent).toContain('Æfing');
    expect(card.textContent).toContain('9 af 10 rétt');
    // It is not a level: the progress line counts levels only.
    expect(document.body.textContent).toContain('0 af 3 stigum lokið');
  });

  it('names the slip of every wrong option on the first try, without the answer', () => {
    for (const [i, item] of GILDI_ITEMS.entries()) {
      for (const wrong of item.options.filter((o) => !isAnswer(item, o.value))) {
        const { ui, container, unmount } = startGildi();
        for (const earlier of GILDI_ITEMS.slice(0, i)) {
          fireEvent.click(gildiOption(ui, earlier, answerOf(earlier)));
          fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
          fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
        }
        fireEvent.click(gildiOption(ui, item, wrong.value));
        fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
        const verdict = container.querySelector('.feedback-panel')!.textContent!;
        expect(verdict).toContain('Rangt');
        expect(verdict).toContain(wrong.slip!);
        expect(verdict).not.toContain('Rétt svar');
        unmount();
      }
    }
  });

  it('commits nothing on a tap: the choice can be changed until Athuga', () => {
    const { ui, container } = startGildi();
    const item = GILDI_ITEMS[0];
    fireEvent.click(gildiOption(ui, item, wrongGildi(item).value));
    expect(container.textContent).not.toMatch(/Rangt|Rétt!/);
    fireEvent.click(gildiOption(ui, item, answerOf(item)));
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    expect(container.textContent).toContain('Rétt!');
    // Closed after the check, with no mark on any option.
    for (const option of radios(container)) {
      expect((option as HTMLButtonElement).disabled).toBe(true);
      expect(option.className).not.toMatch(/green|red/);
    }
  });

  it('leads back to its teaching page and keeps the run’s place', () => {
    const { ui, container } = startGildi();
    const item = GILDI_ITEMS[0];
    fireEvent.click(gildiOption(ui, item, answerOf(item)));
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    fireEvent.click(ui.getByRole('button', { name: 'Næsta' }));
    fireEvent.click(ui.getByRole('button', { name: 'Skýring' }));
    expect(within(container).getByRole('heading', { name: 'Lewis-tákn' })).toBeTruthy();
    // Nothing begins the second time: the button leads back to the problem left.
    expect(ui.queryByRole('button', { name: 'Byrja' })).toBeNull();
    fireEvent.click(ui.getByRole('button', { name: 'Áfram' }));
    expect(container.querySelector('[aria-label="2 af 10"]')).toBeTruthy();
  });
});
