// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import App from '../App';
import { KANNA_TITLE } from '../components/KannaScreen';
import { VARMABEKKUR_TITLE } from '../components/Varmabekkur';

/**
 * A section screen opens with its own bar and carries no game header
 * (`docs/game-ux-standard.md`): the bar's `Til baka` is the one way back, to this game's
 * menu, and the header's link out to the year's games belongs to the menu alone. Kanna
 * and Varmabekkurinn first shipped inside the header, two bars stacked on a phone.
 */

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const moreGames = () => screen.queryAllByRole('link', { name: /Fleiri leikir/ });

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
  ])('opens %s under its own bar, with no game header', (card, title) => {
    open(card);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Til baka/ })).toBeTruthy();
    expect(moreGames()).toHaveLength(0);
    expect(screen.queryByRole('banner')).toBeNull();
  });
});
