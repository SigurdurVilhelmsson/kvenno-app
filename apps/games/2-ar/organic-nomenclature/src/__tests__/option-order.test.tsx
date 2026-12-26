// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { LEVEL3_CHALLENGES, LEVEL3_ITEMS, Level3 } from '../components/Level3';
import {
  advance,
  check,
  clockPastGuards,
  openLevel3Extras,
  optionTexts,
  options,
  pick,
  retry,
  throughLevel3Teaching,
  verdictText,
} from './play';

// The buttons that follow an answer ignore a press within 400 ms of appearing.
clockPastGuards();

/**
 * Level 3 rendered its four options in data order, and the correct answer sits
 * first in the data on **6 of the 10** challenges — so the top-left button was
 * right far more often than chance, without reading the question.
 *
 * Grading follows the option picked, wherever the shuffle put it. What remains to get
 * wrong is re-shuffling on every render, which would reorder the grid under a finger
 * already on its way down, or between a first try and the second; the memo is keyed on the
 * question and the run for that reason, and the third and fourth tests below hold it.
 *
 * Every query is scoped to the container this test rendered, not to `screen`.
 * The repo runs vitest with `retry: 2` and no RTL auto-cleanup, so a failing
 * attempt leaves its DOM behind and a document-wide query would then see two
 * copies of the level and report something confusing instead of the real fault.
 */

/**
 * The correct answers, written out so the test does not grade itself: the eleven counted
 * questions in the order asked, then the seven of the Ítarefni.
 */
const CORRECT_ANSWERS = [
  'Alkóhól (–OH)',
  'Karboxýlsýra (–COOH)',
  'Aldehýð (–CHO)',
  'etanól',
  'própansýra',
  'metanal',
  'própanon',
  'CH₃OH',
  'CH₃COOH',
  'CH₃CH₂CH₂OH',
  'metýletanat',
];
const EXTRA_ANSWERS = [
  'Eter (C–O–C)',
  'Amíð (–CONH₂)',
  'etoxýetan',
  'dímetýlamín',
  'cis-bút-2-en',
  'Kolefnisatómin geta ekki snúist um tvítengið',
  'pent-2-en',
];

/** Walk the teaching pages and land on the first question. */
function startChallenges() {
  const onComplete = vi.fn();
  const rendered = render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);
  const ui = within(rendered.container);
  throughLevel3Teaching(ui);
  return { onComplete, ui, ...rendered };
}

describe('the options a student sees are shuffled', () => {
  it('does not always put the correct answer in the same place', () => {
    // Challenge 1's correct answer is first in the data. Over 30 mounts it must
    // land somewhere else at least once; four-of-four agreement by luck is
    // 4^-30.
    const positions = new Set<number>();
    for (let mount = 0; mount < 30; mount++) {
      const { container, unmount } = startChallenges();
      positions.add(optionTexts(container).indexOf(CORRECT_ANSWERS[0]));
      unmount();
    }
    expect(positions.size).toBeGreaterThan(1);
    expect([...positions].every((p) => p >= 0)).toBe(true);
  });

  it('offers all four options, exactly once each', () => {
    const { container, unmount } = startChallenges();
    expect(optionTexts(container).sort()).toEqual(
      ['Alkóhól (–OH)', 'Aldehýð (–CHO)', 'Karboxýlsýra (–COOH)', 'Ketón (C–CO–C)'].sort()
    );
    unmount();
  });

  it('holds the options still while one is picked and checked', () => {
    const { container, ui, unmount } = startChallenges();
    const before = optionTexts(container);
    expect(before.length).toBe(4);
    fireEvent.click(options(container)[0]);
    expect(optionTexts(container)).toEqual(before);
    check(ui);
    expect(verdictText(container)).not.toBe('');
    expect(optionTexts(container)).toEqual(before);
    unmount();
  });

  it('holds them still for the second try', () => {
    const { container, ui, unmount } = startChallenges();
    const before = optionTexts(container);
    pick(
      container,
      before.find((text) => text !== CORRECT_ANSWERS[0])!
    );
    check(ui);
    retry(ui);
    expect(optionTexts(container)).toEqual(before);
    unmount();
  });
});

describe('grading follows the answer, not the position', () => {
  const playAll = (which: 'correct' | 'wrong') => {
    const { onComplete, container, ui, unmount } = startChallenges();
    const answerEach = (answers: readonly string[], part: string) => {
      for (const [question, answer] of answers.entries()) {
        const shown = optionTexts(container);
        expect(shown.length, `${part} ${question + 1}`).toBe(4);
        const target = which === 'correct' ? answer : shown.find((text) => text !== answer);
        expect(target, `${part} ${question + 1}: no ${which} option on screen`).toBeDefined();
        pick(container, target!);
        check(ui);
        expect(verdictText(container), `${part} ${question + 1}`).toMatch(
          which === 'correct' ? /Rétt!/ : /Rangt/
        );
        advance(ui);
      }
    };
    answerEach(CORRECT_ANSWERS, 'challenge');
    expect(onComplete).toHaveBeenCalledTimes(1);
    const [correct, total] = onComplete.mock.calls[0];
    expect(total).toBe(LEVEL3_ITEMS.length);
    // The Ítarefni is graded the same way, and changes no count.
    openLevel3Extras(ui);
    answerEach(EXTRA_ANSWERS, 'Ítarefni');
    expect(onComplete).toHaveBeenCalledTimes(1);
    unmount();
    return correct;
  };

  it('counts every correct answer, wherever the shuffle put it', () => {
    // Every challenge. Repeated so more than one arrangement runs.
    for (let run = 0; run < 5; run++) {
      expect(playAll('correct'), `run ${run}`).toBe(CORRECT_ANSWERS.length);
    }
  });

  it('counts nothing when every answer is wrong', () => {
    for (let run = 0; run < 5; run++) {
      expect(playAll('wrong'), `run ${run}`).toBe(0);
    }
  });

  it('asks every challenge in one part or the other', () => {
    expect(CORRECT_ANSWERS).toHaveLength(LEVEL3_ITEMS.length);
    expect([...CORRECT_ANSWERS, ...EXTRA_ANSWERS].sort()).toEqual(
      LEVEL3_CHALLENGES.map((challenge) => challenge.correctAnswer).sort()
    );
  });
});
