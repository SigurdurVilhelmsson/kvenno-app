import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * The redox game's Icelandic, held to the forms that were corrected on 2026-09-23.
 *
 * Every entry below shipped. Each is either not a word (`myndafnið`, `koparmal`, `tengisl`,
 * `Munaðu`), a word with its accents stripped (`Syna visbendingu`, `sulfat`), a compound built
 * three ways in one game (`rafeindiflutning`, `Rafeinduflutningur`, where the textbook writes
 * `rafeindaflutningur`), a term `ordabok.md` settles otherwise (`helmingshvarf` for
 * `half reaction;hálfhvarf`), a disagreement in gender or number (`Báðar hálfhvörf`, `Hvað er
 * hálfhvörf?`, `Ímyndað hleðsla`), or English in the Icelandic UI.
 */

const SRC = join(__dirname, '..');
/** The browser tab's `<title>` and the page's description live here, outside `src/`. */
const INDEX_HTML = join(SRC, '..', 'index.html');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

const FORBIDDEN: { wrong: RegExp; right: string }[] = [
  { wrong: /myndafn/i, right: 'myndefnið' },
  { wrong: /\bkoparmal\b/i, right: 'koparmálm' },
  { wrong: /\bSyna visbendingu\b/i, right: 'Sýna vísbendingu' },
  { wrong: /\bsulfat/i, right: 'súlfatjón' },
  { wrong: /rafeind[iu]flutning/i, right: 'rafeindaflutningur' },
  { wrong: /helmingshv/i, right: 'hálfhvarf' },
  { wrong: /hálf-hv/i, right: 'hálfhvarf (one word)' },
  { wrong: /Hálfhvarfaaðferð|hálfhvörf aðferð/i, right: 'hálfhvarfsaðferð (the textbook form)' },
  { wrong: /Báðar hálf/i, right: 'Bæði hálfhvörfin (neuter)' },
  { wrong: /Hvað er hálfhvörf/i, right: 'Hvað eru hálfhvörf?' },
  { wrong: /Ímyndað hleðsla/i, right: 'Ímynduð hleðsla (feminine)' },
  { wrong: /tengisl\b/i, right: 'tengi / jónatengi' },
  { wrong: /ávöxtun/i, right: 'rafeindir sem önnur öðlast' },
  // `öðlast` is deponent and transitive, never passive: "rafeindir sem öðlast" says the
  // electrons acquire something. The species that gains them is its subject, as in the Stig 3
  // intro's "fjölda sem önnur öðlast".
  { wrong: /rafeindir sem öðlast/i, right: 'rafeindir sem önnur öðlast' },
  { wrong: /\bMunaðu\b/, right: 'Mundu' },
  { wrong: /\bZink\b/, right: 'Sink' },
  { wrong: /kalíum bróm\b/i, right: 'kalíumbrómíð' },
  { wrong: /Permanganat jón/i, right: 'Permanganatjónin' },
  { wrong: /Heildar stig/i, right: 'Heildarstig' },
  { wrong: /Rafeindasamskipti/i, right: 'Rafeindaflutningur' },
  // Not a word (0 corpus hits), and it read as electron sharing, which is the opposite of
  // redox. Decision 87, 2026-10-01: Lewis took `Samgild tengi`, where it meant covalent bonding.
  { wrong: /Rafeindasameign/i, right: 'Rafeindaflutningur' },
  { wrong: /\(Electron Transfer\)|\b(Daniell|Mg-Cu|Fe-Cu|Zn-Ag) Cell\b/, right: 'Icelandic' },
  // Decision 86: English `LCM` in a hint and `samþakning`, which is not a word, in the Stig 3
  // intro. The intro teaches the term; the hint does the arithmetic without it.
  // Upper-case only: `lcm` is the name of the balancing helper in `utils/redox-balancing.ts`.
  { wrong: /\bLCM\b|samþakn/, right: 'minnsta sameiginlega margfeldi' },
  // Decision 88: the galvanic genus is `-hlað`, so the Daniell cell is `Daniell-hlað`, not
  // `Daniell-ker` (the book's form) and not a bare `(Daniell)` tag on a generic name.
  { wrong: /Daniell-?ker|\(Daniell\)/i, right: 'Daniell-hlað (Zn–Cu)' },
  // An Icelandic compound is not written open; the game's own form is `redox-hvörf`.
  { wrong: /\bredox (hv|jöfn|efnafr)/i, right: 'redox-hvörf / redox-jöfnur (hyphenated)' },
  // `jafnvægi` is equilibrium; balancing an equation is `stilla` (CLAUDE.md).
  { wrong: /jafnvægi redox/i, right: 'stilla redox-jöfnur' },
];

