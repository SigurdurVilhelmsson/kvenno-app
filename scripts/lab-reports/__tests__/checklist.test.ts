/**
 * The printed checklist and the generated module both come from the same content: a student's
 * copy holds nothing a teacher alone reads, and the module the server reads is the content as
 * it stands.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import * as page from '../../../apps/lab-reports/src/data/labs';
import { HAND_INS, LABS, MARK_ROWS } from '../../../server/src/lib/lab-reports-data';
import { checklist } from '../checklist.mjs';
import { loadAll } from '../load.mjs';
import { prettify, renderAppModule, renderServerModule } from '../render.mjs';

const { standard, labs } = loadAll();
const GENERATED = resolve(__dirname, '../../../server/src/lib/lab-reports-data.ts');
const FOR_PAGE = resolve(__dirname, '../../../apps/lab-reports/src/data/labs.ts');

describe('the checklist a student is handed', () => {
  it('holds every criterion of the whole report once', () => {
    for (const lab of labs) {
      const boxes = checklist(standard, lab)
        .split('\n')
        .filter((line) => line.trimStart().startsWith('- [ ] '));
      for (const item of lab.chapters.flatMap((chapter) => chapter.items)) {
        const found = boxes.filter((line) => line.endsWith(` ${item.text}`));
        expect(found, `${lab.id}: ${item.id}`).toHaveLength(1);
      }
      expect(boxes).toHaveLength(lab.chapters.flatMap((chapter) => chapter.items).length);
    }
  });

  it("holds nothing of the teacher's reference, the rows or their points", () => {
    for (const lab of labs) {
      const text = checklist(standard, lab);
      for (const line of lab.teacherReference) expect(text).not.toContain(line);
      expect(text).not.toContain('Fyrirgjöf');
      expect(text).not.toContain('Viðmið kennara');
      for (const row of standard.rows) {
        for (const level of row.levels)
          expect(text).not.toContain(`${level.title} ${level.points}`);
      }
    }
  });

  it('marks what a teacher judges', () => {
    const text = checklist(standard, labs[0]);
    expect(text).toContain('- [ ] (kennari metur) Skýrslan er skrifuð með eigin orðum höfundar.');
  });

  it("prints a draft's chapter alone", () => {
    const text = checklist(standard, labs[0], { handIn: 'drog-fraedikafla' });
    expect(text).toContain('Skil: Drög að fræðikafla.');
    expect(text.match(/^## .*$/gm)).toEqual(['## Fræðilegur bakgrunnur']);
  });

  it('refuses a hand-in that does not exist, naming the three that do', () => {
    expect(() => checklist(standard, labs[0], { handIn: 'drog' })).toThrow(
      /drog-fraedikafla, drog-nidurstodukafla, lokaskyrsla/
    );
  });
});

describe("the teacher's copy", () => {
  it('adds the rows of that hand-in with their levels, and the reference', () => {
    const lab = labs.find((x) => x.id === 'orka');
    const text = checklist(standard, lab, { teacher: true });
    expect(text).toContain(
      '- Tilgangur: Vantar 0, Eitthvað 2, Fullnægjandi 4 (byggist á 2 atriðum)'
    );
    expect(text).toContain('- Skila lokaskýrslu: Ekki 0, Turnitin 10 (kennari setur)');
    expect(text).not.toContain('- Skila fræðikafla:');
    for (const line of lab.teacherReference) expect(text).toContain(`- ${line}`);

    const draft = checklist(standard, lab, { handIn: 'drog-fraedikafla', teacher: true });
    expect(draft).toContain('- Skila fræðikafla: Ekki 0, Lítið 5, Töluvert 10, Fullnægjandi 15');
    expect(draft).not.toContain('- Tilgangur:');
  });
});

describe('the module the server reads', () => {
  it('is what the content generates today', async () => {
    const expected = await prettify(renderServerModule({ standard, labs }), GENERATED);
    expect(readFileSync(GENERATED, 'utf8')).toBe(expected);
  });

  it('carries the hand-ins, the rows and the labs', () => {
    expect(HAND_INS.map((handIn) => handIn.id)).toEqual(standard.handIns.map((x) => x.id));
    expect(MARK_ROWS.map((row) => row.id)).toEqual(standard.rows.map((x) => x.id));
    expect(LABS.map((lab) => lab.id)).toEqual(labs.map((x) => x.id));
    expect(JSON.parse(JSON.stringify(LABS))).toEqual(JSON.parse(JSON.stringify(labs)));
  });

  it("gives the sheet's twelve rows 100 points between them", () => {
    const top = MARK_ROWS.reduce((sum, row) => sum + row.levels[row.levels.length - 1].points, 0);
    expect(top).toBe(100);
  });
});

describe('the module the page reads, which every browser is sent', () => {
  const source = readFileSync(FOR_PAGE, 'utf8');

  it('is what the content generates today', async () => {
    expect(source).toBe(await prettify(renderAppModule({ standard, labs }), FOR_PAGE));
  });

  it('carries the hand-ins and every criterion of every lab, in the order of the checklist', () => {
    expect(page.HAND_INS).toEqual(
      standard.handIns.map(({ id, title, chapters }) => ({ id, title, chapters }))
    );
    expect(page.LABS.map((lab) => lab.id)).toEqual(labs.map((lab) => lab.id));
    for (const lab of labs) {
      const sent = page.LABS.find((entry) => entry.id === lab.id)!;
      expect(sent.chapters.map((chapter) => chapter.items.map((item) => item.text))).toEqual(
        lab.chapters.map((chapter) => chapter.items.map((item) => item.text))
      );
    }
  });

  it("holds nothing of the teacher's reference", () => {
    for (const lab of labs) {
      expect(lab.teacherReference.length).toBeGreaterThan(0);
      for (const line of lab.teacherReference) expect(source).not.toContain(line);
    }
    expect(source).not.toMatch(/teacherReference|vidmid/);
  });

  it('holds no row of the marking sheet, no level or point, and not which criteria are counted', () => {
    expect(Object.keys(page).sort()).toEqual(['HAND_INS', 'LABS']);
    expect(source).not.toMatch(/points|threshold|levels|restsOn|feedbackOnly|MARK_ROWS/);
    // The sheet's rows are named for what is handed in, so a row's title can stand in a hand-in's.
    // Its levels cannot: no level's name is a word of the checklist.
    const levels = new Set(standard.rows.flatMap((row) => row.levels.map((level) => level.title)));
    for (const title of ['Töluvert', 'Fullnægjandi', 'Turnitin']) {
      expect(levels.has(title)).toBe(true);
      expect(source).not.toContain(title);
    }
    const allowed = ['id', 'judgedBy', 'note', 'reference', 'rule', 'text'];
    for (const lab of page.LABS) {
      expect(Object.keys(lab).sort()).toEqual(
        ['chapters', 'course', 'id', 'number', 'title', 'worksheet', 'year'].sort()
      );
      for (const item of lab.chapters.flatMap((chapter) => chapter.items)) {
        for (const key of Object.keys(item)) expect(allowed).toContain(key);
      }
    }
  });
});
