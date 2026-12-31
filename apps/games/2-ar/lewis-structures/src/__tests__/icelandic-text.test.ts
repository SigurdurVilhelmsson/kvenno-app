import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * Wording this game shipped and must not ship again, scanned from its source.
 *
 * Comments are stripped first, so an explanation may name what it avoids. The
 * English check reads only lines that also carry Icelandic letters, which is
 * what separates a sentence shown to a student from an identifier such as the
 * `'tetrahedral'` geometry key in `lewisConverter.ts` or the `'hybrid'` option id.
 */

const SRC = join(__dirname, '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

const stripComments = (text: string) =>
  text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/\/\/.*$/gm, '');

const files = sourceFiles(SRC).map((path) => ({
  name: relative(SRC, path),
  lines: stripComments(readFileSync(path, 'utf-8')).split('\n'),
}));

/** Misspellings and ungrammatical forms that shipped, with what replaced them. */
const WRONG: [RegExp, string][] = [
  [/Áttureglann/, 'Áttureglan'],
  // The clarity review of 2026-12-26: shorthand no screen had explained.
  [/FC =/, 'formleg hleðsla, í orðum'],
  [/Σ/, 'summan í orðum'],
  [/rafeinapunkta/, 'rafeindapunktaformúlur'],
  [/rafeinadrægn/, 'rafneikvæðasta — ordabok: electronegativity;rafneikvæðni'],
  [/rafeindarap[aö]r/, 'rafeindapar / rafeindapör'],
  [/Vetni klóríð/, 'Vetnisklóríð'],
  [/Heildar stig/, 'Heildarstig'],
  [/\blykilin\b/, 'lykillinn'],
  [/(?<!ó)bundin rafeindir/, 'tengdar rafeindir'],
  // Siggi, 2026-12-29: the electrons of a pair are tengdar or ótengdar, as the pair is.
  [/(?<!\p{L})ó?bundn(ar|um|ra|u) rafeind/u, 'tengdar / ótengdar rafeindir'],
  [/(?<!\p{L})ó?bundnar(?= [(+−-])/u, 'tengdar / ótengdar, in the formula for formleg hleðsla'],
  [/óbundin \+ ½ bundin\b/, 'ótengdar + ½ tengdar'],
  [/Raunveruleg sameindin/, 'Raunverulega sameindin'],
  [/sameindina er meðaltal/, 'sameindin er meðaltal'],
  [/er þreföld tengsl/, 'eru þreföld tengsl'],
  [/Hvert einföld tengi/, 'Hvert einfalt tengi'],
  [/tengsla-lengd/, 'tengilengd'],
  [/róttæk/, 'stakeind — ordabok: radical;stakeind'],
  [/Rafeindaskort(?!ur)[:\s(]/, 'Rafeindaskortur, as a label in the nominative'],
  [/} pör\b/, 'pairCount(), which says "1 par"'],
  [/>Heildar</, 'Alls — heildar- is a prefix, not a word on its own'],
  [/óparuð/, 'ópöruð — the feminine of óparaður, as the textbook writes it'],
  [/Rafeindasameign/, 'Samgild tengi — ordabok: covalent bond;samgilt tengi'],
  [/flipp/, 'skiptir á milli — not an Icelandic word'],
  [/skroll/i, 'skrunaðu, with klíptu for a phone'],
];

/**
 * The game's own words where the glossary or the book has another (decision 20,
 * Lewis part, 2026-10-01). Each is settled by `ordabok.md` or by the textbook's
 * ch. 7, whose section m68740 is titled "Formlegar hleðslur og vokmyndir":
 * eintengi/tvítengi/þrítengi 473/252/73 against 0 for the `tengsl` phrasing,
 * formleg hleðsla 67 to 0, vokmynd and vokblendingur 41 against 3. The octet is `áttuhvolf` by
 * Siggi's ruling of 2026-12-31, where the book has another word.
 * An expanded octet is an `ofgild sameind` with "fleiri en átta rafeindir".
 * Scoped to this game: vsepr-geometry and intermolecular-forces still use some
 * of these words and are open under the same decision.
 */
const GAME_WORDS: [RegExp, string][] = [
  [/tengsl/i, 'tengi: eintengi, tvítengi, þrítengi, efnatengi'],
  [/formhleðsl/i, 'formleg hleðsla'],
  [/samsvörun/i, 'vok, vokmynd, vokblendingur'],
  [/stækk\w* átt/i, 'ofgild sameind, fleiri en átta rafeindir'],
  [/\báttu\b/, 'áttuhvolf'],
];

/**
 * A group of the periodic table is `flokkur`, and its number `flokksnúmer` (Siggi's ruling,
 * 2026-12-23; the textbook writes flokk- before a group number 586 times to 2, and
 * `flokksnúmer` 4 times to 0). The game said the other word at 27 sites. The pattern is a
 * word that begins with it, so a compound that ends in it (a functional group, were this
 * game ever to name one) still passes.
 */
const PERIODIC_GROUP = /(?<![a-záðéíóúýþæö-])hóp/i;

/** English that stood inside Icelandic sentences. */
const ENGLISH =
  /\b(tetrahedral|hybrid|lone pairs?|radicals?|electron deficient|expanded octet|octet rule|formal charge)\b/i;
const ICELANDIC_LETTER = /[áðéíóúýþæöÁÐÉÍÓÚÝÞÆÖ]/;

describe('lewis-structures source', () => {
  it('found the files it scans', () => {
    expect(files.map((f) => f.name)).toEqual(
      expect.arrayContaining(['App.tsx', 'components/Level2.tsx', 'components/Level3.tsx'])
    );
  });

  it('ships none of the misspelled or ungrammatical forms it used to', () => {
    const hits = files.flatMap(({ name, lines }) =>
      lines.flatMap((line, i) =>
        WRONG.filter(([pattern]) => pattern.test(line)).map(
          ([pattern, fix]) => `${name}:${i + 1} matches ${pattern} — use ${fix}`
        )
      )
    );
    expect(hits).toEqual([]);
  });

  it("uses the glossary's and the book's terms, not the game's old ones", () => {
    const hits = files.flatMap(({ name, lines }) =>
      lines.flatMap((line, i) =>
        GAME_WORDS.filter(([pattern]) => pattern.test(line)).map(
          ([pattern, fix]) => `${name}:${i + 1} matches ${pattern} — use ${fix}`
        )
      )
    );
    expect(hits).toEqual([]);
  });

  it('calls a group of the periodic table flokkur', () => {
    const hits = files.flatMap(({ name, lines }) =>
      lines
        .map((line, i) => ({ line, at: `${name}:${i + 1}` }))
        .filter(({ line }) => PERIODIC_GROUP.test(line))
        .map(({ line, at }) => `${at}: ${line.trim()}`)
    );
    expect(hits).toEqual([]);
    expect(PERIODIC_GROUP.test('C er í hópi 14')).toBe(true);
    expect(PERIODIC_GROUP.test('gildisrafeindir = Hópnúmer')).toBe(true);
    expect(PERIODIC_GROUP.test('C er í flokki 14')).toBe(false);
    expect(PERIODIC_GROUP.test('hýdroxýlhópurinn')).toBe(false);
  });

  it('puts no English word inside Icelandic text', () => {
    const hits = files.flatMap(({ name, lines }) =>
      lines
        .map((line, i) => ({ line, at: `${name}:${i + 1}` }))
        .filter(({ line }) => ICELANDIC_LETTER.test(line) && ENGLISH.test(line))
        .map(({ line, at }) => `${at}: ${line.trim()}`)
    );
    expect(hits).toEqual([]);
  });
});
