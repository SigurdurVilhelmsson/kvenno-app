// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GamesHub, gamesOf } from '../pages/GamesHub';
import { pictured } from '../pictures';

/**
 * The lists of games, and the cards that open another year's game.
 *
 * EFNA2AT02, the first year's autumn course, ends on rafeindaskipan, and the game for it is the
 * second year's Rafeindabygging. Siggi ruled on 2026-12-23 that the Year 1 list "gets a card for
 * Rafeindabygging under EFNA2AT02 that opens the same game and names the sections first-years
 * use". The Year 3 list carries two such cards under the elective EFNA3RL05 (2026-12-28). A card
 * like this tells the game where the student came from, so its way back leads here.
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
  it('ends the autumn course on the second-year Rafeindabygging and the review', () => {
    const autumn = hub('1-ar').querySelector('section[aria-labelledby="afangi-EFNA2AT02"]')!;
    expect(cards(autumn)).toEqual([
      { title: '1. Einingagreining', href: '/efnafraedi/1-ar/games/dimensional-analysis.html' },
      { title: '2. Lotukerfið', href: '/efnafraedi/1-ar/games/lotukerfid.html' },
      { title: '3. Nafnakerfið', href: '/efnafraedi/1-ar/games/nafnakerfid.html' },
      {
        title: '4. Rafeindabygging',
        href: '/efnafraedi/2-ar/games/rafeindabygging.html?ar=1',
      },
      {
        title: '5. Upprifjun í EFNA2AT02',
        href: '/efnafraedi/1-ar/games/upprifjun-efni.html',
      },
    ]);
  });

  it('names on that card the sections a first-year uses', () => {
    const card = [...hub('1-ar').querySelectorAll('a')].find((a) =>
      a.getAttribute('href')?.includes('rafeindabygging')
    )!;
    expect(card.textContent).toContain(
      '„Rafeindaskipan“, „Lotukerfi og rafeindir“ og „Gildisrafeindir og jónir“'
    );
  });

  it('keeps the spring course to its own seven games and their review', () => {
    const spring = hub('1-ar').querySelector('section[aria-labelledby="afangi-EFNA2MH03"]')!;
    const all = cards(spring);
    expect(all).toHaveLength(8);
    expect(all[7].href).toContain('upprifjun-mol');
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
    expect(cards(sections[0])).toHaveLength(9);
    // Two of the elective's are second-year games, told that the student came from this list.
    expect(cards(sections[1])).toEqual([
      { title: '1. Rafeindabygging', href: '/efnafraedi/2-ar/games/rafeindabygging.html?ar=3' },
      {
        title: '2. Lotubundnir eiginleikar',
        href: '/efnafraedi/3-ar/games/lotubundnir-eiginleikar.html',
      },
      { title: '3. Oxun og afoxun', href: '/efnafraedi/2-ar/games/redox-reactions.html?ar=3' },
      { title: '4. Galvaníker', href: '/efnafraedi/3-ar/games/galvaniker.html' },
      { title: '5. Rafgreining', href: '/efnafraedi/3-ar/games/rafgreining.html' },
      { title: '6. Kjarnahvörf', href: '/efnafraedi/3-ar/games/kjarnahvorf.html' },
      { title: '7. Helmingunartími', href: '/efnafraedi/3-ar/games/helmingunartimi.html' },
      { title: '8. Kjarnorka', href: '/efnafraedi/3-ar/games/kjarnorka.html' },
      {
        title: '9. Upprifjun í EFNA3RL05',
        href: '/efnafraedi/3-ar/games/upprifjun-rafefni.html',
      },
    ]);
    expect(cards(sections[2])).toEqual([
      {
        title: '1. Lífræn nafnagift',
        href: '/efnafraedi/2-ar/games/organic-nomenclature.html?ar=3',
      },
      { title: '2. VSEPR-rúmfræði', href: '/efnafraedi/2-ar/games/vsepr-geometry.html?ar=3' },
      { title: '3. Lífræn efnahvörf', href: '/efnafraedi/3-ar/games/lifraen-efnahvorf.html' },
      { title: '4. Hendni', href: '/efnafraedi/3-ar/games/hendni.html' },
      { title: '5. Sykrur', href: '/efnafraedi/3-ar/games/sykrur.html' },
      { title: '6. Fituefni', href: '/efnafraedi/3-ar/games/fituefni.html' },
      { title: '7. Prótein', href: '/efnafraedi/3-ar/games/protein.html' },
      {
        title: '8. Upprifjun í EFNA3LÍ05',
        href: '/efnafraedi/3-ar/games/upprifjun-lifraen.html',
      },
    ]);
  });

  it.each(['2-ar', '3-ar'] as const)('send every other card of %s to its own game', (year) => {
    const all = cards(hub(year));
    expect(all).toHaveLength(gamesOf(year).length);
    const own = gamesOf(year).filter((game) => !game.year);
    const plain = all.filter((card) => !card.href?.includes('?'));
    expect(plain).toHaveLength(own.length);
    for (const card of plain) {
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
