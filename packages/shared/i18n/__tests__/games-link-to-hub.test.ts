import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * A student who lands on a game from a search engine has never seen the site, so every game leads
 * to its year's list of games: from the header, and from a visible link under Námsleiðin, since on
 * a phone the header's link is a bare arrow (Siggi, 2026-12-22). Until then the header went to the
 * year page, one step short of the list, and nothing else on the page was a link.
 *
 * Four games stand on more lists than their own (`year:` on the card in `GamesHub.tsx`): the Year 1
 * hub carries a card for the second-year Rafeindabygging (Siggi, 2026-12-23), and the Year 3 hub
 * one for it and one for Oxun og afoxun, under the elective EFNA3RL05, and one each for Lífræn
 * nafnagift and VSEPR-rúmfræði, under EFNA3LÍ05. Such a game leads
 * back to the list the student came from, so its two links take one value, and its source names
 * the lists of exactly the years whose hub carries it. The game's own test holds which list a
 * visit gets.
 */
const repoRoot = join(__dirname, '..', '..', '..', '..');
const gamesRoot = join(repoRoot, 'apps', 'games');
const hub = readFileSync(join(repoRoot, 'apps', 'landing', 'src', 'pages', 'GamesHub.tsx'), 'utf8');
const YEARS = ['1-ar', '2-ar', '3-ar'];

function hubBlock(year: string): string {
  const from = hub.indexOf(`'${year}': {`);
  const next = YEARS[YEARS.indexOf(year) + 1];
  return hub.slice(from, next ? hub.indexOf(`'${next}': {`) : hub.indexOf('\n};', from));
}

/** The other years whose hub carries a card for this game. */
function otherHubs(year: string, slug: string): string[] {
  const card = new RegExp(`slug:\\s*'${slug}',\\s*\\n\\s*year:\\s*'${year}'`);
  return YEARS.filter((y) => y !== year && card.test(hubBlock(y)));
}

const listOf = (year: string) => `/efnafraedi/${year}/games/`;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === '__tests__' || name === 'node_modules') return [];
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return name.endsWith('.tsx') ? [path] : [];
  });
}

const games = YEARS.flatMap((year) =>
  readdirSync(join(gamesRoot, year))
    .filter((g) => existsSync(join(gamesRoot, year, g, 'src')))
    .map((g) => ({ year, game: `${year}/${g}`, others: otherHubs(year, g) }))
);

describe('every game links to its year’s list of games', () => {
  it('finds all the games', () => {
    expect(games.length).toBeGreaterThanOrEqual(26);
  });

  it('finds the games that stand on more than one list', () => {
    expect(games.filter((g) => g.others.length > 0)).toEqual([
      { year: '2-ar', game: '2-ar/organic-nomenclature', others: ['3-ar'] },
      { year: '2-ar', game: '2-ar/rafeindabygging', others: ['1-ar', '3-ar'] },
      { year: '2-ar', game: '2-ar/redox-reactions', others: ['3-ar'] },
      { year: '2-ar', game: '2-ar/vsepr-geometry', others: ['3-ar'] },
    ]);
  });

  it.each(games)('$game sends every header link to the list', ({ year, game, others }) => {
    const sources = sourceFiles(join(gamesRoot, game, 'src')).map((f) => readFileSync(f, 'utf8'));
    const hrefs = sources.flatMap((text) =>
      [...text.matchAll(/backHref="([^"]*)"/g)].map((m) => m[1])
    );
    if (others.length === 0) {
      expect(hrefs.length).toBeGreaterThan(0);
      expect(new Set(hrefs)).toEqual(new Set([listOf(year)]));
      return;
    }
    const named = sources.flatMap((text) =>
      [...text.matchAll(/['"](\/efnafraedi\/\d-ar\/games\/)['"]/g)].map((m) => m[1])
    );
    expect(new Set([...named, ...hrefs])).toEqual(new Set([year, ...others].map(listOf)));
  });

  it.each(games)('$game has the visible link after its Námsleiðin', ({ year, game, others }) => {
    const menu = sourceFiles(join(gamesRoot, game, 'src'))
      .map((f) => readFileSync(f, 'utf8'))
      .find((text) => text.includes('<strong>Námsleiðin:</strong>'));
    expect(menu, `${game} has no Námsleiðin line`).toBeDefined();
    const after = menu!.slice(menu!.indexOf('<strong>Námsleiðin:</strong>'));
    if (others.length === 0) {
      const href = after.match(/<MoreGamesLink\s[^>]*?href="([^"]*)"/)?.[1];
      expect(href).toBe(listOf(year));
      return;
    }
    // The header's link and the visible one take the same value.
    const value = after.match(/<MoreGamesLink\s[^>]*?href=\{(\w+)\}/)?.[1];
    expect(value, `${game}: the visible link takes no value`).toBeDefined();
    expect(menu).toContain(`backHref={${value}}`);
  });
});
