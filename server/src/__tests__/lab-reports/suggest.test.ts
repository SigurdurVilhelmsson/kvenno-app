/**
 * From verdicts to a suggested level: the rule `content/lab-reports/README.md` describes to a
 * teacher, held to the real marking sheet and the real labs.
 */

import { describe, expect, it } from 'vitest';

import { LABS, MARK_ROWS, type MarkLevel } from '../../lib/lab-reports-data.js';
import { levelFor, suggestRows, type Status, type Verdict } from '../../lab-reports/suggest.js';

const orka = LABS.find((lab) => lab.id === 'orka')!;
const rowOf = (id: string) => MARK_ROWS.find((row) => row.id === id)!;
const itemsOf = (id: string) => orka.rows.find((row) => row.id === id)!.items;
const titleOf = (levels: MarkLevel[], index: number | null) =>
  index === null ? null : levels[index].title;

/** Verdicts for a row's criteria: the first `met` are met, the next `partly` partly, the rest missing. */
function verdicts(ids: string[], met: number, partly = 0, rest: Verdict = 'missing') {
  return new Map<string, Verdict>(
    ids.map((id, index) => [id, index < met ? 'met' : index < met + partly ? 'partly' : rest])
  );
}

describe('levelFor', () => {
  const draft = rowOf('skila-fraedikafla').levels; // Ekki 0, Lítið 5, Töluvert 10 at ½, Fullnægjandi 15 at all

  it('gives the lowest level for nothing, and the next for anything at all', () => {
    expect(titleOf(draft, levelFor(draft, 0))).toBe('Ekki');
    expect(titleOf(draft, levelFor(draft, 0.01))).toBe('Lítið');
    expect(titleOf(draft, levelFor(draft, 0.49))).toBe('Lítið');
  });

  it('gives a level with a threshold only once the share reaches it', () => {
    expect(titleOf(draft, levelFor(draft, 0.5))).toBe('Töluvert');
    expect(titleOf(draft, levelFor(draft, 0.99))).toBe('Töluvert');
    expect(titleOf(draft, levelFor(draft, 1))).toBe('Fullnægjandi');
  });

  it('is not thrown by a share that floating point leaves a hair short', () => {
    expect(titleOf(draft, levelFor(draft, 0.1 + 0.2 + 0.2))).toBe('Töluvert');
    expect(titleOf(draft, levelFor(draft, (1 / 3) * 3))).toBe('Fullnægjandi');
  });

  it('reads the levels by their points, whatever order they are listed in', () => {
    const shuffled = [draft[2], draft[0], draft[3], draft[1]];
    expect(shuffled[levelFor(shuffled, 0)].title).toBe('Ekki');
    expect(shuffled[levelFor(shuffled, 0.6)].title).toBe('Töluvert');
  });

  it('gives a two-level row its upper level for anything met', () => {
    const tools = rowOf('taeki-og-efni').levels; // Vantar 0, Til staðar 2
    expect(titleOf(tools, levelFor(tools, 0))).toBe('Vantar');
    expect(titleOf(tools, levelFor(tools, 0.5))).toBe('Til staðar');
  });
});

describe('suggestRows for a draft', () => {
  const ids = itemsOf('skila-fraedikafla');

  it('suggests only the row that is set at this hand-in', () => {
    const rows = suggestRows(orka, MARK_ROWS, 'drog-fraedikafla', verdicts(ids, ids.length));
    expect(rows.map((row) => row.id)).toEqual(['skila-fraedikafla']);
    expect(titleOf(rows[0].levels, rows[0].suggested)).toBe('Fullnægjandi');
    expect(rows[0].criteria).toEqual(ids);
  });

  it('counts a criterion met in part as half', () => {
    // 11 criteria: 4 met and 3 partly make 5,5 of 11, which is the half Töluvert needs.
    const [half] = suggestRows(orka, MARK_ROWS, 'drog-fraedikafla', verdicts(ids, 4, 3));
    expect(titleOf(half.levels, half.suggested)).toBe('Töluvert');
    expect(half.counted).toEqual({ met: 4, partly: 3, missing: 4, unmarked: 0 });
    const [under] = suggestRows(orka, MARK_ROWS, 'drog-fraedikafla', verdicts(ids, 4, 2));
    expect(titleOf(under.levels, under.suggested)).toBe('Lítið');
  });

  it('counts an unmarked criterion as not met, and says how far it could lift the row', () => {
    const [row] = suggestRows(
      orka,
      MARK_ROWS,
      'drog-fraedikafla',
      verdicts(ids, ids.length - 1, 0, 'unmarked')
    );
    expect(titleOf(row.levels, row.suggested)).toBe('Töluvert');
    expect(titleOf(row.levels, row.atMost ?? null)).toBe('Fullnægjandi');
    expect(row.counted.unmarked).toBe(1);
  });

  it('treats a criterion with no verdict at all as unmarked', () => {
    const [row] = suggestRows(orka, MARK_ROWS, 'drog-fraedikafla', new Map());
    expect(titleOf(row.levels, row.suggested)).toBe('Ekki');
    expect(titleOf(row.levels, row.atMost ?? null)).toBe('Fullnægjandi');
    expect(row.counted.unmarked).toBe(ids.length);
  });

  it('gives no range where the unmarked ones could not move the level', () => {
    const [row] = suggestRows(orka, MARK_ROWS, 'drog-fraedikafla', verdicts(ids, ids.length));
    expect(row.atMost).toBeUndefined();
  });
});

