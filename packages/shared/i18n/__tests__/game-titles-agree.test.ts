import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, it, expect } from 'vitest';

/**
 * A game has one name, and all three places it appears say the same thing.
 *
 * The three places a student meets a game's name:
 *
 *  1. the **hub card** in `apps/landing/src/pages/GamesHub.tsx` — how they find it
 *  2. the **browser tab**, `<title>` in the game's `index.html` — what a bookmark keeps
 *  3. the **in-game header**, `gameTitle` on the shared `Header`
 *
 * **Why this exists.** On 2026-09-19, ten of the twenty-two games disagreed with
 * themselves across those three. `3-ar/gas-law-challenge` was called
 * `Gas Law Challenge` — in English, against CLAUDE.md's first rule — at four
 * student-facing sites while its hub card said `Gaslögmál`.
 * `3-ar/buffer-recipe-creator`'s tab read `Púfferuppskrift`, carrying a term
 * banned since August into the one string every browser tab shows. Two games
 * carried two different names outright: `1-ar/molmassi` was `Mólhugtakið` on the
 * hub and `Molmassi Leikur` in its tab, and `1-ar/nafnakerfid` was `Nafnakerfið`
 * against `Nafnapör - Efnanöfn`. The rest drifted on mid-title capitals that
 * Icelandic does not take, a missing accent in `pH Titrun`, and three tabs
 * suffixed `| Kvennaskólinn` where nineteen used `- Kvennaskólinn`.
 *
 * **Siggi ruled the two real name conflicts on 2026-09-19 — `Mólhugtakið` and
 * `Nafnakerfið`, the hub-card name in both cases** — which is what made this test
 * writable. Until then it could not be, because it needs to know which name is
 * right; a test cannot settle a naming question, only hold one that is settled.
 *
 * The hub card is the source of truth here, since it is the only one of the
 * three a student sees before choosing the game.
 */

const repoRoot = join(__dirname, '..', '..', '..', '..');
const gamesRoot = join(repoRoot, 'apps', 'games');

/** Every tab title ends this way. Nineteen of the original twenty-two already did. */
const TAB_SUFFIX = ' - Kvennaskólinn';

/**
 * Games whose header may name something other than the game. None since 2026-12-22.
 * `2-ar/rafeindabygging` was the one: it set `gameTitle` per screen (`Skammtatölur`,
 * `Rafeindasmíð`, `Lotukerfi og rafeindir` and their `— Kennsla` variants). Its section
 * screens now open with a `SectionBar` naming the section (docs/game-ux-standard.md), and
 * its one Header, on the menu, names the game. A slug added here still has to earn it:
 * the last test below fails for one that sets a single title.
 */
const HEADER_EXEMPT = new Set<string>();

function hubCards(): Map<string, string> {
  const src = readFileSync(join(repoRoot, 'apps/landing/src/pages/GamesHub.tsx'), 'utf8');
  const cards = new Map<string, string>();
  // The description is read as a quoted string, not as the rest of its line: a long one is
  // wrapped onto a line of its own, and its card would otherwise drop out of this list.
  const re = /title:\s*'([^']+)',\s*\n\s*description:\s*'[^']*',\s*\n\s*slug:\s*'([^']+)'/g;
  for (const m of src.matchAll(re)) cards.set(m[2], m[1]);
  return cards;
}

function tsxFiles(dir: string): string[] {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.flatMap((e) => {
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'node_modules' || e.name === 'dist') return [];
      return tsxFiles(full);
    }
    return /\.tsx$/.test(e.name) && !/\.test\.tsx$/.test(e.name) ? [full] : [];
  });
}

interface Game {
  slug: string;
  tab: string | null;
  /** Header titles, as written: `gameTitle="…"`. */
  headers: string[];
  /** `gameTitle={…}` expressions, which this test cannot read: a variable, a ternary, a call. */
  opaque: string[];
}

/**
 * Any `gameTitle={…}`, so a title this test cannot read fails instead of being skipped.
 *
 * Every game writes its header title as a string since 2026-12-24, when the last translation
 * blocks went (Siggi: every game is in Icelandic only; `switcher-earns-its-place.test.ts`). Before that
 * up to ten games passed it through the translation hook, and until 2026-09-23 this test read
 * only the written form, so those ten were never checked: that is how `1-ar/takmarkandi`
 * shipped `Takmarkandi Hvarfefni` in its header while its hub card said `Takmarkandi hvarfefni`.
 */
const OPAQUE = /gameTitle=\{([^}]*)\}/g;

