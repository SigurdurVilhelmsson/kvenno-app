// @vitest-environment jsdom
import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { answer1, onward, openLevel1, pick1, press, stubBrowser, type Play } from './play';
import { LEVEL1_CHALLENGES } from '../data/level1-challenges';

/**
 * Stig 1's feedback carries a misconception note (`Algeng villa:`), the one line
 * a student who reads nothing else still sees, so it has to name a mistake the
 * question can actually diagnose — or be left out.
 *
 * Until 2026-10-23 every wrong answer showed the same note, `… pH fer ekki
 * alltaf í 7!`, so a student wrong about methyl orange's colour at pH 2 was told
 * about pH 7 at equivalence. Mobile-pass decision 112 maps the note by question:
 * strong–strong for 1, weak–strong for 2, the buffer region for 5, choosing an
 * indicator for 6, and none for 3 and 4, which read a colour off a range.
 *
 * Each note states the fact its question asks for. So since 2026-12-22, when a
 * wrong first try became one that may be tried again, the note comes with the
 * printed answer after a second wrong try, and not with the first verdict.
 */

beforeAll(stubBrowser);

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** The note each question's wrong answer must show, or null for none. */
const EXPECTED: Record<number, string | null> = {
  1: 'Sterk sýra + sterkur basi gefur pH = 7 við jafngildi',
  2: 'Veik sýra + sterkur basi gefur pH > 7 við jafngildi',
  3: null,
  4: null,
  5: 'stuðpúðasvæðið þar sem pH breytist hægt',
  6: 'Litvísirinn þarf að skipta um lit þar sem ferillinn er brattastur',
  7: 'Veikur basi + sterk sýra gefur pH < 7 við jafngildi',
};

/** The text of the `Algeng villa:` note on screen, or null when there is none. */
function shownNote(): string | null {
  const label = [...document.querySelectorAll('span')].find(
    (s) => s.textContent?.trim() === 'Algeng villa:'
  );
  return label?.parentElement?.textContent ?? null;
}

/** Plays Stig 1 through and collects the note under each question's last verdict. */
function playLevel1(how: Play): Map<number, string | null> {
  openLevel1();
  const notes = new Map<number, string | null>();
  for (const challenge of LEVEL1_CHALLENGES) {
    answer1(challenge, how);
    notes.set(challenge.id, shownNote());
    onward();
  }
  return notes;
}

describe('Stig 1 misconception note', () => {
  it('covers every question', () => {
    expect(Object.keys(EXPECTED).map(Number)).toEqual(LEVEL1_CHALLENGES.map((c) => c.id));
  });

  it('names the mistake each question can diagnose, and nothing on 3 and 4', () => {
    const notes = playLevel1('twice');
    for (const [id, expected] of Object.entries(EXPECTED)) {
      const note = notes.get(Number(id));
      if (expected === null) expect(note, `question ${id}`).toBeNull();
      else expect(note, `question ${id}`).toContain(expected);
    }
  });

  it('never shows the old pH 7 note', () => {
    for (const note of playLevel1('twice').values()) {
      expect(note ?? '').not.toContain('pH fer ekki alltaf í 7');
    }
  });

  it('shows no note on a right answer, at once or on the second try', () => {
    for (const [id, note] of playLevel1('right')) expect(note, `question ${id}`).toBeNull();
    cleanup();
    for (const [id, note] of playLevel1('second')) expect(note, `question ${id}`).toBeNull();
  });

  it('shows no note with a first wrong verdict, which would give the answer away', () => {
    openLevel1();
    for (const challenge of LEVEL1_CHALLENGES) {
      pick1(challenge, false);
      press('Athuga');
      expect(shownNote(), `question ${challenge.id}`).toBeNull();
      onward();
    }
  });
});
