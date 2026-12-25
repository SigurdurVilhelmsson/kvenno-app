// @vitest-environment jsdom
/**
 * The reviews kept in the browser: a student's own, listed for the account that made them, and
 * what is shown of the results the tool saved before its rewrite.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  KEPT,
  deleteOldReview,
  deleteReview,
  oldReviews,
  saveReview,
  savedReviews,
} from '../review/history';
import type { Assessment } from '../review/types';

const assessment = (handIn = 'drog-fraedikafla'): Assessment => ({
  lab: { id: 'orka', title: 'Orka í efnahvörfum', number: 1, course: 'EFNA2EH05' },
  handIn: { id: handIn, title: handIn },
  drafts: [],
  chapters: [{ id: 'fraedikafli', title: 'Fræðilegur bakgrunnur', criteria: [] }],
});

const at = (minute: number) => new Date(Date.UTC(2027, 0, 20, 10, minute));

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('saved reviews', () => {
  it('lists an account its own reviews, newest first', () => {
    saveReview('anna', assessment('drog-fraedikafla'), at(1));
    saveReview('anna', assessment('lokaskyrsla'), at(3));
    saveReview('bjorn', assessment('drog-nidurstodukafla'), at(2));

    expect(savedReviews('anna').map((review) => review.assessment.handIn.id)).toEqual([
      'lokaskyrsla',
      'drog-fraedikafla',
    ]);
    expect(savedReviews('bjorn')).toHaveLength(1);
    expect(savedReviews('')).toEqual([]);
  });

  it(`keeps an account's ${KEPT} newest and leaves another account's alone`, () => {
    saveReview('bjorn', assessment(), at(0));
    for (let minute = 1; minute <= KEPT + 3; minute += 1)
      saveReview('anna', assessment(), at(minute));

    const kept = savedReviews('anna');
    expect(kept).toHaveLength(KEPT);
    expect(kept[0].savedAt).toBe(at(KEPT + 3).toISOString());
    expect(kept[kept.length - 1].savedAt).toBe(at(4).toISOString());
    expect(savedReviews('bjorn')).toHaveLength(1);
  });

  it('deletes one review', () => {
    const first = saveReview('anna', assessment(), at(1));
    saveReview('anna', assessment(), at(2));
    deleteReview(first!.id);
    expect(savedReviews('anna').map((review) => review.savedAt)).toEqual([at(2).toISOString()]);
  });

  it('passes over what it cannot read', () => {
    saveReview('anna', assessment(), at(1));
    localStorage.setItem('lab-report-review:brotid', '{not json');
    localStorage.setItem('lab-report-review:annad', JSON.stringify({ id: 'annad', owner: 'anna' }));
    expect(savedReviews('anna')).toHaveLength(1);
  });

  it('remembers nothing, and breaks nothing, where the browser refuses storage', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(saveReview('anna', assessment(), at(1))).toBeUndefined();
    expect(savedReviews('anna')).toEqual([]);
  });
});

describe('results of the tool before its rewrite', () => {
  const session = (id: string, over: Record<string, unknown>) =>
    localStorage.setItem(
      `grading_session:${id}`,
      JSON.stringify({ id, name: 'x', timestamp: at(1).toISOString(), fileCount: 1, ...over })
    );

  const feedback = {
    filename: 'Jóna Jónsdóttir skýrsla.docx',
    heildareinkunn: '25/30',
    totalPoints: 25,
    maxTotalPoints: 30,
    styrkir: ['Skýr uppsetning.'],
    sections: {
      fraedi: {
        present: true,
        points: 6,
        maxPoints: 8,
        improvements: ['Útskýra reglu Le Chatelier.'],
      },
      lokaord: { present: false, points: 0, maxPoints: 4, athugasemdir: 'Lokaorð vantar.' },
      tilgangur: { present: true, points: 2, maxPoints: 2 },
    },
    næstuSkref: ['Bæta við lokaorðum.'],
  };

  it("lists a student's results as sentences, in the report's order, with today's lab id", () => {
    session('gamalt', { mode: 'student', experiment: 'hlutleysing_syru', results: [feedback] });
    expect(oldReviews()).toEqual([
      {
        id: 'gamalt',
        savedAt: at(1).toISOString(),
        lab: 'hlutleysing-syru',
        parts: [
          { title: 'Almennt', lines: ['Skýr uppsetning.'] },
          { title: 'Fræðikafli', lines: ['Útskýra reglu Le Chatelier.'] },
          { title: 'Lokaorð', lines: ['Lokaorð vantar.'] },
          { title: 'Næstu skref', lines: ['Bæta við lokaorðum.'] },
        ],
      },
    ]);
  });

  it('shows none of its points and not the name of the file', () => {
    session('gamalt', { mode: 'student', experiment: 'jafnvaegi', results: [feedback] });
    const shown = JSON.stringify(oldReviews());
    expect(shown).not.toMatch(/25|30|\b6\b|\b8\b/);
    expect(shown).not.toMatch(/Jóna|docx/);
  });

  it("never lists a teacher's results, which are about other people's reports", () => {
    session('kennari', { mode: 'teacher', experiment: 'jafnvaegi', results: [feedback] });
    expect(oldReviews()).toEqual([]);
    expect(localStorage.getItem('grading_session:kennari')).not.toBeNull();
  });

  it('leaves out a session with nothing to read, and deletes one when asked', () => {
    session('tomt', {
      mode: 'student',
      experiment: 'jafnvaegi',
      results: [{ filename: 'a', sections: {} }],
    });
    session('gamalt', { mode: 'student', experiment: 'ókunn', results: [feedback] });
    expect(oldReviews().map((review) => [review.id, review.lab])).toEqual([['gamalt', undefined]]);
    deleteOldReview('gamalt');
    expect(oldReviews()).toEqual([]);
  });
});