/** A directory with no index.html is not a game, so it drops out rather than failing. */
function readTabTitle(dir: string): string | null {
  try {
    return (
      readFileSync(join(dir, 'index.html'), 'utf8').match(/<title>(.*?)<\/title>/)?.[1] ?? null
    );
  } catch {
    return null;
  }
}

function games(): Game[] {
  return readdirSync(gamesRoot, { withFileTypes: true })
    .filter((y) => y.isDirectory() && /^\d-ar$/.test(y.name))
    .flatMap((y) =>
      readdirSync(join(gamesRoot, y.name), { withFileTypes: true })
        .filter((g) => g.isDirectory())
        .map((g) => {
          const dir = join(gamesRoot, y.name, g.name);
          const tab = readTabTitle(dir);
          const headers = new Set<string>();
          const opaque: string[] = [];
          for (const f of tsxFiles(join(dir, 'src'))) {
            const text = readFileSync(f, 'utf8');
            for (const m of text.matchAll(/gameTitle="([^"]+)"/g)) headers.add(m[1]);
            for (const m of text.matchAll(OPAQUE)) opaque.push(m[1].trim());
          }
          return { slug: g.name, tab, headers: [...headers], opaque };
        })
        .filter((g) => g.tab !== null)
    );
}

const CARDS = hubCards();
const GAMES = games();

describe('every game has one name', () => {
  it('finds every game and a hub card for each', () => {
    // 41 since the electives' two reviews, `upprifjun-rafefni` and `upprifjun-lifraen`, landed. The number is asserted rather
    // than derived so that a game which fails to register shows up here too.
    expect(GAMES.length).toBe(41);
    for (const g of GAMES) {
      expect(CARDS.get(g.slug), `${g.slug} has no card in GamesHub.tsx`).toBeDefined();
    }
  });

  it.each(GAMES.map((g) => [g.slug, g] as const))(
    '%s: the browser tab matches the hub card',
    (slug, game) => {
      const expected = `${CARDS.get(slug)}${TAB_SUFFIX}`;
      expect(
        game.tab,
        `${slug}/index.html's <title> disagrees with its hub card. The hub card wins — ` +
          'it is the only one of the three a student reads before choosing the game.'
      ).toBe(expected);
    }
  );

  it.each(
    GAMES.filter((g) => !HEADER_EXEMPT.has(g.slug) && g.headers.length > 0).map(
      (g) => [g.slug, g] as const
    )
  )('%s: the in-game header matches the hub card', (slug, game) => {
    expect(
      [...new Set(game.headers)],
      `${slug}'s Header gameTitle disagrees with its hub card`
    ).toEqual([CARDS.get(slug)]);
  });

  it('reads every header title: each is written as a string', () => {
    // The guard on the guard: a title passed as an expression is one the check above never
    // sees, so the game would drop out of it without a word.
    for (const g of GAMES.filter((x) => !HEADER_EXEMPT.has(x.slug))) {
      expect(g.opaque, `${g.slug} passes gameTitle an expression this test cannot read`).toEqual(
        []
      );
    }
    // Every game with a Header names itself in it. Einingakeðjan's menu was the last to
    // show a header without the name, and a game that stops passing one drops out above.
    const silent = GAMES.filter((g) => !HEADER_EXEMPT.has(g.slug) && g.headers.length === 0).map(
      (g) => g.slug
    );
    expect(silent, 'games whose Header carries no gameTitle this test can read').toEqual([]);
  });

  it('the header exemption is real, and is only used where it is earned', () => {
    // A game that collapses to a single gameTitle comes out of HEADER_EXEMPT
    // rather than keeping a waiver nothing needs, as rafeindabygging did.
    for (const slug of HEADER_EXEMPT) {
      const game = GAMES.find((g) => g.slug === slug);
      expect(game, `${slug} is exempt but is not a game`).toBeDefined();
      expect(
        game!.headers.length,
        `${slug} no longer sets gameTitle per screen — remove it from HEADER_EXEMPT`
      ).toBeGreaterThan(1);
    }
  });

  it('no name is English, and none carries the other suffix', () => {
    // The two specific shapes this test was written after. `Gas Law Challenge`
    // shipped for months; `| Kvennaskólinn` and `| Kvennó` split three tabs from
    // the other nineteen.
    for (const g of GAMES) {
      expect(g.tab, `${g.slug} kept the English title`).not.toMatch(/Gas Law Challenge/);
      expect(g.tab, `${g.slug} uses "|" where the suffix is " - Kvennaskólinn"`).not.toContain('|');
    }
  });
});
