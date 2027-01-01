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
  '1-ar/takmarkandi',
  '1-ar/upprifjun-mol',
  // Year 2
  '2-ar/kinetics',
  '2-ar/rafeindabygging',
  '2-ar/redox-reactions',
  '2-ar/lewis-structures',
  '2-ar/vsepr-geometry',
  '2-ar/intermolecular-forces',
  '2-ar/hess-law',
  '2-ar/organic-nomenclature',
  '2-ar/upprifjun-orka',
  // Year 3
  '3-ar/gas-law-challenge',
  '3-ar/jafnvaegisfasti',
  '3-ar/equilibrium-shifter',
  '3-ar/syrufastinn',
  '3-ar/buffer-recipe-creator',
  '3-ar/ph-titration',
  '3-ar/leysnijafnvaegi',
  '3-ar/lotubundnir-eiginleikar',
  '3-ar/galvaniker',
  '3-ar/rafgreining',
  '3-ar/kjarnahvorf',
  '3-ar/helmingunartimi',
  '3-ar/kjarnorka',
  '3-ar/thermodynamics-predictor',
  '3-ar/lifraen-efnahvorf',
  '3-ar/hendni',
  '3-ar/sykrur',
  '3-ar/fituefni',
  '3-ar/protein',
  '1-ar/upprifjun-efni',
  '3-ar/upprifjun-jafnvaegi',
  '3-ar/upprifjun-rafefni',
  '3-ar/upprifjun-lifraen',
];

/** Screens that follow it inside a game that does not yet, by path under `apps/games`. */
const ALIGNED_FILES: string[] = [];

