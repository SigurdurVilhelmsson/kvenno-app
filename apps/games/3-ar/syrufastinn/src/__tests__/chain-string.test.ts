import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, it, expect } from 'vitest';

/**
 * Every Y3 game prints its course's `Námsleiðin` chain, and adding a node means
 * editing all of them.
 *
 * `CLAUDE.md`'s "Adding a new game" step 4 says so, and nothing enforced it —
 * which is precisely the shape of defect this repo keeps finding: a rule written
 * down, followed once, and then silently half-applied. Miss one game and a
 * student sees two different course maps depending on which tile they opened.
 *
 * The strings are wrapped by Prettier at different points in each file, so the
 * comparison normalises whitespace and strips the `<u>…</u>` that marks the
 * game you are currently in.
 */

const repoRoot = join(__dirname, '../../../../../..');

/** The games of EFNA3JL05, the autumn course. */
const CHAIN_FILES = [
  'apps/games/3-ar/gas-law-challenge/src/components/MenuScreen.tsx',
  'apps/games/3-ar/jafnvaegisfasti/src/App.tsx',
  'apps/games/3-ar/equilibrium-shifter/src/App.tsx',
  'apps/games/3-ar/syrufastinn/src/App.tsx',
  'apps/games/3-ar/buffer-recipe-creator/src/App.tsx',
  'apps/games/3-ar/ph-titration/src/App.tsx',
  'apps/games/3-ar/leysnijafnvaegi/src/App.tsx',
  'apps/games/3-ar/thermodynamics-predictor/src/components/MenuScreen.tsx',
];

/**
 * The order is the order EFNA3JL05 teaches in (course plan, autumn 2026): gases,
 * equilibrium, acids and bases, then buffers, titrations and solubility, and
 * thermodynamics last. Until 2026-12-22 the line ran in the Icelandic book's
 * order, with Varmafræði fifth and pH Títrun ahead of Stuðpúðar, though pH Títrun
 * already used the buffer region; the hub ran in a third order, pH Títrun first.
 * The hub lists the cards in this order too, and a test below holds the two
 * together.
 */
const EXPECTED =
  'Gaslögmál → Jafnvægisfastinn → Hliðrun jafnvægis → Sýrufastinn → Stuðpúðar → pH Títrun → ' +
  'Leysnijafnvægi → Gibbs-orka';

/**
 * One node of the line is not the hub card's title, on purpose: the line
 * names the topic where the card names the game (`docs/REVIEW-QUEUE.md` C27
 * holds the open question of whether they should agree).
 */
const NODE_FOR_CARD: Record<string, string> = {
  Stuðpúðasmíði: 'Stuðpúðar',
};

/**
 * EFNA3RL05, the spring's elective, follows a line of its own. Two of its nodes are second-year
 * games, which print the line of their own year.
 */
const ELECTIVE_FILES = [
  'apps/games/3-ar/lotubundnir-eiginleikar/src/App.tsx',
  'apps/games/3-ar/galvaniker/src/App.tsx',
  'apps/games/3-ar/rafgreining/src/App.tsx',
  'apps/games/3-ar/kjarnahvorf/src/App.tsx',
  'apps/games/3-ar/helmingunartimi/src/App.tsx',
  'apps/games/3-ar/kjarnorka/src/App.tsx',
];
const ELECTIVE =
  'Rafeindabygging → Lotubundnir eiginleikar → Oxun og afoxun → Galvaníker → Rafgreining → Kjarnahvörf → Helmingunartími → Kjarnorka';

/**
 * EFNA3LÍ05, organic and biochemistry, runs in both terms. Its first weeks use sections made for
 * it in two second-year games, so its line begins on them, and so does the hub's list.
 */
const ORGANIC_FILES = [
  'apps/games/3-ar/lifraen-efnahvorf/src/App.tsx',
  'apps/games/3-ar/hendni/src/App.tsx',
  'apps/games/3-ar/sykrur/src/App.tsx',
  'apps/games/3-ar/fituefni/src/App.tsx',
  'apps/games/3-ar/protein/src/App.tsx',
];
const ORGANIC =
  'Lífræn nafnagift → VSEPR-rúmfræði → Lífræn efnahvörf → Hendni → Sykrur → Fituefni → Prótein';

/** The electives of the third year, each with the games built for it and its own line. */
const ELECTIVES = [
  { code: 'EFNA3RL05', files: ELECTIVE_FILES, line: ELECTIVE },
  { code: 'EFNA3LÍ05', files: ORGANIC_FILES, line: ORGANIC },
];

/**
 * Each course's mixed review (2027-01-01) stands last under its heading. It is no step of the
 * line, so the games do not name it; its own menu writes `Upprifjun` after the line.
 */
