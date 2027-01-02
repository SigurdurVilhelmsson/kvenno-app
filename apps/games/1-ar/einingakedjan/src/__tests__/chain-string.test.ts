import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, it, expect } from 'vitest';

/**
 * The Year-1 counterpart of `3-ar/syrufastinn`'s chain test.
 *
 * Every Y1 game prints the same `Námsleiðin` chain, and adding a node means
 * editing all of them — ten since `utfellingarhvorf` landed, and this test is
 * what made that edit safe: several of the ten wrap the string across lines.
 * `CLAUDE.md`'s "Adding a new game" step 4 says so, and until
 * Sep 2026 only Year 3 enforced it — so Y1 had the rule written down, followed
 * by hand, and checked by nobody. Miss one game and a student sees two different
 * course maps depending on which tile they opened.
 *
 * This is deliberately a near-copy of the Y3 test rather than a shared helper.
 * The two chains differ in length and content, the file layouts differ (Y3 has
 * one game whose chain lives in `MenuScreen.tsx`), and a shared abstraction over
 * two call sites would be harder to read than the duplication. If Y2 gets one
 * too, that is the point to extract.
 *
 * The whitespace handling below is load-bearing and is explained inline — it
 * models how JSX renders the markup rather than merely collapsing it.
 */

const repoRoot = join(__dirname, '../../../../../..');

const CHAIN_FILES = [
  'apps/games/1-ar/dimensional-analysis/src/App.tsx',
  'apps/games/1-ar/lotukerfid/src/App.tsx',
  'apps/games/1-ar/nafnakerfid/src/App.tsx',
  'apps/games/1-ar/stilla-efnajofnur/src/App.tsx',
  'apps/games/1-ar/molmassi/src/App.tsx',
  'apps/games/1-ar/reynsluformulur/src/App.tsx',
  'apps/games/1-ar/takmarkandi/src/App.tsx',
  'apps/games/1-ar/utfellingarhvorf/src/App.tsx',
  'apps/games/1-ar/lausnir/src/App.tsx',
  'apps/games/1-ar/einingakedjan/src/App.tsx',
];

/**
 * The order is the order the two first-year courses teach in, not the book's:
 * EFNA2AT02 in the autumn (the first three) and EFNA2MH03 in the spring, which
 * opens on balancing equations and reaches the mole after it (Siggi, 2026-12-22:
 * the courses keep this order when the Icelandic book replaces Brown). The hub
 * lists the cards in the same order, and a test below holds the two together.
 * Each node is the game's hub-card name, so a student meets one name per game.
 */
const EXPECTED =
  'Einingagreining → Lotukerfið → Nafnakerfið → Stilla efnajöfnur → Mólhugtakið → Reynsluformúlur → Takmarkandi hvarfefni → Útfellingarhvörf → Lausnir → Einingakeðjan';

/**
 * The course's mixed review is no step of the line (2026-12-30): it asks about what the line has
 * taught. It stands last on the hub and prints the line with itself after it.
 */
const SPRING = EXPECTED.slice(EXPECTED.indexOf('Stilla efnajöfnur'));
const AUTUMN = 'Einingagreining → Lotukerfið → Nafnakerfið';
const REVIEWS = [
  {
    title: 'Upprifjun í EFNA2AT02',
    file: 'apps/games/1-ar/upprifjun-efni/src/App.tsx',
    line: AUTUMN,
  },
  {
    title: 'Upprifjun í EFNA2MH03',
    file: 'apps/games/1-ar/upprifjun-mol/src/App.tsx',
    line: SPRING,
  },
];

const MARKER = '<strong>Námsleiðin:</strong>';

