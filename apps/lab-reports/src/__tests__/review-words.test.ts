/** The small parts that put a review into words: counts, groups, and a row's suggested level. */
import { describe, expect, it } from 'vitest';

import { byRule } from '../review/groups';
import { basisOf, suggestionOf } from '../review/parts/TeacherPanel';
import { asStudentSees, type Assessment, type RowSuggestion } from '../review/types';
import { MARK_LABELS, MARK_ORDER, counted, markOf, when } from '../review/words';

const row = (over: Partial<RowSuggestion> = {}): RowSuggestion => ({
  id: 'lagfaera-fraedikafla',
  title: 'Lagfæra fræðikafla ef þarf eftir endurgjöf',
  levels: [
    { title: 'Ekkert', points: 0 },
    { title: 'Lítið', points: 3 },
    { title: 'Töluvert', points: 7, threshold: 0.5 },
    { title: 'Fullnægjandi', points: 10, threshold: 1 },
  ],
  suggested: 2,
  criteria: ['a', 'b', 'c', 'd', 'e'],
  counted: { met: 3, partly: 0, missing: 2, unmarked: 0 },
  ...over,
});

describe('a count in a sentence', () => {
  it('is singular after a number that ends in 1, except 11', () => {
    const pages = (n: number) => counted(n, 'skýrsla', 'skýrslur');
    expect([1, 21, 101].map(pages)).toEqual(['1 skýrsla', '21 skýrsla', '101 skýrsla']);
    expect([0, 2, 11, 111, 12].map(pages)).toEqual([
      '0 skýrslur',
      '2 skýrslur',
      '11 skýrslur',
      '111 skýrslur',
      '12 skýrslur',
    ]);
  });
});

describe('what a criterion is marked', () => {
  it('is the verdict, or the teacher where the tool does not judge', () => {
    expect(markOf({ judgedBy: 'tool', status: 'partly' })).toBe('partly');
    expect(markOf({ judgedBy: 'tool', status: 'unmarked' })).toBe('unmarked');
    expect(markOf({ judgedBy: 'teacher', status: null })).toBe('teacher');
    // A criterion the tool judges with no verdict is left to the reader, never shown as met.
    expect(markOf({ judgedBy: 'tool', status: null })).toBe('teacher');
  });

  it('has a word for every mark, and none of them is a grade', () => {
    expect(MARK_ORDER.map((mark) => MARK_LABELS[mark])).toEqual([
      'Komið',
      'Að hluta',
      'Vantar',
      'Ekki metið',
      'Kennari metur',
    ]);
  });
});

describe('a saved time', () => {
  it('is written out in Icelandic, and is nothing where it cannot be read', () => {
    expect(when('2026-12-24T10:05:00')).toMatch(/^24\. desember 2026/);
    expect(when('ekki tími')).toBe('');
  });
});

describe("a lab's entries under the rule they fill", () => {
  it('groups entries that follow one another under one rule', () => {
    const rule = { id: 'nidurstodur/maelingar', text: 'Niðurstöður mælinga eru settar fram.' };
    const other = { id: 'nidurstodur/spurningar', text: 'Spurningum er svarað.' };
    const items = [
      { id: 1 },
      { id: 2, rule },
      { id: 3, rule },
      { id: 4 },
      { id: 5, rule: other },
      { id: 6, rule },
    ];
    expect(
      byRule(items).map((group) => [group.rule?.id, group.items.map((item) => item.id)])
    ).toEqual([
      [undefined, [1]],
      [rule.id, [2, 3]],
      [undefined, [4]],
      [other.id, [5]],
      [rule.id, [6]],
    ]);
    expect(byRule([])).toEqual([]);
  });
});

describe('the level a row is suggested', () => {
  it('names the level and its points', () => {
    expect(suggestionOf(row())).toBe('Töluvert (7 stig)');
    expect(suggestionOf(row({ suggested: 0 }))).toBe('Ekkert (0 stig)');
  });

  it('says how far the level could rise if what went unmarked holds', () => {
    expect(suggestionOf(row({ atMost: 3 }))).toBe(
      'Töluvert (7 stig). Allt að Fullnægjandi (10 stig) ef atriðin sem ekki tókst að meta standast.'
    );
  });

  it('suggests nothing without the draft, and says why', () => {
    expect(suggestionOf(row({ suggested: null, reason: 'no-draft' }))).toBe(
      'Engin tillaga: drögin fylgdu ekki með.'
    );
    expect(suggestionOf(row({ suggested: null }))).toBe('Engin tillaga.');
  });
});

describe('how the criteria behind a row fell', () => {
  it('counts each verdict that occurs, in the order of the marks', () => {
    expect(basisOf(row())).toBe('Af 5: Komið: 3 · Vantar: 2');
    expect(basisOf(row({ counted: { met: 1, partly: 2, missing: 1, unmarked: 1 } }))).toBe(
      'Af 5: Komið: 1 · Að hluta: 2 · Vantar: 1 · Ekki metið: 1'
    );
  });

  it('says, for a row on fixes, what the draft had and what was left to fix', () => {
    expect(
      basisOf(row({ metInDraft: 3, counted: { met: 1, partly: 1, missing: 0, unmarked: 0 } }))
    ).toBe('Komið í drögunum: 3 af 5. Þurfti að laga: 2 (Komið: 1 · Að hluta: 1).');
    expect(
      basisOf(row({ metInDraft: 5, counted: { met: 0, partly: 0, missing: 0, unmarked: 0 } }))
    ).toBe('Komið í drögunum: 5 af 5. Ekkert þurfti að laga.');
  });
});

describe("what a student would have been sent of a teacher's answer", () => {
  it('is the criteria with verdict, passage and sentence, and nothing else', () => {
    const teachers: Assessment = {
      lab: { id: 'orka', title: 'Orka í efnahvörfum', number: 1, course: 'EFNA2EH05' },
      handIn: { id: 'lokaskyrsla', title: 'Lokaskýrsla' },
      drafts: ['drog-fraedikafla'],
      chapters: [
        {
          id: 'tilgangur',
          title: 'Tilgangur',
          criteria: [
            {
              id: 'tilgangur/markmid',
              text: 'Markmið tilraunarinnar er sett fram.',
              judgedBy: 'tool',
              status: 'unmarked',
              draft: 'met',
              feedbackOnly: true,
              teacher: { claimed: 'met', withheldComment: 'q = 4,18 · 100 · 6,2' },
            },
          ],
        },
      ],
      rows: [row()],
      reference: ['ΔH = −57 kJ/mól'],
    };
    const students = asStudentSees(teachers);
    expect(Object.keys(students).sort()).toEqual(['chapters', 'drafts', 'handIn', 'lab']);
    expect(students.chapters[0].criteria[0]).toEqual({
      id: 'tilgangur/markmid',
      text: 'Markmið tilraunarinnar er sett fram.',
      judgedBy: 'tool',
      status: 'unmarked',
      draft: 'met',
    });
    expect(JSON.stringify(students)).not.toMatch(/4,18|57|stig|Töluvert/);
  });
});
