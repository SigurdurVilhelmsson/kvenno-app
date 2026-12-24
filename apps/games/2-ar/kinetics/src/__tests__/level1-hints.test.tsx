// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import { advance, clickOption } from './playthrough';
import { Level1 } from '../components/Level1';
import { challenges, shownHint } from '../data/level1-questions';

// Næsta ignores a press within 400 ms of appearing; this test presses it at once.
clockPastNextGuard();

/**
 * One rule for every game (Siggi, 2026-12-23; docs/REVIEW-QUEUE.md C3 and C35): a hint may
 * point the way, never state the answer. Each question here has four hint tiers and the
 * level shows one. Until 2026-12-24 it showed `method` on every question, which on three of
 * them (the catalyst, the surface area, the collision theory) is the right option in other
 * words. Those three show the tier before it, and the collision theory's got a new one,
 * since the old one named both things a collision needs.
 *
 * What the answer says, per question: the words of the right option that a hint must not use.
 */
const ANSWER_SAYS: Record<number, RegExp> = {
  1: /0,05/,
  2: /tvöfald/i,
  3: /fleiri sameindir|nógu mikla orku/i,
  4: /lækk/i,
  5: /meira yfirborð|fleiri árekstr/i,
  6: /stefn|orka ≥|nógu mikil/i,
};

describe('Stig 1: the hint points the way and never states the answer', () => {
  it('has the answer\u2019s own words on record for every question', () => {
    for (const challenge of challenges) {
      const right = challenge.options!.find((option) => option.correct)!;
      expect(ANSWER_SAYS[challenge.id], challenge.title).toBeDefined();
      expect(right.text, challenge.title).toMatch(ANSWER_SAYS[challenge.id]);
    }
  });

  it('shows no hint that uses them', () => {
    for (const challenge of challenges) {
      expect(shownHint(challenge), challenge.title).not.toMatch(ANSWER_SAYS[challenge.id]);
    }
  });

  it('shows an earlier tier exactly where the third one states the answer', () => {
    const stating = challenges.filter((c) => ANSWER_SAYS[c.id].test(c.hints.method));
    expect(stating.map((c) => c.title)).toEqual([
      'Hvatar',
      'Yfirborðsflatarmál',
      'Árekstrakenningin',
    ]);
    for (const challenge of challenges) {
      expect(challenge.hintTier, challenge.title).toBe(
        stating.includes(challenge) ? 'strategy' : undefined
      );
    }
  });

  it('prints that hint, and nothing else, in the hint box of every question', () => {
    const { container } = render(<Level1 onComplete={() => undefined} onBack={() => undefined} />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    for (const challenge of challenges) {
      fireEvent.click(ui.getByRole('button', { name: 'Vísbending' }));
      // The hint's own box: the demos further down the page have captions of their own.
      const box = ui.getByText('Vísbending:', { exact: false }).parentElement!;
      expect(box.textContent, challenge.title).toBe(`Vísbending: ${shownHint(challenge)}`);
      clickOption(container, challenge.options!.find((option) => option.correct)!.text);
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      advance(ui);
    }
  });
});