function chainOf(relative: string): string {
  const src = readFileSync(join(repoRoot, relative), 'utf8');
  const start = src.indexOf(MARKER);
  expect(start, `no chain string in ${relative}`).toBeGreaterThan(-1);
  const end = src.indexOf('</div>', start);
  const raw = src.slice(start + MARKER.length, end);

  // Model JSX whitespace rather than just collapsing it. A text child's leading
  // whitespace is dropped when it contains a newline, so `</u>` followed by a
  // newline and then `→` renders with NO space. Collapsing /\s+/ first would
  // silently insert a space JSX does not produce, and the test would then pass
  // over exactly the defect Prettier introduced in the Y3 chain.
  return (
    raw
      .replace(/(<\/?u>)\s*\n\s*/g, '$1')
      .replace(/<\/?u>/g, '')
      // An explicit {' '} is a real space and survives — which is why it is the
      // fix when a rewrap removes one.
      .replace(/\{' '\}/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

describe('the Y1 Námsleiðin chain', () => {
  it.each(CHAIN_FILES)('%s prints the whole chain', (file) => {
    expect(chainOf(file)).toBe(EXPECTED);
  });

  it('marks exactly one node as the current game in each file', () => {
    for (const file of CHAIN_FILES) {
      const src = readFileSync(join(repoRoot, file), 'utf8');
      const start = src.indexOf(MARKER);
      const segment = src.slice(start, src.indexOf('</div>', start));
      expect(segment.match(/<u>/g)?.length, file).toBe(1);
    }
  });

  it('names the games as the hub does, in the order the hub lists them', () => {
    const hub = readFileSync(join(repoRoot, 'apps/landing/src/pages/GamesHub.tsx'), 'utf8');
    const year = hub.slice(hub.indexOf("'1-ar': {"), hub.indexOf("'2-ar': {"));
    const cards = [
      ...year.matchAll(
        /title:\s*'([^']+)',\s*\n\s*description:[^\n]*\n\s*slug:\s*'[^']+',(\s*\n\s*year:)?/g
      ),
    ];
    // A card with `year:` opens another year's game and is no node of this year's line.
    const own = cards.filter((m) => !m[2]).map((m) => m[1]);
    expect(own.join(' → ')).toBe([AUTUMN, REVIEWS[0].title, SPRING, REVIEWS[1].title].join(' → '));
  });

  it.each(REVIEWS)('$title ends the line of its course', ({ file, line }) => {
    expect(chainOf(file)).toBe(`${line} → Upprifjun`);
    expect(`${AUTUMN} → ${SPRING}`).toBe(EXPECTED);
  });

  it('leaves the second-year game on the hub out of the line', () => {
    // EFNA2AT02 ends on rafeindaskipan, so the Year 1 hub carries a card for the second-year
    // Rafeindabygging (Siggi, 2026-12-23). His ruling was about the hub; the line is unchanged.
    const hub = readFileSync(join(repoRoot, 'apps/landing/src/pages/GamesHub.tsx'), 'utf8');
    const year = hub.slice(hub.indexOf("'1-ar': {"), hub.indexOf("'2-ar': {"));
    const autumn = year.slice(0, year.indexOf("code: 'EFNA2MH03'"));
    const borrowed = [...autumn.matchAll(/title:\s*'([^']+)',[^}]*?year:\s*'([^']+)'/g)];
    expect(borrowed.map((m) => [m[1], m[2]])).toEqual([['Rafeindabygging', '2-ar']]);
    expect(year.match(/year:\s*'/g)).toHaveLength(1);
    expect(EXPECTED).not.toContain('Rafeindabygging');
    // It is the autumn course's last game, as rafeindaskipan is in the course plan; the review follows.
    const titles = [...autumn.matchAll(/title:\s*'([^']+)'/g)].map((m) => m[1]);
    expect(titles.slice(-2)).toEqual(['Rafeindabygging', REVIEWS[0].title]);
  });

  it('covers every game the build script emits for 1-ar', () => {
    // So a future game cannot be added to the build and quietly skip the chain.
    const build = readFileSync(join(repoRoot, 'scripts/build-games.mjs'), 'utf8');
    const emitted = [...build.matchAll(/\['1-ar', '([a-z-]+)'/g)].map((m) => m[1]);
    expect(emitted.length).toBe(CHAIN_FILES.length + REVIEWS.length);
    for (const game of emitted) {
      expect(
        [...CHAIN_FILES, ...REVIEWS.map(({ file }) => file)].some((f) =>
          f.includes(`/1-ar/${game}/`)
        ),
        `${game} is built but has no chain-string entry here`
      ).toBe(true);
    }
  });
});
