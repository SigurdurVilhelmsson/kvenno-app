// @vitest-environment jsdom
import { createElement, type ComponentType } from 'react';

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * What a part of a game is called, and where its card stands (Siggi, 2026-12-28).
 *
 * **Why this exists.** The sections were `Stig 1` to `Stig 3`, from when the games gave points,
 * with a `Stig 0` in two of them and `Skilja`, `Æfa`, `Beita` in six. None of those names says what
 * a section teaches. Siggi: "The "Stig" element is left over from earlier versions that were more
 * "gamified"." He approved a name and a place for every card, and `Viðfangsefni` for `leikir`.
 *
 * **What it holds**, by rendering each game's menu:
 *
 * 1. a part is named for its topic, and only the parts that build on each other carry a number,
 *    counted from 1 down the menu;
 * 2. a number and a colour go together, and every other card is Kanna, Nærmynd, Æfing or Tilraun;
 * 3. the bar of the screen a card opens says the card's own name.
 *
 * The rules are in `docs/game-ux-standard.md`, under Menu.
 */

const repoRoot = join(__dirname, '..', '..', '..', '..');
const gamesRoot = join(repoRoot, 'apps', 'games');

/** Every year: the approved names cover all the games. */
const YEARS = ['1-ar', '2-ar', '3-ar'];

const gamesOf = (year: string) =>
  readdirSync(join(gamesRoot, year)).filter((name) =>
    existsSync(join(gamesRoot, year, name, 'src', 'App.tsx'))
  );
const RENAMED = YEARS.flatMap((year) => gamesOf(year).map((name) => `${year}/${name}`));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      return name === '__tests__' || name === 'node_modules' ? [] : sourceFiles(full);
    }
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : [];
  });
}

/** The lines of a file outside comments, where a comment may say what a thing was called. */
function hits(file: string, pattern: RegExp): string[] {
  return readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1')
    .split('\n')
    .map((line, i) => ({ line, at: `${relative(repoRoot, file)}:${i + 1}` }))
    .filter(({ line }) => pattern.test(line))
    .map(({ at, line }) => `${at}  ${line.trim()}`);
}

