import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Every game opens on its menu whatever its saved progress holds: nothing of the kind it
 * expects, a field lost, or a field of the wrong kind. A browser can hold any of these after
 * an old version of a game or a write cut short, and a student whose game will not open
 * cannot mend it.
 */
const GAMES_DIR = path.resolve(__dirname, '../../../../apps/games');
const GAMES = ['1-ar', '2-ar', '3-ar'].flatMap((year) =>
  readdirSync(path.join(GAMES_DIR, year))
    .filter((game) => existsSync(path.join(GAMES_DIR, year, game, 'src/App.tsx')))
    .map((game) => `${year}/${game}`)
);

const APPS = import.meta.glob<{ default: () => React.ReactNode }>(
  '../../../../apps/games/*/*/src/App.tsx'
);

/** What the clean save could have become. */
function damages(clean: string): string[] {
  const whole = ['{', 'null', '5', '"gamalt"', '[]', '{}'];
  const value: unknown = JSON.parse(clean);
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return whole;
  const fields = Object.keys(value).flatMap((key) => {
    const { [key]: _lost, ...rest } = value as Record<string, unknown>;
    return [rest, { ...value, [key]: null }, { ...value, [key]: 'gamalt' }];
  });
  return [...whole, ...fields.map((field) => JSON.stringify(field))];
}

/** The menu as a student sees it: its headings. */
const headings = () =>
  Array.from(document.querySelectorAll('h1, h2, h3')).map((heading) => heading.textContent);

describe('a game opens whatever its saved progress holds', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it('reads every game', () => {
    expect(GAMES.length).toBeGreaterThan(30);
    expect(Object.keys(APPS)).toHaveLength(GAMES.length);
  });

  it.each(GAMES)(
    '%s',
    async (game) => {
      const { default: App } = await APPS[`../../../../apps/games/${game}/src/App.tsx`]();
      render(<App />);
      const menu = headings();
      expect(menu.length).toBeGreaterThan(0);
      const saved = Object.keys(localStorage)
        .filter((key) => !key.startsWith('kvenno'))
        .map((key) => [key, localStorage.getItem(key) ?? ''] as const)
        .filter(([, value]) => /^[[{]/.test(value));
      cleanup();

      const broken: string[] = [];
      for (const [key, clean] of saved) {
        for (const damage of damages(clean)) {
          localStorage.clear();
          sessionStorage.clear();
          localStorage.setItem(key, damage);
          try {
            render(<App />);
            if (headings().join('|') !== menu.join('|')) broken.push(`${key}: ${damage}`);
          } catch {
            broken.push(`${key}: ${damage}`);
          }
          cleanup();
        }
      }
      expect(broken).toEqual([]);
    },
    60_000
  );
});
