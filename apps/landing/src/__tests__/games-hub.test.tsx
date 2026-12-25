// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GamesHub } from '../pages/GamesHub';

/**
 * The lists of games, and the one card that opens another year's game.
 *
 * EFNA2AT02, the first year's autumn course, ends on rafeindaskipan, and the game for it is the
 * second year's Rafeindabygging. Siggi ruled on 2026-12-23 that the Year 1 list "gets a card for
 * Rafeindabygging under EFNA2AT02 that opens the same game and names the sections first-years
 * use". The card tells the game where the student came from, so its way back leads here.
 */

vi.mock('@kvenno/shared/components', () => ({
  Breadcrumbs: () => <nav data-testid="breadcrumbs" />,
  Card: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Badge: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

afterEach(cleanup);

const hub = (year: '1-ar' | '2-ar' | '3-ar') =>
  render(
    <MemoryRouter>
      <GamesHub year={year} />
    </MemoryRouter>
  ).container;

const cards = (root: ParentNode) =>
  [...root.querySelectorAll('a[href*="/games/"]')].map((a) => ({
    title: a.querySelector('h2, h3')?.textContent,
    href: a.getAttribute('href'),
  }));

describe('the Year 1 list of games', () => {
  it('ends the autumn course on the second-year Rafeindabygging', () => {
    const autumn = hub('1-ar').querySelector('section[aria-labelledby="afangi-EFNA2AT02"]')!;
    expect(cards(autumn)).toEqual([
      { title: 'Einingagreining', href: '/efnafraedi/1-ar/games/dimensional-analysis.html' },
      { title: 'Lotukerfið', href: '/efnafraedi/1-ar/games/lotukerfid.html' },
      { title: 'Nafnakerfið', href: '/efnafraedi/1-ar/games/nafnakerfid.html' },
      { title: 'Rafeindabygging', href: '/efnafraedi/2-ar/games/rafeindabygging.html?ar=1' },
    ]);
  });

  it('names on that card the sections a first-year uses', () => {
    const card = [...hub('1-ar').querySelectorAll('a')].find((a) =>
      a.getAttribute('href')?.includes('rafeindabygging')
    )!;
    expect(card.querySelector('p')?.textContent).toBe(
      'Rafeindaskipan frumefna og jóna: Stig 2, Stig 3 og Gildisrafeindir og jónir'
    );
  });

  it('keeps the spring course to its own seven games', () => {
    const spring = hub('1-ar').querySelector('section[aria-labelledby="afangi-EFNA2MH03"]')!;
    const all = cards(spring);
    expect(all).toHaveLength(7);
    for (const card of all) expect(card.href).toMatch(/^\/efnafraedi\/1-ar\/games\/[a-z-]+\.html$/);
  });
});

describe('the other lists', () => {
  it('open the second-year game from its own list with a plain address', () => {
    const own = cards(hub('2-ar')).filter((card) => card.title === 'Rafeindabygging');
    expect(own).toEqual([
      { title: 'Rafeindabygging', href: '/efnafraedi/2-ar/games/rafeindabygging.html' },
    ]);
  });

  it.each(['2-ar', '3-ar'] as const)('send every card of %s to that year’s own game', (year) => {
    const all = cards(hub(year));
    expect(all).toHaveLength(8);
    for (const card of all) {
      expect(card.href).toMatch(new RegExp(`^/efnafraedi/${year}/games/[a-z-]+\\.html$`));
    }
  });
});