const REVIEWS = [
  {
    code: 'EFNA3JL05',
    file: 'apps/games/3-ar/upprifjun-jafnvaegi/src/App.tsx',
    line: EXPECTED,
  },
  {
    code: 'EFNA3RL05',
    file: 'apps/games/3-ar/upprifjun-rafefni/src/App.tsx',
    line: ELECTIVE,
  },
  {
    code: 'EFNA3LÍ05',
    file: 'apps/games/3-ar/upprifjun-lifraen/src/App.tsx',
    line: ORGANIC,
  },
];

const hub = readFileSync(join(repoRoot, 'apps/landing/src/pages/GamesHub.tsx'), 'utf8');
const titlesIn = (source: string) =>
  [...source.matchAll(/title:\s*'([^']+)',\s*\n\s*description:/g)].map((m) => m[1]);

/** The titles of one course's cards on the hub, in their order. */
function courseTitles(code: string): string[] {
  const from = hub.indexOf(`code: '${code}'`);
  expect(from, `the hub has no course ${code}`).toBeGreaterThan(-1);
  const next = hub.indexOf("code: '", from + 10);
  return titlesIn(hub.slice(from, next > -1 ? next : hub.indexOf('\n};', from)));
}

function chainOf(relative: string): string {
  const src = readFileSync(join(repoRoot, relative), 'utf8');
  const start = src.indexOf('<strong>Námsleiðin:</strong>');
  expect(start, `no chain string in ${relative}`).toBeGreaterThan(-1);
  const end = src.indexOf('</div>', start);
  const raw = src.slice(start + '<strong>Námsleiðin:</strong>'.length, end);

  // Model JSX whitespace rather than just collapsing it. A text child's leading
  // whitespace is dropped when it contains a newline, so `</u>` followed by a
  // newline and then `→` renders with NO space — which is exactly the defect
  // Prettier introduced in thermodynamics-predictor when it rewrapped this line.
  // Collapsing /\s+/ first would silently insert the space JSX does not.
  return (
    raw
      // Element followed by a newline then text: JSX drops that whitespace
      // entirely, so the two render flush against each other. Do this BEFORE
      // collapsing, or the collapse inserts a space JSX never produces.
      .replace(/(<\/?u>)\s*\n\s*/g, '$1')
      .replace(/<\/?u>/g, '')
      // An explicit {' '} is a real space and survives — which is exactly why
      // it is the fix for the case above.
      .replace(/\{' '\}/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

describe('the Y3 Námsleiðin chain', () => {
  it.each(CHAIN_FILES)('%s prints the whole chain', (file) => {
    expect(chainOf(file)).toBe(EXPECTED);
  });

  it.each(ELECTIVES.flatMap(({ files, line }) => files.map((file) => ({ file, line }))))(
    '$file prints the whole chain of its elective',
    ({ file, line }) => {
      expect(chainOf(file)).toBe(line);
    }
  );

  it('marks exactly one node as the current game in each file', () => {
    for (const file of [...CHAIN_FILES, ...ELECTIVES.flatMap(({ files }) => files)]) {
      const src = readFileSync(join(repoRoot, file), 'utf8');
      const start = src.indexOf('<strong>Námsleiðin:</strong>');
      const segment = src.slice(start, src.indexOf('</div>', start));
      expect(segment.match(/<u>/g)?.length, file).toBe(1);
    }
  });

  it('lists the games in the order the hub does', () => {
    const titles = courseTitles('EFNA3JL05');
    expect(titles.length).toBe(CHAIN_FILES.length + 1);
    expect(titles.pop()).toBe('Upprifjun í EFNA3JL05');
    expect(titles.map((title) => NODE_FOR_CARD[title] ?? title).join(' → ')).toBe(EXPECTED);
  });

  it.each(ELECTIVES)('lists the games of $code in the order of its line', ({ code, line }) => {
    expect(courseTitles(code).join(' → ')).toBe(`${line} → Upprifjun í ${code}`);
  });

  it.each(REVIEWS)('$file ends the line of its course', ({ file, line }) => {
    expect(chainOf(file)).toBe(`${line} → Upprifjun`);
  });

  it('covers every game the build script emits for 3-ar', () => {
    // So a future game cannot be added to the build and quietly skip the chain.
    const build = readFileSync(join(repoRoot, 'scripts/build-games.mjs'), 'utf8');
    const emitted = [...build.matchAll(/\['3-ar', '([a-z-]+)'/g)].map((m) => m[1]);
    const files = [
      ...CHAIN_FILES,
      ...ELECTIVES.flatMap((elective) => elective.files),
      ...REVIEWS.map(({ file }) => file),
    ];
    expect(emitted.length).toBe(files.length);
    for (const game of emitted) {
      expect(
        files.some((f) => f.includes(`/3-ar/${game}/`)),
        `${game} is built but has no chain-string entry here`
      ).toBe(true);
    }
  });
});
