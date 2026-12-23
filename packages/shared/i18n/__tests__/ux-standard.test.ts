import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, it, expect } from 'vitest';

/**
 * Every game that has been brought to `docs/game-ux-standard.md` stays on it.
 *
 * **Why this exists.** Siggi's ruling, 2026-12-22: all labs and games have one
 * consistent design and UX, so a student spends attention on the chemistry and
 * none on working out the interface. A count that day found the commit button
 * named four ways across the 26 games, the next button more than twenty, and
 * the hint three. A standard nobody enforces drifts the same way the glossary
 * did before `governed-terms.test.ts`.
 *
 * **What it checks, in a game listed in `ALIGNED`:**
 *
 * 1. no label the standard replaced (`Athuga svar`, `Næsta spurning`, …);
 * 2. no arrow on an action label;
 * 3. the menu is built from `MenuCard`, every section screen opens with
 *    `SectionBar`, and a screen that ends in a count ends in `ResultScreen`;
 * 4. no hand-written `Athuga`, `Næsta` or `Reyna aftur` button: they come from
 *    `PracticeActions` or `ActionButton`, which is what keeps their colour,
 *    order and double-tap guard the same everywhere.
 *
 * **What it cannot check.** That a screen is laid out as the standard says, or
 * that a view worth thinking about is behind a prediction. Those are review.
 *
 * A game joins `ALIGNED` in the change that aligns it. A game that is aligned
 * only in part lists its aligned files in `ALIGNED_FILES`.
 */

const repoRoot = join(__dirname, '..', '..', '..', '..');
const gamesRoot = join(repoRoot, 'apps', 'games');

/**
 * Games whose every screen follows the standard.
 *
 * A year's games go under its line. The lines keep two years' additions apart, so two pull
 * requests that each add a game merge without a conflict here.
 */
const ALIGNED = [
  // Year 1
  '1-ar/stilla-efnajofnur',
  '1-ar/reynsluformulur',
  '1-ar/utfellingarhvorf',
  '1-ar/lausnir',
  '1-ar/dimensional-analysis',
  '1-ar/lotukerfid',
  '1-ar/nafnakerfid',
  '1-ar/molmassi',
  '1-ar/einingakedjan',
  // Year 2
  '2-ar/kinetics',
  '2-ar/rafeindabygging',
  '2-ar/redox-reactions',
  '2-ar/lewis-structures',
  '2-ar/vsepr-geometry',
  '2-ar/intermolecular-forces',
  // Year 3
  '3-ar/gas-law-challenge',
  '3-ar/jafnvaegisfasti',
  '3-ar/equilibrium-shifter',
  '3-ar/syrufastinn',
  '3-ar/buffer-recipe-creator',
  '3-ar/ph-titration',
  '3-ar/leysnijafnvaegi',
  '3-ar/thermodynamics-predictor',
];

/**
 * Games in which nothing is counted: the control of every set stays live until it is right, so
 * each set ends `Lokið` (the standard, "A control that stays live"). Such a game has no screen
 * that reports a count, and is held to the other half of the rule instead: no screen reports
 * one, and its sets still end in `ResultScreen`.
 */
const NOTHING_COUNTED = ['1-ar/einingakedjan'];

/** Screens that follow it inside a game that does not yet, by path under `apps/games`. */
const ALIGNED_FILES: string[] = [
  '2-ar/hess-law/src/components/Varmabekkur.tsx',
  '2-ar/hess-law/src/components/TvaerLeidir.tsx',
  '2-ar/hess-law/src/components/TvaerLeidirViews.tsx',
  '2-ar/hess-law/src/components/KannaScreen.tsx',
  '2-ar/hess-law/src/components/KannaViews.tsx',
  '1-ar/takmarkandi/src/components/AlOgKopar.tsx',
  '1-ar/takmarkandi/src/components/AlOgKoparViews.tsx',
  '2-ar/organic-nomenclature/src/components/ChainScreen.tsx',
  '2-ar/organic-nomenclature/src/components/SkeletonView.tsx',
];

