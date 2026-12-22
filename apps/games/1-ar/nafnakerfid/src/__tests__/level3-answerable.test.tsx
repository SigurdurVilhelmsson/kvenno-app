// @vitest-environment jsdom
import { render, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  addPart,
  check,
  formula,
  nameFor,
  next,
  result,
  setup,
  t,
  tray,
  verdictText,
} from './play';
import { Level3 } from '../components/Level3';
import { segmentName } from '../data/naming';

setup();

/**
 * Play Stig 3 the way a student does, and require every question to be
 * answerable.
 *
 * This is the direct guard on the defect. The level asks the student to build a
 * compound's name out of clickable parts, and for two thirds of its pool the
 * parts on offer could not spell the name — so no sequence of clicks was ever
 * marked correct. Unit tests over the data would not have caught it, because
 * the data was fine; the tray was not.
 *
 * So this drives the real component: read the formula it is showing, look up how
 * that name decomposes, click those parts in order, and require "Rétt!". Ten
 * questions per run, and the run is repeated, because the compounds and the
 * distractors are both shuffled.
 */

describe('every question Stig 3 asks can be answered', () => {
  const playOneRun = () => {
    const onComplete = vi.fn();
    render(<Level3 t={t} onComplete={onComplete} onBack={vi.fn()} />);

    for (let question = 0; question < 10; question++) {
      const shown = formula();
      const expected = nameFor(shown);
      const segments = segmentName(expected);
      expect(segments, `${shown} did not decompose`).not.toBeNull();

      const offered = within(tray())
        .getAllByRole('button')
        .map((b) => b.textContent);
      for (const segment of segments!) {
        expect(offered, `no "${segment.text}" part offered for ${shown} (${expected})`).toContain(
          segment.text
        );
        addPart(segment.text);
      }

      check();
      // A correct answer must be graded so, at the first check.
      expect(verdictText(), `${shown} was marked wrong for its own name, ${expected}`).toContain(
        'Rétt!'
      );
      next();
    }

    // Full marks: ten questions, each right at the first check.
    expect(result()).toBe('10 af 10 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(10, 10);
  };

  it.each([0, 1, 2, 3, 4])('run %i', () => {
    playOneRun();
  });
});