/** Labels the standard replaced, with the word that replaced each. */
const REPLACED: { pattern: RegExp; use: string }[] = [
  { pattern: /Athuga (svar|svör|svarið|efnin|jöfnuna|spá)/, use: 'Athuga' },
  { pattern: /Staðfesta/, use: 'Athuga' },
  { pattern: /Senda inn/, use: 'Athuga' },
  // A phone has no click.
  { pattern: /[Ss]melltu/, use: 'Ýttu á' },
  { pattern: /[⁺⁻] jón/, use: 'a hyphen: H⁺-jónir' },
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
  // One name for one thing in every game (the clarity review, 2026-12-26).
  { pattern: /[Bb]orðsalt/, use: 'matarsalt, the book’s word' },
  { pattern: /Haber-(ferl|aðferð)/, use: 'Haber-Bosch-ferlið, the book’s word' },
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

/**
 * A game may take its menu and the shape of its counted sections from
 * `packages/shared/components/Sections/`. What a game's own files are held to is then held there.
 */
const sharedSections = join(repoRoot, 'packages', 'shared', 'components', 'Sections');
const read = (file: string) => withoutComments(readFileSync(file, 'utf8'));

/** The mixed reviews, one a course: a menu and the shared `ReviewSection`, with no screen of their own. */
const REVIEWS = [
  '3-ar/upprifjun-jafnvaegi',
  '1-ar/upprifjun-efni',
  '1-ar/upprifjun-mol',
  '2-ar/upprifjun-orka',
  '3-ar/upprifjun-rafefni',
  '3-ar/upprifjun-lifraen',
];
const WITH_SCREENS = ALIGNED.filter((game) => !REVIEWS.includes(game));

describe('an aligned game is built from the shared parts', () => {
  it('has a shared menu and counted section that keep to the standard', () => {
    const menu = read(join(sharedSections, 'menu.tsx'));
    expect(menu).toMatch(/<MenuCard\b/);
    expect(menu).toMatch(/<MenuProgress\b/);
    expect(menu).not.toMatch(/<button\b/);
    const section = read(join(sharedSections, 'Section.tsx'));
    expect(section).toMatch(/<SectionBar\b/);
    expect(section).toMatch(/<ResultScreen\b/);
    const files = sourceFiles(sharedSections);
    expect(files.length).toBeGreaterThan(3);
    expect(files.flatMap((file) => hits(file, HAND_WRITTEN_ACTION))).toEqual([]);
    for (const { pattern } of REPLACED)
      expect(files.flatMap((file) => hits(file, pattern))).toEqual([]);
  });

  it('writes none of the action row by hand', () => {
    const found = alignedFiles.flatMap((file) => hits(file, HAND_WRITTEN_ACTION));
    expect(found, 'use PracticeActions or ActionButton from @shared/components').toEqual([]);
  });

  it('answers one press of Enter, never the repeats of a key held down', () => {
    // A block that acts as a button takes Enter and Space alike, and says `if (!e.repeat)`.
    const found = alignedFiles
      .flatMap((file) => hits(file, /\.key [!=]== 'Enter'/))
      .filter((hit) => !hit.includes("' '"));
    expect(found, 'use isEnterPress from @shared/utils').toEqual([]);
  });

  it.each(ALIGNED)('%s: the menu is MenuCard, with no card written as a button', (game) => {
    // The menu is in `App.tsx`, or in `components/MenuScreen.tsx` where a game keeps it there.
    const own = join(gamesRoot, game, 'src', 'components', 'MenuScreen.tsx');
    const menu = withoutComments(
      readFileSync(existsSync(own) ? own : join(gamesRoot, game, 'src', 'App.tsx'), 'utf8')
    );
    expect(menu).toMatch(/<(MenuCard|SectionCards)\b/);
    // A card is the element that carries `data-level-card`; none is a bare button.
    expect(menu).not.toMatch(/<button[^>]*data-level-card/s);
  });

  it.each(ALIGNED)('%s: the menu starts over in one way', (game) => {
    // `MenuReset` asks before it clears. Some games cleared on one press, four opened a
    // browser's own dialog, and four offered no way (the clarity review, 2026-12-26).
    const text = menuFiles(game)
      .map((file) => withoutComments(readFileSync(file, 'utf8')))
      .join('\n');
    expect(text).toMatch(/<(Menu(Progress|Reset)|SectionsDone)\b/);
    const screens = sourceFiles(join(gamesRoot, game, 'src'));
    expect(screens.flatMap((file) => hits(file, /\b(window\.)?confirm\(/))).toEqual([]);
  });

  it.each(REVIEWS)(
    '%s: a mixed review is the shared ReviewSection and no screen of its own',
    (game) => {
      const app = readFileSync(join(gamesRoot, game, 'src', 'App.tsx'), 'utf8');
      expect(app).toMatch(/<ReviewSection\b/);
      expect(sourceFiles(join(gamesRoot, game, 'src', 'components'))).toEqual([]);
      const shared = join(repoRoot, 'packages/shared/components/Sections/Review.tsx');
      expect(readFileSync(shared, 'utf8')).toMatch(/<CountedSection\b/);
    }
  );

  it.each(WITH_SCREENS)('%s: every screen with a back control opens with SectionBar', (game) => {
    // `SectionProps` and `UncountedProps` are the shared types that carry `onBack`, for a screen
    // that hands it on to a shared one.
    const screens = sourceFiles(join(gamesRoot, game, 'src', 'components')).filter((file) =>
      /\bonBack\b|\b(SectionProps|UncountedProps)\b/.test(readFileSync(file, 'utf8'))
    );
    expect(screens.length).toBeGreaterThan(0);
    for (const file of screens) {
      const text = withoutComments(readFileSync(file, 'utf8'));
      expect(text, relative(repoRoot, file)).toMatch(
        /<(SectionBar|PaperSection|ItemPractice|TaughtSection|UncountedPages|CountedSection)\b/
      );
      // The bar is the one back control: no second "Til baka" written beside it.
      expect(text, relative(repoRoot, file)).not.toMatch(/>\s*(←\s*)?Til baka\s*</);
    }
  });

  it.each(WITH_SCREENS)('%s: a screen that reports a count ends in ResultScreen', (game) => {
    const screens = sourceFiles(join(gamesRoot, game, 'src', 'components'));
    // `SectionProps` is the shared type that carries `onComplete`. `ItemPractice`, `TaughtSection`
    // and `CountedSection` end in the result screen themselves.
    const counted = screens.filter((file) =>
      /onComplete:\s*\(correct: number, total: number\)|\bSectionProps\b[^;]*from '@shared\/components(\/Sections)?'/.test(
        readFileSync(file, 'utf8')
      )
    );
    expect(counted.length).toBeGreaterThan(0);
    for (const file of counted) {
      expect(readFileSync(file, 'utf8'), relative(repoRoot, file)).toMatch(
        /<(ResultScreen|ItemPractice|TaughtSection|CountedSection)\b/
      );
    }
  });
});

/**
 * What means what (docs/game-ux-standard.md, 2026-12-26). `MenuCard` carries the word and the
 * icon of Kanna, Nærmynd and Tilraun, so the three mean one thing on every menu. Until then 🔬
 * was Nærmynd in some games and the third section in others, 🔎 stood for both Kanna and Nærmynd, and 🧪
 * marked a lab, a section on acids and a practice.
 */
const RESERVED_ICON = /🔎|🔍|🔬|🧪|⚗/u;

/** The files a game's menu is written in: its cards, and the lists the cards are made from. */
function menuFiles(game: string): string[] {
  const own = ['App.tsx', 'components/MenuScreen.tsx', 'data/levels.ts', 'levels.ts']
    .map((file) => join(gamesRoot, game, 'src', file))
    .filter((file) => existsSync(file));
  const shared = own.some((file) => /<SectionCards\b/.test(readFileSync(file, 'utf8')));
  return shared ? [...own, join(sharedSections, 'menu.tsx')] : own;
}

/** The opening tag of every `MenuCard` in a file, props and all. */
function menuCardTags(text: string): string[] {
  const found: string[] = [];
  for (
    let from = text.indexOf('<MenuCard');
    from >= 0;
    from = text.indexOf('<MenuCard', from + 1)
  ) {
    let depth = 0;
    for (let at = from; at < text.length; at++) {
      if (text[at] === '{') depth++;
      else if (text[at] === '}') depth--;
      else if (text[at] === '>' && depth === 0 && text[at - 1] !== '=') {
        found.push(text.slice(from, at + 1));
        break;
      }
    }
  }
  return found;
}

describe('a card means the same on every menu', () => {
  it.each(ALIGNED)('%s: 🔎, 🔬 and 🧪 come from MenuCard alone', (game) => {
    const files = menuFiles(game);
    expect(files.length).toBeGreaterThan(0);
    expect(files.flatMap((file) => hits(file, RESERVED_ICON))).toEqual([]);
  });

  it.each(ALIGNED)('%s: Kanna, Nærmynd and Tilraun take no icon of the game’s own', (game) => {
    const tags = menuFiles(game).flatMap((file) =>
      menuCardTags(withoutComments(readFileSync(file, 'utf8')))
    );
    expect(tags.length).toBeGreaterThan(0);
    const kinds = tags.filter((tag) => /tone="(kanna|naermynd|tilraun)"/.test(tag));
    expect(kinds.filter((tag) => /\bicon=/.test(tag))).toEqual([]);
    // And no card writes the kind's word over its title itself.
    expect(tags.filter((tag) => /\beyebrow=/.test(tag))).toEqual([]);
  });
});

/**
 * A class the shared `OptionList` sets on an option itself: alignment, size and weight (and
 * `justify-*`, which does nothing there, since the label fills the option). Handed in through
 * `optionClassName`, such a class loses: of two classes that set one property the later one in
 * the built stylesheet wins, whatever their order in the attribute, and that is the option's own
 * (`text-left` after `text-center`, `text-sm` after `text-lg`, `font-semibold` after
 * `font-bold`). Nothing fails when it loses, so five Year 2 screens and three Year 3 ones showed
 * short answers at the left edge in 14 px while their source asked for them centred and larger
 * (measured in a browser, 2026-12-23). `centered` and `large` on the list choose the class
 * instead. A class under another variant (`phone:px-2`) is the caller's own and passes; `sm:` is
 * held too, since the option has an `sm:` size.
 *
 * Padding is the same trap: the option's is `px-3 py-2`. A bare `p-3` comes before both in the
 * stylesheet and changes nothing, and a bare `px-2` or `py-1` loses to the larger one that comes
 * after it. A larger one (`py-3`) does win, and so does any padding under a variant
 * (`phone:py-1`, `sm:p-4`).
 */
const OPTION_OWN_CLASS =
  /^(sm:)?(text-(left|center|right|justify|start|end|xs|sm|base|lg|xl|\dxl)|font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)|justify-[a-z-]+)$/;

/** Bare padding that changes nothing beside the option's `px-3 py-2`. */
function losingPadding(word: string): boolean {
  const match = /^(p|px|py)-([\d.]+)$/.exec(word);
  if (!match) return false;
  const size = Number(match[2]);
  return match[1] === 'p' || size <= (match[1] === 'px' ? 3 : 2);
}

const optionLoses = (word: string) => OPTION_OWN_CLASS.test(word) || losingPadding(word);

/**
 * Screens that still hand such classes over while a pull request open beside this one moves
 * them: a line allows those words in that file and no others, and goes once the screen is moved.
 * Empty since Takmarkandi hvarfefni's parts 1 and 3 took the props; keep it so.
 */
const OPTION_CLASS_PENDING: Record<string, string[]> = {};

/** What is written after each `optionClassName=` in a file: a string, or a `{…}` expression. */
function optionClassValues(text: string): { value: string; line: number }[] {
  const found: { value: string; line: number }[] = [];
  const marker = /\boptionClassName=/g;
  for (let match = marker.exec(text); match; match = marker.exec(text)) {
    const start = match.index + match[0].length;
    let end = start;
    if (text[start] === '{') {
      let depth = 0;
      for (; end < text.length; end++) {
        if (text[end] === '{') depth++;
        else if (text[end] === '}' && --depth === 0) break;
      }
    } else {
      end = text.indexOf(text[start], start + 1);
    }
    found.push({
      value: text.slice(start, end + 1),
      line: text.slice(0, match.index).split('\n').length,
    });
  }
  return found;
}

/** Every game's source, aligned or not: the shared list can be used anywhere. */
const allGameFiles = readdirSync(gamesRoot)
  .filter((year) => /^\d-ar$/.test(year))
  .flatMap((year) =>
    readdirSync(join(gamesRoot, year)).flatMap((game) =>
      sourceFiles(join(gamesRoot, year, game, 'src'))
    )
  );

describe('an option list is aligned and sized by its props', () => {
  it('reads the classes written after optionClassName, in a string or an expression', () => {
    const text = [
      '<OptionList optionClassName="font-mono text-lg" />',
      '<OptionList',
      "  optionClassName={short ? 'justify-center text-center' : 'phone:px-2'}",
      '/>',
    ].join('\n');
    const values = optionClassValues(text);
    expect(values.map(({ line }) => line)).toEqual([1, 3]);
    const words = values.flatMap(({ value }) => value.split(/[\s'"`{}()]+/));
    expect(words.filter((word) => OPTION_OWN_CLASS.test(word))).toEqual([
      'text-lg',
      'justify-center',
      'text-center',
    ]);
    // Another variant's class is the caller's own; the option has an `sm:` size of its own.
    expect(OPTION_OWN_CLASS.test('phone:text-[13px]')).toBe(false);
    expect(OPTION_OWN_CLASS.test('phone:aria-[checked=false]:hidden')).toBe(false);
    expect(OPTION_OWN_CLASS.test('sm:text-lg')).toBe(true);
    expect(OPTION_OWN_CLASS.test('font-mono')).toBe(false);
    // Bare padding no larger than the option's `px-3 py-2` changes nothing, and `p-*` never does.
    for (const lost of ['p-3', 'p-4', 'px-2', 'px-3', 'py-1', 'py-2']) {
      expect(optionLoses(lost), lost).toBe(true);
    }
    for (const kept of ['py-3', 'py-2.5', 'px-4', 'phone:py-1', 'phone:px-2', 'sm:p-4', 'pt-1']) {
      expect(optionLoses(kept), kept).toBe(false);
    }
  });

  it('hands optionClassName no alignment, size, weight or bare padding, which would lose', () => {
    const found = allGameFiles.flatMap((file) => {
      const path = relative(gamesRoot, file);
      const pending = OPTION_CLASS_PENDING[path] ?? [];
      return optionClassValues(withoutComments(readFileSync(file, 'utf8'))).flatMap(
        ({ value, line }) =>
          value
            .split(/[\s'"`{}()]+/)
            .filter((word) => optionLoses(word) && !pending.includes(word))
            .map((word) => `${relative(repoRoot, file)}:${line}  ${word}`)
      );
    });
    expect(
      found,
      'use centered and large on OptionList or put the class on the label; padding under a variant'
    ).toEqual([]);
  });
});

describe('the shared parts say the words the standard fixes', () => {
  const part = (name: string) =>
    readFileSync(join(repoRoot, 'packages', 'shared', 'components', 'Practice', name), 'utf8');

  it.each([
    [
      'PracticeActions.tsx',
      [
        'Athuga',
        'Reyna aftur',
        'Næsta',
        'Sjá niðurstöður',
        'Vísbending',
        'Sýna útreikninginn',
        '(svarið telst þá ekki með)',
        'Sýna svarið',
      ],
    ],
    ['SectionBar.tsx', ['Til baka']],
    ['ResultScreen.tsx', ['Til baka í valmynd', 'Æfa aftur', 'Lokið', 'Opna ítarefni']],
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
      'Sýna útreikninginn (svarið telst þá ekki með)',
      'Sýna svarið (svarið telst þá ekki með)',
      'Til baka',
      'Til baka í valmynd',
      'Æfa aftur',
      'Opna ítarefni',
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

/**
 * A right answer that a hint kept from counting says so in one of three
 * sentences (Siggi, 2026-12-23: after a hint that leaves only arithmetic the
 * item is not counted). One wording in every game, so a student who has met it
 * once knows it. The check reads line by line: a sentence is one string.
 */
const HINT_NOT_COUNTED = [
  'Vísbendingin sýndi útreikninginn, svo svarið telst ekki með.',
  'Vísbendingin gaf svarið, svo svarið telst ekki með.',
  'Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.',
];

describe('a right answer that a hint kept from counting', () => {
  const said = allGameFiles.flatMap((file) => hits(file, /ísbending.*telst ekki með/i));

  it('is told so in one of the three fixed sentences, in every game', () => {
    const other = said.filter((hit) => !HINT_NOT_COUNTED.some((fixed) => hit.includes(fixed)));
    expect(other).toEqual([]);
  });

  it('finds each of the three in a game, so the check reads real lines', () => {
    for (const fixed of HINT_NOT_COUNTED) {
      expect(
        said.some((hit) => hit.includes(fixed)),
        fixed
      ).toBe(true);
    }
  });

  it('is listed, word for word, in the standard', () => {
    const standard = readFileSync(join(repoRoot, 'docs', 'game-ux-standard.md'), 'utf8');
    for (const fixed of HINT_NOT_COUNTED) expect(standard, fixed).toContain(`\`${fixed}\``);
  });
});

/**
 * The hint that keeps an answer from counting says so on its button before it
 * opens (Siggi, 2026-12-24): the shared `HintButton` with `costs`. The games in
 * `WARNING_OWED` said one of the three sentences before that ruling and do not
 * warn yet. A game leaves the list in the change that gives its button `costs`,
 * and a game that starts saying one of the sentences must warn from the start.
 */
const WARNING_OWED: string[] = [];

describe('a hint that keeps the answer from counting warns on its button', () => {
  const gameOf = (file: string) => relative(gamesRoot, file).split(/[\\/]/).slice(0, 2).join('/');
  const says = (pattern: RegExp) =>
    new Set(allGameFiles.filter((file) => hits(file, pattern).length > 0).map(gameOf));
  const uncounted = says(/ísbending.*telst ekki með/i);
  const warns = says(/<HintButton\b[^>]*\bcosts=|\bcosts=\{/);

  it('in every game that says a hint kept an answer from counting, but those still owed', () => {
    const silent = [...uncounted].filter((game) => !warns.has(game)).sort();
    expect(silent).toEqual([...WARNING_OWED].sort());
  });

  it('keeps no game on the owed list once its button warns', () => {
    expect(WARNING_OWED.filter((game) => warns.has(game))).toEqual([]);
  });
});