describe('suggestRows for the final report', () => {
  const all = new Map<string, Verdict>(
    orka.chapters.flatMap((chapter) => chapter.items.map((item) => [item.id, 'met'] as const))
  );

  it('leaves out the row the teacher alone sets, and the rows of the drafts', () => {
    const ids = suggestRows(orka, MARK_ROWS, 'lokaskyrsla', all).map((row) => row.id);
    expect(ids).not.toContain('skila-lokaskyrslu');
    expect(ids).not.toContain('skila-fraedikafla');
    expect(ids).not.toContain('skila-nidurstodukafla');
    expect(ids).toEqual(
      MARK_ROWS.filter((row) => row.handIn === 'lokaskyrsla' && !row.teacherOnly).map(
        (row) => row.id
      )
    );
  });

  it('suggests nothing for a row that compares with a draft nobody handed over', () => {
    const row = suggestRows(orka, MARK_ROWS, 'lokaskyrsla', all).find(
      (entry) => entry.id === 'lagfaera-fraedikafla'
    )!;
    expect(row.suggested).toBeNull();
    expect(row.reason).toBe('no-draft');
  });

  describe('with the draft of the theory chapter beside it', () => {
    const ids = itemsOf('lagfaera-fraedikafla');
    const draftWith = (met: number, partly = 0) =>
      new Map([['drog-fraedikafla', verdicts(ids, met, partly) as Map<string, Status>]]);
    const fixRow = (now: Map<string, Verdict>, draft: ReturnType<typeof draftWith>) =>
      suggestRows(orka, MARK_ROWS, 'lokaskyrsla', now, draft).find(
        (entry) => entry.id === 'lagfaera-fraedikafla'
      )!;

    it('gives the top level when the draft left nothing to fix', () => {
      const row = fixRow(verdicts(ids, ids.length), draftWith(ids.length));
      expect(titleOf(row.levels, row.suggested)).toBe('Fullnægjandi');
      expect(row.metInDraft).toBe(ids.length);
    });

    it('counts only what the draft did not meet', () => {
      // The draft met 7 of 11. All four others are met now: everything that needed fixing is fixed.
      const fixed = fixRow(verdicts(ids, ids.length), draftWith(7));
      expect(titleOf(fixed.levels, fixed.suggested)).toBe('Fullnægjandi');
      expect(fixed.counted).toEqual({ met: 4, partly: 0, missing: 0, unmarked: 0 });
      expect(fixed.metInDraft).toBe(7);

      // Two of the four fixed: half, which is Töluvert.
      const half = fixRow(verdicts(ids, 9), draftWith(7));
      expect(titleOf(half.levels, half.suggested)).toBe('Töluvert');

      // None fixed: the lowest level, however much of the chapter was right from the start.
      const none = fixRow(verdicts(ids, 7), draftWith(7));
      expect(titleOf(none.levels, none.suggested)).toBe('Ekkert');
    });

    it('counts a step from missing to partly as half, and partly that stays partly as nothing', () => {
      // Draft: 9 met, 2 missing. Now both are partly: a half each, so half of what needed fixing.
      const lifted = fixRow(verdicts(ids, 9, 2), draftWith(9));
      expect(titleOf(lifted.levels, lifted.suggested)).toBe('Töluvert');

      // Draft: 9 met, 2 partly. Now the same: nothing was fixed.
      const same = fixRow(verdicts(ids, 9, 2), draftWith(9, 2));
      expect(titleOf(same.levels, same.suggested)).toBe('Ekkert');
    });

    it('treats a criterion the draft has no verdict on as one that needed fixing', () => {
      const draft = new Map([['drog-fraedikafla', new Map<string, Status>()]]);
      const row = fixRow(verdicts(ids, ids.length), draft);
      expect(row.metInDraft).toBe(0);
      expect(titleOf(row.levels, row.suggested)).toBe('Fullnægjandi');
    });
  });

  it('never counts a criterion that is for feedback alone, or one the teacher judges', () => {
    const counted = new Set(orka.rows.flatMap((row) => row.items));
    for (const chapter of orka.chapters) {
      for (const item of chapter.items) {
        if (item.feedbackOnly || item.judgedBy === 'teacher') {
          expect(counted.has(item.id), item.id).toBe(false);
        }
      }
    }
  });

  it('suggests a level for every lab from its own criteria', () => {
    for (const lab of LABS) {
      const met = new Map<string, Verdict>(
        lab.chapters.flatMap((chapter) => chapter.items.map((item) => [item.id, 'met'] as const))
      );
      for (const row of suggestRows(lab, MARK_ROWS, 'lokaskyrsla', met)) {
        if (row.reason === 'no-draft') continue;
        const top = Math.max(...row.levels.map((level) => level.points));
        expect(row.levels[row.suggested!].points, `${lab.id} ${row.id}`).toBe(top);
      }
    }
  });
});
