/**
 * One report read against its criteria, with a stand-in for the model: what the teacher's answer
 * holds, and what is cut from it before a student sees it.
 */
import { describe, expect, it } from 'vitest';

import { assess, forStudent } from '../../lab-reports/assess.js';
import { HAND_INS, LABS, MARK_ROWS } from '../../lib/lab-reports-data.js';
import { RESULTS, THEORY } from '../test-report.js';
import { QUOTE, STUDENT_KEYS, handInOf, keysIn, labOf, modelSaying } from './replies.js';

const text = [...THEORY, ...RESULTS].join('\n');
const pdf = Buffer.from('%PDF-1.7 the report');
const draftPdf = Buffer.from('%PDF-1.7 the draft');
const never = new AbortController().signal;

const run = (
  labId: string,
  handInId: string,
  model: ReturnType<typeof modelSaying>,
  drafts: string[] = []
) =>
  assess(
    {
      lab: labOf(labId),
      handIn: handInOf(handInId),
      report: { pdf, text },
      drafts: new Map(drafts.map((id) => [id, { pdf: draftPdf }])),
    },
    model.ask,
    never
  );

describe('assess', () => {
  it('lists every criterion of the hand-in: a verdict for those the tool reads for, none for the teacher’s', async () => {
    const lab = labOf('orka');
    const result = await run('orka', 'lokaskyrsla', modelSaying('orka', 'lokaskyrsla'));

    expect(result.chapters.map((chapter) => chapter.id)).toEqual(handInOf('lokaskyrsla').chapters);
    for (const chapter of result.chapters) {
      const items = lab.chapters.find((entry) => entry.id === chapter.id)!.items;
      expect(chapter.criteria.map((criterion) => criterion.id)).toEqual(
        items.map((item) => item.id)
      );
      for (const criterion of chapter.criteria) {
        expect(criterion.status).toBe(criterion.judgedBy === 'tool' ? 'met' : null);
      }
    }
    const all = result.chapters.flatMap((chapter) => chapter.criteria);
    expect(all.some((criterion) => criterion.judgedBy === 'teacher')).toBe(true);
  });

  it('holds only the chapters of a draft when a draft is handed in', async () => {
    const result = await run('orka', 'drog-fraedikafla', modelSaying('orka', 'drog-fraedikafla'));
    expect(result.chapters.map((chapter) => chapter.id)).toEqual(['fraedikafli']);
    expect(result.handIn).toEqual({ id: 'drog-fraedikafla', title: 'Drög að fræðikafla' });
    expect(result.lab).toEqual({
      id: 'orka',
      title: 'Orka í efnahvörfum',
      number: 1,
      course: 'EFNA2EH05',
    });
  });

  it('sends the model the drafts first and the report last, each titled with what it is', async () => {
    const model = modelSaying('orka', 'lokaskyrsla', ['drog-nidurstodukafla', 'drog-fraedikafla']);
    await run('orka', 'lokaskyrsla', model, ['drog-nidurstodukafla', 'drog-fraedikafla']);
    expect(model.requests[0].documents).toEqual([
      { title: 'Drög að fræðikafla', pdf: draftPdf },
      { title: 'Drög að niðurstöðukafla', pdf: draftPdf },
      { title: 'Lokaskýrsla', pdf },
    ]);
  });

  it('suggests a level for the row a draft is set at, and for no other', async () => {
    const result = await run('orka', 'drog-fraedikafla', modelSaying('orka', 'drog-fraedikafla'));
    expect(result.rows.map((row) => row.id)).toEqual(['skila-fraedikafla']);
    const [row] = result.rows;
    expect(row.levels[row.suggested!].title).toBe('Fullnægjandi');
  });

  it('counts what was fixed since a draft, and says so where no draft was read', async () => {
    const model = modelSaying('orka', 'lokaskyrsla', ['drog-fraedikafla'], () => ({
      status: 'met',
      quote: QUOTE,
      draft: 'missing',
    }));
    const result = await run('orka', 'lokaskyrsla', model, ['drog-fraedikafla']);
    expect(result.drafts).toEqual(['drog-fraedikafla']);

    const fixed = result.rows.find((row) => row.id === 'lagfaera-fraedikafla')!;
    expect(fixed.levels[fixed.suggested!].title).toBe('Fullnægjandi');
    const unread = result.rows.find((row) => row.id === 'lagfaera-nidurstodukafla')!;
    expect(unread.suggested).toBeNull();
    expect(unread.reason).toBe('no-draft');

    const theory = result.chapters.find((chapter) => chapter.id === 'fraedikafli')!;
    expect(theory.criteria.every((criterion) => criterion.draft === 'missing')).toBe(true);
    const results = result.chapters.find((chapter) => chapter.id === 'nidurstodur')!;
    expect(results.criteria.every((criterion) => criterion.draft === undefined)).toBe(true);
  });

  it('leaves unmarked a verdict whose passage is not in the report, and keeps what was said for the teacher', async () => {
    const model = modelSaying('orka', 'drog-fraedikafla', [], (asked) =>
      asked.n === 1
        ? {
            status: 'met',
            quote: 'Þessi setning stendur hvergi í skýrslunni',
            comment: 'Vel gert.',
          }
        : { status: 'missing', comment: 'Þetta vantar.' }
    );
    const result = await run('orka', 'drog-fraedikafla', model);
    const [first, second] = result.chapters[0].criteria;
    expect(first).toMatchObject({
      status: 'unmarked',
      teacher: {
        claimed: 'met',
        quoteNotFound: 'Þessi setning stendur hvergi í skýrslunni',
        withheldComment: 'Vel gert.',
      },
    });
    expect(first.quote).toBeUndefined();
    expect(first.comment).toBeUndefined();
    expect(second).toMatchObject({ status: 'missing', comment: 'Þetta vantar.' });
  });

  it('leaves unmarked a criterion the reply says nothing about', async () => {
    const model = modelSaying('orka', 'drog-fraedikafla', [], (asked) =>
      asked.n === 2 ? null : { status: 'met', quote: QUOTE }
    );
    const result = await run('orka', 'drog-fraedikafla', model);
    expect(result.chapters[0].criteria.map((criterion) => criterion.status).slice(0, 3)).toEqual([
      'met',
      'unmarked',
      'met',
    ]);
  });
});

