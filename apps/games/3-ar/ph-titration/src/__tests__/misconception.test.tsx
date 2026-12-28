// @vitest-environment jsdom
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { LEVEL1_CHALLENGES } from '../data/level1-challenges';
import {
  answer1,
  onward,
  openLevel1,
  optionOf,
  pick1,
  press,
  stubBrowser,
  type Play,
} from './play';

/**
 * Part 1's feedback carries a misconception note (`Algeng villa:`), the one line
 * a student who reads nothing else still sees, so it has to name a mistake the
 * question can actually diagnose — or be left out.
 *
 * Until 2026-10-23 every wrong answer showed the same note, `… pH fer ekki
 * alltaf í 7!`, so a student wrong about methyl orange's colour at pH 2 was told
 * about pH 7 at equivalence. Mobile-pass decision 112 mapped the note by question,
 * and gave none to 3 and 4, which read a colour off a range. Since the clarity review
 * (2026-12-27) the note belongs to the option picked: one note per question fitted one
 * wrong option and spoke past the student who had picked another.
 *
 * Each is worded as the mistake, since the panel prints it after `Algeng villa:`; the
 * old ones stated the fact, so the panel called a true sentence a common mistake.
 *
 * Each note says enough to answer its question. So since 2026-12-22, when a
 * wrong first try became one that may be tried again, the note comes with the
 * printed answer after a second wrong try, and not with the first verdict.
 */

beforeAll(stubBrowser);

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** The questions whose wrong options name no mistake: they read a colour off a range. */
const WITHOUT_NOTES = [3, 4];

/** The text of the `Algeng villa:` note on screen, or null when there is none. */
function shownNote(): string | null {
  const label = [...document.querySelectorAll('span')].find(
    (s) => s.textContent?.trim() === 'Algeng villa:'
  );
  return label?.parentElement?.textContent ?? null;
}

/** Plays part 1 through and collects the note under each question's last verdict. */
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

describe('Part 1 misconception note', () => {
  it('belongs to every wrong option, except on questions 3 and 4, and to no right one', () => {
    for (const challenge of LEVEL1_CHALLENGES) {
      for (const option of challenge.options!) {
        const expected = !option.isCorrect && !WITHOUT_NOTES.includes(challenge.id);
        expect(Boolean(option.mistake), `question ${challenge.id}, ${option.id}`).toBe(expected);
        if (option.mistake) expect(option.mistake).toMatch(/^Að /);
      }
    }
  });

  it('shows the note of the option picked', () => {
    const wrongOnes = Math.max(
      ...LEVEL1_CHALLENGES.map((c) => c.options!.filter((o) => !o.isCorrect).length)
    );
    for (let n = 0; n < wrongOnes; n++) {
      openLevel1();
      for (const challenge of LEVEL1_CHALLENGES) {
        const wrong = challenge.options!.filter((o) => !o.isCorrect);
        const option = wrong[n % wrong.length];
        pick1(challenge, false);
        press('Athuga');
        press('Reyna aftur');
        fireEvent.click(optionOf(option.labelIs));
        press('Athuga');
        const note = shownNote();
        if (option.mistake) expect(note ?? 'no note').toContain(option.mistake);
        else expect(note, `question ${challenge.id}`).toBeNull();
        onward();
      }
      cleanup();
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