/** Labels the standard replaced, with the word that replaced each. */
const REPLACED: { pattern: RegExp; use: string }[] = [
  { pattern: /Athuga (svar|svör|svarið|efnin|jöfnuna|spá)/, use: 'Athuga' },
  { pattern: /Staðfesta/, use: 'Athuga' },
  { pattern: /Senda inn/, use: 'Athuga' },
  {
    pattern:
      /Næsta (spurning|efnajafna|jafna|lýsing|dæmi|verkefni|þraut|atriði|sameind|efni|hvarf|mæling)/,
    use: 'Næsta',
  },
  { pattern: /Næsti (liður|hluti)/, use: 'Næsta' },
  { pattern: /Halda áfram/, use: 'Áfram or Næsta' },
  { pattern: /(Sýna|Fá|Sjá) vísbendingu/, use: 'Vísbending' },
  { pattern: /Byrja (æfingar|æfingu|að æfa)/, use: 'Byrja' },
  { pattern: /Spila aftur|Byrja aftur|Byrja upp á nýtt/, use: 'Æfa aftur' },
  { pattern: /Til baka í (aðal)?valmyndina|Aftur í valmynd/, use: 'Til baka í valmynd' },
];

/** An arrow beside an action word: `Næsta →`, `← Næsta`. Only `← Til baka` carries one. */
const ARROW_ON_ACTION =
  /(Athuga|Næsta|Áfram|Byrja|Reyna aftur|Sjá niðurstöður|Æfa aftur)\s*(→|➜|»|&rarr;)/;

/** A button written by hand around one of the action row's words. */
const HAND_WRITTEN_ACTION =
  />\s*(Athuga|Næsta|Reyna aftur|Sjá niðurstöður)\s*<\/button>|\?\s*'(Næsta|Sjá niðurstöður)'\s*:/;

function sourceFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      return name === '__tests__' || name === 'node_modules' ? [] : sourceFiles(full);
    }
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : [];
  });
}

/** Drop comments: a comment may name a replaced label to say why it went. */
function withoutComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}

function hits(file: string, pattern: RegExp): string[] {
  return withoutComments(readFileSync(file, 'utf8'))
    .split('\n')
    .map((line, i) => ({ line, at: `${relative(repoRoot, file)}:${i + 1}` }))
    .filter(({ line }) => pattern.test(line))
    .map(({ at, line }) => `${at}  ${line.trim()}`);
}

const alignedFiles = [
  ...ALIGNED.flatMap((game) => sourceFiles(join(gamesRoot, game, 'src'))),
  ...ALIGNED_FILES.map((file) => join(gamesRoot, file)),
];

describe('the list of aligned games', () => {
  it('names games and files that exist', () => {
    for (const game of ALIGNED) {
      expect(existsSync(join(gamesRoot, game, 'src', 'App.tsx')), game).toBe(true);
    }
    for (const file of ALIGNED_FILES) {
      expect(existsSync(join(gamesRoot, file)), file).toBe(true);
    }
    // Guards against a path change turning every assertion below vacuous.
    expect(alignedFiles.length).toBeGreaterThanOrEqual(10);
  });

  it('agrees with the table in docs/game-ux-standard.md', () => {
    const standard = readFileSync(join(repoRoot, 'docs', 'game-ux-standard.md'), 'utf8');
    for (const game of ALIGNED) expect(standard, game).toContain(`\`${game}\``);
  });
});

describe('an aligned game uses the one word for each job', () => {
  it.each(REPLACED.map((entry) => [String(entry.pattern), entry] as const))(
    '%s',
    (_name, { pattern, use }) => {
      const found = alignedFiles.flatMap((file) => hits(file, pattern));
      expect(found, `use "${use}" (docs/game-ux-standard.md)`).toEqual([]);
    }
  );

  it('puts no arrow on an action label', () => {
    expect(alignedFiles.flatMap((file) => hits(file, ARROW_ON_ACTION))).toEqual([]);
  });
});