describe('the words that went', () => {
  it('numbers no section with `Stig`, and names none `Skilja`, `Æfa` or `Beita`', () => {
    const files = RENAMED.flatMap((game) => sourceFiles(join(gamesRoot, game, 'src')));
    expect(files.length).toBeGreaterThan(100);
    expect(files.flatMap((file) => hits(file, /\bStig[iu]?r? ?[0-9]/))).toEqual([]);
    expect(files.flatMap((file) => hits(file, /['"`>](\d\. )?(Skilja|Æfa|Beita)['"`<]/))).toEqual(
      []
    );
  });

  it('calls the parts of a game `hlutar`, never `stigin`', () => {
    // Two sentences kept the plural when the numbered names went. `stig` alone is left to the
    // points of Keppnishamur and to `annars stigs jafna`; Hvarfhraði's `stigin` are reaction orders.
    const files = RENAMED.filter((game) => game !== '2-ar/kinetics').flatMap((game) =>
      sourceFiles(join(gamesRoot, game, 'src'))
    );
    const stigin = /(^|[^\p{L}])stig(in(?! þín)|unum|anna|inu)(?!\p{L})/iu;
    expect(files.flatMap((file) => hits(file, stigin))).toEqual([]);
  });

  it('says `í 3. hluta` to a student, not `part 3`, which is the code’s word', () => {
    // A rename by script put `Part 3 sýnir …` in four sentences of Year 2 on the way.
    const files = RENAMED.flatMap((game) => sourceFiles(join(gamesRoot, game, 'src')));
    const inIcelandic =
      /^(?!.*new Error).*[áéíóúýþæöð].*\b[Pp]arts? [1-4]\b|\b[Pp]arts? [1-4]\b.*[áéíóúýþæöð]/iu;
    expect(files.flatMap((file) => hits(file, inIcelandic))).toEqual([]);
  });

  it('calls a game a `viðfangsefni`, never a `leikur`', () => {
    const files = [
      ...['1-ar', '2-ar', '3-ar'].flatMap((year) =>
        gamesOf(year).flatMap((name) => [
          ...sourceFiles(join(gamesRoot, year, name, 'src')),
          join(gamesRoot, year, name, 'index.html'),
        ])
      ),
      ...sourceFiles(join(repoRoot, 'packages', 'shared', 'components')),
      ...sourceFiles(join(repoRoot, 'apps', 'landing', 'src', 'pages')),
    ];
    // Not `hlutverkaleikur`, `leikni` or `möguleiki`: the word alone, in any case and number.
    const leikur =
      /(^|[^\p{L}])leik(ur|i|s|inn|inum|sins|urinn|ir|ja|jum|irnir|ina|junum|janna)(?!\p{L})/iu;
    expect(files.flatMap((file) => hits(file, leikur))).toEqual([]);
  });

  it('calls a part a `hluti`, never an `áfangi`, which is a course at school', () => {
    const files = RENAMED.flatMap((game) => sourceFiles(join(gamesRoot, game, 'src')));
    const afangi = /(^|[^\p{L}])áfang(i|a|ar|ans|inn|anum|um|arnir|ana|anna|unum)(?!\p{L})/iu;
    expect(files.flatMap((file) => hits(file, afangi))).toEqual([]);
  });
});

/** The colour a card's border has, which is what `MenuCard` draws a tone with. A fifth part starts
 * the four over. */
const NUMBER_COLOURS = ['blue', 'green', 'purple', 'orange'];
const cardsOf = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>('button.game-card.border-4')].map((card) => ({
    card,
    title: card.querySelector('.text-xl.font-bold')!.textContent!,
    colour: card.className.match(/border-([a-z]+)-[45]00/)![1],
    dashed: card.className.includes('border-dashed'),
  }));

const load = async (game: string) =>
  ((await import(join(gamesRoot, game, 'src', 'App.tsx'))) as { default: ComponentType }).default;

describe.each(RENAMED)('the menu of %s', (game) => {
  let App: ComponentType;
  beforeAll(async () => {
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.scrollBy = vi.fn() as unknown as typeof window.scrollBy;
    // pH Títrun's curve measures its own box, which jsdom has no observer for.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    App = await load(game);
  }, 30_000);
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('numbers its parts from 1 down the menu, each in its number’s colour', () => {
    const cards = cardsOf(render(createElement(App)).container);
    // Hliðrun jafnvægis has two, a demonstration and its practice mode, and no numbered part.
    expect(cards.length).toBeGreaterThan(1);
    const numbered = cards.filter(({ title }) => /^\d/.test(title));
    expect(numbered.map(({ title }) => title.match(/^\d+\. (?=\p{L})/u)?.[0])).toEqual(
      numbered.map((_, i) => `${i + 1}. `)
    );
    expect(numbered.map(({ colour }) => colour)).toEqual(
      numbered.map((_, i) => NUMBER_COLOURS[i % NUMBER_COLOURS.length])
    );
    // Every other card is one of the four kinds: amber, or dashed.
    for (const { title, colour, dashed } of cards) {
      if (/^\d/.test(title)) expect(dashed, title).toBe(false);
      // The practice mode of Hliðrun jafnvægis is its one part, so there is nothing to number.
      else if (title === 'Æfingahamur') expect(numbered).toEqual([]);
      else expect(colour === 'amber' || dashed, title).toBe(true);
    }
    expect(new Set(cards.map(({ title }) => title)).size).toBe(cards.length);
  });

  it('opens each card on a screen with the card’s own name', async () => {
    const count = cardsOf(render(createElement(App)).container).length;
    cleanup();
    for (let i = 0; i < count; i++) {
      const { container } = render(createElement(App));
      const { card, title } = cardsOf(container)[i];
      fireEvent.click(card);
      // Some games fade the menu out before the screen comes in.
      await vi.waitFor(() => expect(container.querySelector('h1')?.textContent, title).toBe(title));
      cleanup();
      localStorage.clear();
    }
  });
});
