import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * A student who lands on a game from a search engine has never seen the site, so every game leads
 * to its year's list of games: from the header, and from a visible link under Námsleiðin, since on
 * a phone the header's link is a bare arrow (Siggi, 2026-12-22). Until then the header went to the
 * year page, one step short of the list, and nothing else on the page was a link.
 */
const repoRoot = join(__dirname, '..', '..', '..', '..');
const gamesRoot = join(repoRoot, 'apps', 'games');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === '__tests__' || name === 'node_modules') return [];
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return name.endsWith('.tsx') ? [path] : [];
  });
}

const games = ['1-ar', '2-ar', '3-ar'].flatMap((year) =>
  readdirSync(join(gamesRoot, year))
    .filter((g) => existsSync(join(gamesRoot, year, g, 'src')))
    .map((g) => ({ year, game: `${year}/${g}` }))
);

describe('every game links to its year’s list of games', () => {
  it('finds all the games', () => {
    expect(games.length).toBeGreaterThanOrEqual(26);
  });

  it.each(games)('$game sends every header link to the list', ({ year, game }) => {
    const hrefs = sourceFiles(join(gamesRoot, game, 'src')).flatMap((f) =>
      [...readFileSync(f, 'utf8').matchAll(/backHref="([^"]*)"/g)].map((m) => m[1])
    );
    expect(hrefs.length).toBeGreaterThan(0);
    expect(new Set(hrefs)).toEqual(new Set([`/efnafraedi/${year}/games/`]));
  });

  it.each(games)('$game has the visible link after its Námsleiðin', ({ year, game }) => {
    const menu = sourceFiles(join(gamesRoot, game, 'src'))
      .map((f) => readFileSync(f, 'utf8'))
      .find((text) => text.includes('<strong>Námsleiðin:</strong>'));
    expect(menu, `${game} has no Námsleiðin line`).toBeDefined();
    const after = menu!.slice(menu!.indexOf('<strong>Námsleiðin:</strong>'));
    const href = after.match(/<MoreGamesLink\s[^>]*?href="([^"]*)"/)?.[1];
    expect(href).toBe(`/efnafraedi/${year}/games/`);
  });
});