describe('the redox game’s Icelandic', () => {
  const files = sourceFiles(SRC);

  it('finds the files it is meant to scan', () => {
    const names = files.map((f) => f.slice(SRC.length + 1));
    for (const expected of [
      'App.tsx',
      'components/Level1.tsx',
      'data/half-reactions.ts',
      'components/HalfReactionBalancer.tsx',
      'components/OxidationStateDisplay.tsx',
    ]) {
      expect(names).toContain(expected);
    }
  });

  it('ships none of the corrected forms', () => {
    const offences: string[] = [];
    for (const file of [...files, INDEX_HTML]) {
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          for (const { wrong, right } of FORBIDDEN) {
            const hit = line.match(wrong);
            if (hit) offences.push(`${file.slice(SRC.length + 1)}:${i + 1} "${hit[0]}" → ${right}`);
          }
        });
    }
    expect(offences).toEqual([]);
  });

  it('does not open the line on what an oxidation number is with its own label again', () => {
    // Stig 1 renders `<strong>Oxunartala:</strong>` and then the sentence, so a sentence that
    // opened with its own label read "Oxunartala: Oxunartala: …".
    const level1 = readFileSync(join(SRC, 'components/Level1.tsx'), 'utf8');
    const sentence = level1.match(/<strong>Oxunartala:<\/strong>(?:\{' '\})?\s*([^<{]+)/)?.[1];
    expect(sentence?.trim()).toBeTruthy();
    expect(sentence?.trim()).not.toMatch(/^[^:]{2,30}: /);
    expect(sentence?.trim().startsWith('Oxunartala')).toBe(false);
  });

  it('gives "þarfnast" its genitive in the Stig 3 worked example', () => {
    // `þarfnast` governs the genitive: "afoxun þarfnast 2 rafeinda", not "2 rafeindir".
    const level3 = readFileSync(join(SRC, 'components/Level3.tsx'), 'utf8')
      .replace(/\{' '\}/g, ' ')
      .replace(/<\/?strong>/g, '')
      .replace(/\s+/g, ' ');
    expect(level3).toMatch(/þarfnast 2 rafeinda\b/);
    expect(level3).not.toMatch(/þarfnast \d+ rafeindir/);
  });

  it('names the game in its header exactly as the tab and the hub card do', () => {
    // Until the game became Icelandic only (2026-12-24) App passed a translated string to
    // the shared Header, which the platform's game-titles-agree test could not see; it is a
    // literal now, and this holds it beside the tab all the same.
    const tab = readFileSync(INDEX_HTML, 'utf8').match(/<title>(.*?) - Kvennaskólinn<\/title>/);
    expect(tab?.[1]).toBe('Oxun og afoxun');
    expect(readFileSync(join(SRC, 'App.tsx'), 'utf8')).toContain(`gameTitle="${tab?.[1]}"`);
  });

  it('gives Stig 2 and Stig 3 one name each, on the menu card, the bar and the result', () => {
    // Decision 84 (2026-10-23): Stig 3 was `Stilla hvörf` on the menu and its own heading,
    // `Stilla efnajöfnur` on the closing screen and `Stilla redox-jöfnur` in an unused title;
    // Stig 2 was `Greina hvörf` and `Greina redox`. What is balanced is an equation. The menu
    // card, the section bar and the result screen all read the level's `LEVELn_TITLE`.
    const names = { 2: 'Stig 2: Greina redox-hvörf', 3: 'Stig 3: Stilla redox-jöfnur' };
    const app = readFileSync(join(SRC, 'App.tsx'), 'utf8');
    for (const level of [2, 3] as const) {
      const component = readFileSync(join(SRC, `components/Level${level}.tsx`), 'utf8');
      expect(component).toContain(`export const LEVEL${level}_TITLE = '${names[level]}';`);
      expect(component).toContain(`const title = LEVEL${level}_TITLE;`);
      expect(app).toContain(`title: LEVEL${level}_TITLE,`);
    }
    expect(app).toContain('title={title}');
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/Stilla (redox-)?hvörf|Greina hvörf/);
    }
  });

  it('has no closing screen left', () => {
    // A game has a menu, section screens and a result (docs/game-ux-standard.md).
    expect(readFileSync(join(SRC, 'App.tsx'), 'utf8')).not.toMatch(/Til hamingju|'complete'/);
  });

  it('writes a minus sign, not a hyphen, before a number a student reads', () => {
    for (const file of ['data/oxidation-numbers.ts', 'data/redox-reactions.ts']) {
      const text = readFileSync(join(SRC, file), 'utf8');
      // In text a student reads (a quoted string), not in the numbers the game computes with.
      const quoted = text.match(/'[^'\n]*'/g) ?? [];
      for (const line of quoted) expect(line, file).not.toMatch(/[ (=→]-\d/);
    }
    expect(readFileSync(join(SRC, 'App.tsx'), 'utf8')).toContain('O = −2 (yfirleitt)');
    expect(readFileSync(join(SRC, 'components/Level1.tsx'), 'utf8')).toContain(
      'Súrefni er venjulega −2'
    );
  });
});
