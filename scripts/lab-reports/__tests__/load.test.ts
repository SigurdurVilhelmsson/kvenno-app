/**
 * The loader of the lab-report criteria: it accepts the content as committed and refuses each
 * kind of mistake a teacher's edit can make, before the tool grades by it.
 *
 * A bad file is the real content with one change, written to a temp directory and read through
 * the loader's own `contentDir` parameter, so the tests exercise the real entry points.
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { CONTENT_DIR, TOTAL_POINTS, loadAll, loadLab, loadStandard, slug } from '../load.mjs';

let dir: string | undefined;

afterEach(() => {
  if (dir) {
    rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  }
});

/** A copy of the real content with `from` replaced by `to` in one file. */
function changed(file: string, from: string | RegExp, to: string): string {
  dir = mkdtempSync(join(tmpdir(), 'lab-reports-load-test-'));
  cpSync(CONTENT_DIR, dir, { recursive: true });
  const path = join(dir, file);
  const before = readFileSync(path, 'utf8');
  const after = before.replace(from, to);
  if (after === before) throw new Error(`the test's change to ${file} matched nothing`);
  writeFileSync(path, after);
  return dir;
}

const STANDARD = 'skyrsla.yaml';
const ORKA = 'tilraunir/orka.yaml';

describe('the content as committed', () => {
  const { standard, labs } = loadAll();

  it('loads: the labs, in the order of year and number', () => {
    expect(labs.map((lab) => lab.id)).toEqual([
      'orka',
      'hradi',
      'oxun-afoxun',
      'jafnvaegi',
      'hlutleysing-syru',
      'titrun-ediksyru',
    ]);
  });

  it("has the marking sheet's twelve rows, and their top levels make 100 points", () => {
    expect(standard.rows).toHaveLength(12);
    const top = standard.rows.reduce((sum, row) => sum + row.levels.at(-1).points, 0);
    expect(top).toBe(TOTAL_POINTS);
  });

  it('has three hand-ins, the last of which holds every chapter', () => {
    expect(standard.handIns.map((handIn) => handIn.id)).toEqual([
      'drog-fraedikafla',
      'drog-nidurstodukafla',
      'lokaskyrsla',
    ]);
    expect(standard.handIns.at(-1).chapters).toEqual(standard.chapters.map((c) => c.id));
  });

  it('gives every criterion of a lab an id no other has', () => {
    for (const lab of labs) {
      const ids = lab.chapters.flatMap((chapter) => chapter.items.map((item) => item.id));
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('rests every row but the one a teacher sets on criteria the tool judges', () => {
    for (const lab of labs) {
      const items = new Map(
        lab.chapters.flatMap((chapter) => chapter.items.map((item) => [item.id, item]))
      );
      for (const row of standard.rows) {
        const counted = lab.rows.find((x) => x.id === row.id).items;
        if (row.teacherOnly) {
          expect(counted).toEqual([]);
          continue;
        }
        expect(counted.length, `${lab.id}: ${row.id}`).toBeGreaterThan(0);
        for (const id of counted) {
          expect(items.get(id).judgedBy, id).toBe('tool');
          expect(items.get(id).feedbackOnly, id).toBe(false);
        }
      }
    }
  });

  it('counts every criterion the tool judges in a row, unless it says it is feedback only', () => {
    for (const lab of labs) {
      const counted = new Set(lab.rows.flatMap((row) => row.items));
      for (const item of lab.chapters.flatMap((chapter) => chapter.items)) {
        const expected = item.judgedBy === 'tool' && !item.feedbackOnly;
        expect(counted.has(item.id), `${lab.id}: ${item.id}`).toBe(expected);
      }
    }
  });

  it("puts a lab's parts under the rule of the standard they fill", () => {
    const orka = labs.find((lab) => lab.id === 'orka');
    const theory = orka.chapters.find((chapter) => chapter.id === 'fraedikafli');
    const equations = theory.items.filter((item) => item.rule?.id === 'fraedikafli/jofnur');
    expect(equations.map((item) => item.text)).toEqual([
      'q = Cs · m · ΔT',
      'q(heild) = q(lausn) + q(gler)',
      'ΔH(hvarf) = ΔH°f(myndefna) − ΔH°f(hvarfefna)',
    ]);
    expect(equations.every((item) => item.source === 'lab')).toBe(true);
    // The rule itself is not a criterion once a lab has filled it.
    expect(theory.items.some((item) => item.id === 'fraedikafli/jofnur')).toBe(false);
  });

  it("keeps a list to compare with on the standard's own criterion", () => {
    for (const lab of labs) {
      const list = lab.chapters
        .find((chapter) => chapter.id === 'taeki-og-efni')
        .items.find((item) => item.id === 'taeki-og-efni/listi');
      expect(list.reference.length, lab.id).toBeGreaterThan(3);
    }
  });

  it("keeps the worksheets' own words, which ruling 15 holds until the sheets change", () => {
    const text = JSON.stringify(labs);
    for (const word of ['mólarleysnivarmi', 'gaslíking', 'tilsvarandi', 'Nýtni']) {
      expect(text, word).toContain(word);
    }
    // The 2026-12-23 ruling: the CO₂ is the balloon's volume alone.
    const balloon = labs.find((lab) => lab.id === 'hlutleysing-syru');
    expect(balloon.teacherReference.join(' ')).toContain('450 mL');
    expect(JSON.stringify(balloon.chapters)).not.toContain('450');
  });
});

describe('slug', () => {
  it('writes Icelandic letters, formulas and symbols as an id', () => {
    expect(slug('Regla Le Chatelier')).toBe('regla-le-chatelier');
    expect(slug('Þvermál blöðrunnar, í cm.')).toBe('thvermal-blodrunnar-i-cm');
    expect(slug('ΔH°f fyrir Fe₂O₃(s)')).toBe('dh-f-fyrir-fe2o3-s');
    expect(slug('pH = −log[H⁺]')).toBe('ph-log-h');
  });

  it('gives nothing for text with no letter or digit, which the loader then refuses', () => {
    expect(slug('—')).toBe('');
  });
});

describe('the standard is refused', () => {
  const load = (from: string | RegExp, to: string) => () =>
    loadStandard(changed(STANDARD, from, to));

  it('when the points no longer make 100', () => {
    expect(load('{ heiti: Turnitin, stig: 10 }', '{ heiti: Turnitin, stig: 12 }')).toThrow(
      /add up to 102 points, not 100/
    );
  });

  it('on a key it does not know', () => {
    expect(load('texti: Dagsetning', 'vaegi: 2\n        texti: Dagsetning')).toThrow(
      /unknown key "vaegi"/
    );
  });

  it('on Icelandic that has lost its accents', () => {
    expect(
      load('Dagsetning tilraunarinnar kemur fram', 'Dagsetning tilraunarinnar er i skyrslunni')
    ).toThrow(/without its accents/);
  });

  it('on an invisible character', () => {
    expect(load('Dagsetning tilraunarinnar', 'Dag\u00ADsetning tilraunarinnar')).toThrow(/U\+00AD/);
  });

  it('on an id used twice in a chapter', () => {
    expect(load('- id: heiti\n', '- id: dagsetning\n')).toThrow(/repeats the id "dagsetning"/);
  });

  it('on a row that rests on nothing', () => {
    expect(load('byggir_a: [tilgangur]', 'byggir_a: []')).toThrow(/rests on nothing/);
  });

  it('on a row that rests on a chapter its hand-in does not hold', () => {
    expect(
      load(/(id: skila-fraedikafla[\s\S]*?byggir_a: )\[fraedikafli\]/, '$1[nidurstodur]')
    ).toThrow(/which the hand-in drog-fraedikafla does not hold/);
  });

  it('on a row that rests on what a teacher judges', () => {
    expect(load('byggir_a: [heild/undirskrift]', 'byggir_a: [heild/eigin-ord]')).toThrow(
      /which the teacher judges/
    );
  });

  it('on a rule the tool judges that no row rests on', () => {
    expect(load(/(id: gangur[\s\S]*?)\n\s+adeins_endurgjof: true/, '$1')).toThrow(
      /no row of fyrirgjof rests on it/
    );
  });

  it('on levels whose points do not rise', () => {
    expect(load('{ heiti: Eitthvað, stig: 2 }', '{ heiti: Eitthvað, stig: 4 }')).toThrow(
      /more points than the last/
    );
  });

  it('on a lagmark that does not rise', () => {
    expect(load(/(heiti: Lokaorð\n[\s\S]*?lagmark: )0\.5/, '$11')).toThrow(/lagmark must rise/);
  });

  it('on a lowest level that gives points', () => {
    expect(load('{ heiti: Nei, stig: 0 }', '{ heiti: Nei, stig: 1 }')).toThrow(
      /lowest level gives 0 points/
    );
  });
});

describe('a lab sheet is refused', () => {
  const load = (from: string | RegExp, to: string) => () => {
    const contentDir = changed(ORKA, from, to);
    return loadLab('orka', loadStandard(contentDir), contentDir);
  };

  it('when its id is not its file name', () => {
    expect(load('id: orka', 'id: orka-2')).toThrow(/declares id "orka-2"/);
  });

  it('on a key that is no rule of the chapter', () => {
    expect(load('  hugtok:', '  hugtak:')).toThrow(/hugtak/);
  });

  it('on a part that fills a rule the standard keeps whole', () => {
    expect(load('  hugtok:', '  samfelldur-texti:')).toThrow(/samfelldur-texti/);
  });

  it('on two parts that read the same', () => {
    expect(
      load('    - mólarleysnivarmi\n', '    - mólarleysnivarmi\n    - Mólarleysnivarmi\n')
    ).toThrow(/repeats the id/);
  });

  it('on a year outside 1 to 3', () => {
    expect(load('ar: 2', 'ar: 4')).toThrow(/not 1, 2 or 3/);
  });

  it('on an empty list', () => {
    expect(load(/  listi:\n(    - .*\n)+/, '  listi: []\n')).toThrow(/a list with something in it/);
  });
});
