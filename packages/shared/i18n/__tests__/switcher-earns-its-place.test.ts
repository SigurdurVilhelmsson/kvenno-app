import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, it, expect } from 'vitest';

/**
 * No game has a language switcher, and the parts one was built from stay gone.
 *
 * **Siggi's ruling, 2026-12-24: "Remove it: Icelandic only".** The switcher and the English and
 * Polish text went from the nine games that still had one, so every game is in Icelandic only,
 * as the other seventeen already were. The shared parts went once nothing imported them: the
 * `LanguageSwitcher` component, the hooks `useGameI18n` and `useI18n`, and the three translation
 * files that stood beside `ordabok.md`.
 *
 * **The file keeps its name, and `STRIPPED` its name, because the games' READMEs point here.**
 * Until this ruling the rule was that a switcher had to earn its place. On 2026-09-19 all 20
 * games with translation wiring rendered a switcher and eight of them routed nothing through
 * `t()`: a student who picked English or Polish watched the control change and the page stay in
 * Icelandic. Those eight were stripped that day, the three title-only games on 2026-10-02
 * (decisions item 4), and the last nine now. No switcher earns a place any more, so the list
 * that named the stripped games is every game, read from disk, and a new game is in it from its
 * first commit.
 *
 * What a student's browser may still hold is the old choice, saved under one key. Nothing reads
 * it: the last check fails on any source that names the key, and each of the nine games has an
 * `icelandic-only.test.tsx` that plays it with `en` and `pl` saved.
 *
 * This file names the removed parts, so it must not scan itself; test files are left out of
 * every scan below.
 */

const repoRoot = join(__dirname, '..', '..', '..', '..');
const gamesRoot = join(repoRoot, 'apps', 'games');
const sharedRoot = join(repoRoot, 'packages', 'shared');

/** The names of what was removed, and the key the saved choice lives under. */
const REMOVED = [
  { what: 'LanguageSwitcher', pattern: /LanguageSwitcher/ },
  { what: 'useGameI18n', pattern: /useGameI18n/ },
  { what: 'useI18n', pattern: /useI18n/ },
  { what: 'createGameTranslations', pattern: /createGameTranslations/ },
  { what: 'the saved language key', pattern: /kvenno-language/ },
];

function sourceFiles(dir: string): string[] {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') return [];
      return sourceFiles(full);
    }
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

interface Game {
  id: string;
  root: string;
  files: string[];
}

function games(): Game[] {
  return readdirSync(gamesRoot, { withFileTypes: true })
    .filter((y) => y.isDirectory() && /^\d-ar$/.test(y.name))
    .flatMap((y) =>
      readdirSync(join(gamesRoot, y.name), { withFileTypes: true })
        .filter((g) => g.isDirectory())
        .map((g) => {
          const root = join(gamesRoot, y.name, g.name);
          return { id: `${y.name}/${g.name}`, root, files: sourceFiles(join(root, 'src')) };
        })
        .filter((g) => g.files.length > 0)
    );
}

const ALL = games();

/** Every game, as `year/game`. It was the list of stripped games while some kept a switcher. */
const STRIPPED = ALL.map((g) => g.id);

describe('no game has a language switcher', () => {
  it('finds the games to check, so it cannot silently cover nothing', () => {
    expect(ALL.length).toBeGreaterThanOrEqual(26);
  });

  it.each(STRIPPED)('%s stays stripped', (id) => {
    const game = ALL.find((g) => g.id === id)!;
    for (const file of game.files) {
      const text = readFileSync(file, 'utf8');
      for (const { what, pattern } of REMOVED) {
        expect(
          pattern.test(text),
          `${file.slice(repoRoot.length + 1)} names ${what}. Every game is in Icelandic only ` +
            '(Siggi, 2026-12-24): write the Icelandic where it is shown.'
        ).toBe(false);
      }
    }
    const translations = game.files.filter((f) => /[\\/]i18n\.tsx?$/.test(f));
    expect(
      translations.map((f) => f.slice(repoRoot.length + 1)),
      `${id} has a translation file again`
    ).toEqual([]);
  });

  it.each(STRIPPED)('%s declares its page Icelandic', (id) => {
    // The removed hook set the page's language as a student switched. The page's own
    // declaration is all there is now, and a screen reader picks its voice by it.
    const html = readFileSync(join(ALL.find((g) => g.id === id)!.root, 'index.html'), 'utf8');
    expect(html).toMatch(/<html lang="is">/);
  });

  it('the shared parts are gone', () => {
    expect(existsSync(join(sharedRoot, 'components', 'LanguageSwitcher'))).toBe(false);
    expect(existsSync(join(sharedRoot, 'hooks', 'useGameI18n.ts'))).toBe(false);
    expect(existsSync(join(sharedRoot, 'hooks', 'useI18n.ts'))).toBe(false);
    // `is.json`, `en.json` and `pl.json` stood here. No build copied them and nothing served
    // the address `useI18n` fetched them from.
    const translationFiles = readdirSync(join(sharedRoot, 'i18n')).filter((f) => /\.json$/.test(f));
    expect(translationFiles).toEqual([]);
  });

  it('nothing in the shared package names them or reads the saved choice', () => {
    const files = sourceFiles(sharedRoot);
    // Guards the scan: the shared package has well over a hundred source files.
    expect(files.length).toBeGreaterThan(100);
    const hits = files.flatMap((file) => {
      const text = readFileSync(file, 'utf8');
      return REMOVED.filter(({ pattern }) => pattern.test(text)).map(
        ({ what }) => `${file.slice(repoRoot.length + 1)}: ${what}`
      );
    });
    expect(hits).toEqual([]);
  });
});
