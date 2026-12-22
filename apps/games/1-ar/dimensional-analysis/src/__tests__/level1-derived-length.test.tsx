// @vitest-environment jsdom
/**
 * Stig 1 counts its challenges instead of assuming six.
 *
 * The level hardcoded six in four places — "6 áskoranir" on the intro, mastery
 * at `questionsAnswered >= 6` and `questionsCorrect >= 5`, and `maxScore` 600 —
 * while its header, progress bar and summary already read `challenges.length`.
 * Adding or removing a challenge would then have told a student who had done
 * every one that they had not mastered the level. This runs the level on the
 * first three challenges only: the intro, the bar and the result all say three,
 * and the level is reported finished once, as its result screen opens.
 */

import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { Level1Conceptual } from '../components/Level1Conceptual';

vi.mock('../components/challenges/challengeData', async (importOriginal) => {
  const original = await importOriginal<typeof import('../components/challenges/challengeData')>();
  return { ...original, challenges: original.challenges.slice(0, 3) };
});

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
// After the fake timers are installed, which replace `performance`.
clockPastNextGuard();

describe('a Stig 1 of three challenges', () => {
  it('says three everywhere, and a full run of three finishes the level', () => {
    const onComplete = vi.fn();
    const { container } = render(<Level1Conceptual onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    const next = () =>
      fireEvent.click(ui.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));

    expect(ui.getByText('3 áskoranir')).toBeTruthy();
    fireEvent.click(ui.getByRole('button', { name: /Byrja/ }));
    expect(container.textContent).toContain('1/3');

    fireEvent.click(ui.getByRole('button', { name: 'Bæta við 1 lítra' }));
    next();
    fireEvent.click(ui.getByRole('button', { name: '1000 mL' }));
    fireEvent.click(ui.getByRole('button', { name: '1 L' }));
    next();
    fireEvent.click(ui.getAllByRole('button').find((b) => b.textContent === '1 L1000 mL')!);
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    // The last challenge's button opens the result, as in every counted section.
    expect(ui.queryByRole('button', { name: 'Næsta' })).toBeNull();
    expect(onComplete).not.toHaveBeenCalled();
    next();

    expect(container.textContent).toContain('Þú kláraðir allar 3 áskoranirnar');
    // The level cannot end wrong, so its result reads Lokið and carries no count.
    expect(container.textContent).toContain('Lokið');
    expect(container.textContent).not.toMatch(/af 3 rétt/);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