describe('an aligned game is built from the shared parts', () => {
  it('writes none of the action row by hand', () => {
    const found = alignedFiles.flatMap((file) => hits(file, HAND_WRITTEN_ACTION));
    expect(found, 'use PracticeActions or ActionButton from @shared/components').toEqual([]);
  });

  it.each(ALIGNED)('%s: the menu is MenuCard, with no card written as a button', (game) => {
    // The menu is in `App.tsx`, or in `components/MenuScreen.tsx` where a game keeps it there.
    const own = join(gamesRoot, game, 'src', 'components', 'MenuScreen.tsx');
    const menu = withoutComments(
      readFileSync(existsSync(own) ? own : join(gamesRoot, game, 'src', 'App.tsx'), 'utf8')
    );
    expect(menu).toMatch(/<MenuCard\b/);
    // A card is the element that carries `data-level-card`; none is a bare button.
    expect(menu).not.toMatch(/<button[^>]*data-level-card/s);
  });

  it.each(ALIGNED)('%s: every screen with a back control opens with SectionBar', (game) => {
    const screens = sourceFiles(join(gamesRoot, game, 'src', 'components')).filter((file) =>
      /\bonBack\b/.test(readFileSync(file, 'utf8'))
    );
    expect(screens.length).toBeGreaterThan(0);
    for (const file of screens) {
      const text = withoutComments(readFileSync(file, 'utf8'));
      expect(text, relative(repoRoot, file)).toMatch(/<SectionBar\b/);
      // The bar is the one back control: no second "Til baka" written beside it.
      expect(text, relative(repoRoot, file)).not.toMatch(/>\s*(←\s*)?Til baka\s*</);
    }
  });

  it.each(ALIGNED)('%s: a screen that reports a count ends in ResultScreen', (game) => {
    const screens = sourceFiles(join(gamesRoot, game, 'src', 'components'));
    const counted = screens.filter((file) =>
      /onComplete:\s*\(correct: number, total: number\)/.test(readFileSync(file, 'utf8'))
    );
    if (NOTHING_COUNTED.includes(game)) {
      // The waiver is still earned: nothing reports a count, and a set ends in the shared screen.
      expect(counted.map((file) => relative(repoRoot, file))).toEqual([]);
      expect(screens.some((file) => /<ResultScreen\b/.test(readFileSync(file, 'utf8')))).toBe(true);
      return;
    }
    expect(counted.length).toBeGreaterThan(0);
    for (const file of counted) {
      expect(readFileSync(file, 'utf8'), relative(repoRoot, file)).toMatch(/<ResultScreen\b/);
    }
  });
});

describe('the shared parts say the words the standard fixes', () => {
  const part = (name: string) =>
    readFileSync(join(repoRoot, 'packages', 'shared', 'components', 'Practice', name), 'utf8');

  it.each([
    ['PracticeActions.tsx', ['Athuga', 'Reyna aftur', 'Næsta', 'Sjá niðurstöður', 'Vísbending']],
    ['SectionBar.tsx', ['Til baka']],
    ['ResultScreen.tsx', ['Til baka í valmynd', 'Æfa aftur', 'Lokið']],
    [
      'PredictionStep.tsx',
      ['Spá', 'Sjá hvað gerist', 'Spáin stóðst', 'Spáin stóðst ekki', 'Áfram'],
    ],
    ['LabBench.tsx', ['Mæliblað']],
  ] as const)('%s', (name, words) => {
    const text = part(name);
    for (const word of words) expect(text, `${name}: ${word}`).toContain(word);
  });

  it('lists every one of those words in the standard', () => {
    const standard = readFileSync(join(repoRoot, 'docs', 'game-ux-standard.md'), 'utf8');
    for (const word of [
      'Athuga',
      'Reyna aftur',
      'Næsta',
      'Sjá niðurstöður',
      'Vísbending',
      'Til baka',
      'Til baka í valmynd',
      'Æfa aftur',
      'Byrja',
      'Áfram',
      'Sjá hvað gerist',
      'Spáin stóðst',
      'Spáin stóðst ekki',
      'Lokið',
      'Mæliblað',
      'Rétt!',
      'Rangt',
    ]) {
      expect(standard, word).toContain(`\`${word}\``);
    }
  });
});
