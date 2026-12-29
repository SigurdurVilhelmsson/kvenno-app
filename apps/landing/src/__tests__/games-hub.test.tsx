// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GamesHub, gamesOf } from '../pages/GamesHub';
import { pictured } from '../pictures';

/**
 * The lists of games, and the one card that opens another year's game.
 *
 * EFNA2AT02, the first year's autumn course, ends on rafeindaskipan, and the game for it is the
 * second year's Rafeindabygging. Siggi ruled on 2026-12-23 that the Year 1 list "gets a card for
 * Rafeindabygging under EFNA2AT02 that opens the same game and names the sections first-years
 * use". The card tells the game where the student came from, so its way back leads here.
 */

vi.mock('@kvenno/shared/components', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  Breadcrumbs: () => <nav data-testid="breadcrumbs" />,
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
      { title: '1. Einingagreining', href: '/efnafraedi/1-ar/games/dimensional-analysis.html' },
      { title: '2. Lotukerfið', href: '/efnafraedi/1-ar/games/lotukerfid.html' },
      { title: '3. Nafnakerfið', href: '/efnafraedi/1-ar/games/nafnakerfid.html' },
      {
        title: '4. Rafeindabygging',
        href: '/efnafraedi/2-ar/games/rafeindabygging.html?ar=1',
      },
    ]);
  });

  it('names on that card the sections a first-year uses', () => {
    const card = [...hub('1-ar').querySelectorAll('a')].find((a) =>
      a.getAttribute('href')?.includes('rafeindabygging')
    )!;
    expect(card.textContent).toContain(
      'Rafeindaskipan, Lotukerfi og rafeindir og Gildisrafeindir og jónir'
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
    const own = cards(hub('2-ar')).filter((card) => card.title?.endsWith('Rafeindabygging'));
    expect(own).toEqual([
      { title: '4. Rafeindabygging', href: '/efnafraedi/2-ar/games/rafeindabygging.html' },
    ]);
  });

  it('lists each of the third year’s electives under its own heading, after the autumn course', () => {
    const sections = [...hub('3-ar').querySelectorAll('section')];
    expect(sections.map((s) => s.getAttribute('aria-labelledby'))).toEqual([
      'afangi-EFNA3JL05',
      'afangi-EFNA3RL05',
      'afangi-EFNA3LÍ05',
    ]);
    expect(cards(sections[0])).toHaveLength(8);
    expect(cards(sections[1])[0]).toEqual({
      title: '1. Lotubundnir eiginleikar',
      href: '/efnafraedi/3-ar/games/lotubundnir-eiginleikar.html',
    });
    expect(cards(sections[2])).toEqual([
      { title: '1. Lífræn efnahvörf', href: '/efnafraedi/3-ar/games/lifraen-efnahvorf.html' },
    ]);
  });

  it.each(['2-ar', '3-ar'] as const)('send every card of %s to that year’s own game', (year) => {
    const all = cards(hub(year));
    expect(all).toHaveLength(gamesOf(year).length);
    for (const card of all) {
      expect(card.href).toMatch(new RegExp(`^/efnafraedi/${year}/games/[a-z-]+\\.html$`));
    }
  });
});

describe('the pictures on the tiles', () => {
  const slugs = (['1-ar', '2-ar', '3-ar'] as const).flatMap((year) =>
    gamesOf(year).map((game) => game.slug)
  );

  it('are there for every game, and for no game that is gone', () => {
    expect([...pictured].sort()).toEqual([...new Set(slugs)].sort());
  });

  it.each(['1-ar', '2-ar', '3-ar'] as const)('are drawn on every tile of %s', (year) => {
    const root = hub(year);
    for (const a of root.querySelectorAll('a[href*=".html"]')) {
      expect(a.querySelector('svg[aria-hidden="true"]'), a.textContent!).not.toBeNull();
    }
  });
});
