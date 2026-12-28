// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { KANNA_TITLE } from '../components/KannaScreen';
import { TVAER_LEIDIR_TITLE } from '../components/TvaerLeidir';
import { VARMABEKKUR_TITLE } from '../components/Varmabekkur';

/**
 * A section screen opens with its own bar and carries no game header
 * (`docs/game-ux-standard.md`): the bar's `Til baka` is the one way back, to this game's
 * menu, and the header's link out to the year's games belongs to the menu alone. Kanna
 * and Varmatilraunin first shipped inside the header, two bars stacked on a phone.
 */

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

const moreGames = () => screen.queryAllByRole('link', { name: /Fleiri viðfangsefni/ });

function open(card: string) {
  const { container } = render(<App />);
  fireEvent.click(container.querySelector(`[data-level-card="${card}"]`)!);
}

describe('the section screens of Lögmál Hess', () => {
  it('leaves the way out to the other games on the menu', () => {
    render(<App />);
    expect(moreGames().length).toBeGreaterThan(0);
  });

  it.each([
    ['kanna', KANNA_TITLE],
    ['varmabekkur', VARMABEKKUR_TITLE],
    ['tvaerleidir', TVAER_LEIDIR_TITLE],
  ])('opens %s under its own bar, with no game header', (card, title) => {
    open(card);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Til baka/ })).toBeTruthy();
    expect(moreGames()).toHaveLength(0);
    expect(screen.queryByRole('banner')).toBeNull();
  });

  // The menu is taller than a laptop screen. A section opened from its lower cards
  // kept the menu's scroll and began with its title bar above the screen; jsdom is
  // not a phone, so this is the laptop.
  it.each(['kanna', 'varmabekkur', 'tvaerleidir', 'level1'])(
    'starts %s at the top of the page at any width',
    (card) => {
      const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
      open(card);
      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    }
  );

  it('leaves a laptop where it is on the way back to the menu', () => {
    open('tvaerleidir');
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: /Til baka/ }));
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