/** A number from each lab's reference, which a sentence to the student must not carry. */
const GIVEN_AWAY: Record<string, string> = {
  orka: '44,27 kJ/mól',
  jafnvaegi: '0,0194 mól',
  'hlutleysing-syru': '84,01 g/mól',
};

describe('what a student is sent', () => {
  const cases = LABS.flatMap((lab) => HAND_INS.map((handIn) => [lab.id, handIn.id] as const));

  it.each(cases)(
    '%s, %s: no level, no point, no row and nothing of the reference',
    async (labId, handInId) => {
      const lab = labOf(labId);
      // A reply with everything in it that a teacher's answer can hold: a passage that is not in the
      // report, and a comment that gives away a number from the reference.
      const model = modelSaying(labId, handInId, [], (asked) => {
        if (asked.n % 3 === 0) {
          return {
            status: 'partly',
            quote: 'Þessi setning stendur hvergi í skýrslunni',
            comment: 'Nei.',
          };
        }
        if (asked.n % 3 === 1) {
          return { status: 'partly', quote: QUOTE, comment: `Rétt gildi er ${GIVEN_AWAY[labId]}.` };
        }
        return { status: 'met', quote: QUOTE, comment: 'Vel gert.' };
      });
      const whole = await run(labId, handInId, model);
      const sent = forStudent(whole);

      const allowed = new Set(STUDENT_KEYS);
      expect([...keysIn(sent)].filter((key) => !allowed.has(key))).toEqual([]);

      const written = JSON.stringify(sent);
      for (const line of lab.teacherReference)
        expect(written).not.toContain(JSON.stringify(line).slice(1, -1));
      for (const chapter of lab.chapters) {
        for (const item of chapter.items) {
          for (const line of item.reference ?? []) {
            expect(written).not.toContain(JSON.stringify(line).slice(1, -1));
          }
        }
      }
      const levels = MARK_ROWS.flatMap((row) => row.levels.map((level) => level.title));
      for (const title of ['Fullnægjandi', 'Töluvert', 'Ófullnægjandi', 'Turnitin']) {
        expect(levels).toContain(title);
        expect(written).not.toContain(title);
      }
      expect(written).not.toContain('Þessi setning stendur hvergi');
      expect(written).not.toContain('Rétt gildi er');

      // The teacher's answer does hold them, so the check above is not passing on an empty answer.
      expect(whole.reference).toEqual(lab.teacherReference);
      expect(whole.rows.length).toBeGreaterThan(0);
      expect(JSON.stringify(whole)).toContain('Þessi setning stendur hvergi');
      expect(JSON.stringify(whole)).toContain(`Rétt gildi er ${GIVEN_AWAY[labId]}.`);
    }
  );

  it('keeps every criterion, its verdict, its passage and its sentence', async () => {
    const whole = await run('orka', 'drog-fraedikafla', modelSaying('orka', 'drog-fraedikafla'));
    const sent = forStudent(whole);
    expect(sent.chapters[0].criteria).toHaveLength(whole.chapters[0].criteria.length);
    expect(sent.chapters[0].criteria[0]).toMatchObject({
      id: whole.chapters[0].criteria[0].id,
      text: whole.chapters[0].criteria[0].text,
      status: 'met',
      quote: QUOTE,
      comment: 'Vel gert.',
    });
  });
});
