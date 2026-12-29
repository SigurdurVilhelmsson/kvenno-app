// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CAPTIONS_STATE_ANSWER, CATALYST_DEMO_WAITS, Level1 } from '../components/Level1';
import { challenges, shownHint } from '../data/level1-questions';
import { clockPastNextGuard } from './next-guard-clock';
import { advance, clickOption } from './playthrough';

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
  6: /afst[aö]ð|orka ≥|nógu mikil/i,
};

describe('Part 1: the hint points the way and never states the answer', () => {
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

/**
 * The demos under the questions are on screen throughout, and each prints a sentence saying
 * what its picture shows. Three of those sentences are the answer to a question in other
 * words (found 2026-12-24): the energy panel's on question 3, the catalyst demo's on
 * question 4 and the collision demo's on question 6. Siggi ruled the same day that they wait
 * for the verdict, and the next day that the whole catalyst demo does, since its diagram
 * draws the answer. A demo is neither a hint nor a verdict, so the rule on hints did not
 * reach it; the test is the same one: nothing on screen may say the answer while the
 * question is open, the second try included.
 */
describe('Part 1: a demo caption that states the answer waits for the last verdict', () => {
  const captions = (container: HTMLElement) =>
    Array.from(container.querySelectorAll('[data-demo-caption]')).map((el) => el.textContent ?? '');
  /** The energy panel's sentence, the collision demo's, and the catalyst demo's line and list. */
  const ALL_CAPTIONS = 4;

  const start = () => {
    const { container } = render(<Level1 onComplete={() => undefined} onBack={() => undefined} />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    return { container, ui };
  };

  it('shows none that says the open question\u2019s answer, on the first try or the second', () => {
    const { container, ui } = start();
    for (const challenge of challenges) {
      const says = ANSWER_SAYS[challenge.id];
      const stating = () => captions(container).filter((text) => says.test(text));
      const right = challenge.options!.find((option) => option.correct)!;
      const wrong = challenge.options!.find((option) => !option.correct)!;

      expect(stating(), `${challenge.title}: open`).toEqual([]);
      clickOption(container, wrong.text);
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      expect(stating(), `${challenge.title}: after a wrong first try`).toEqual([]);
      fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
      expect(stating(), `${challenge.title}: on the second try`).toEqual([]);
      clickOption(container, right.text);
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      // The last verdict is out: every caption is on screen again.
      expect(captions(container), `${challenge.title}: after the verdict`).toHaveLength(
        ALL_CAPTIONS
      );
      advance(ui);
    }
  });

  it('shows them again after a second wrong try, when the answer is printed', () => {
    const { container, ui } = start();
    const challenge = challenges[0];
    const [first, second] = challenge.options!.filter((option) => !option.correct);
    clickOption(container, first.text);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    clickOption(container, second.text);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    expect(captions(container)).toHaveLength(ALL_CAPTIONS);
  });

  it('holds back exactly the captions that state an answer, and leaves the rest alone', () => {
    const { container, ui } = start();
    // Question 1 holds none back, so every caption is on screen to be read.
    const all = captions(container);
    expect(all).toHaveLength(ALL_CAPTIONS);
    const answered = challenges
      .filter((challenge) => all.some((text) => ANSWER_SAYS[challenge.id].test(text)))
      .map((challenge) => challenge.id);
    expect(answered).toEqual(Object.keys(CAPTIONS_STATE_ANSWER).map(Number));
    expect(ui.getByText('Kannaðu sjálf/ur')).toBeTruthy();
  });

  it('keeps every other caption while one demo\u2019s are held back', () => {
    const { container, ui } = start();
    const held = { energy: 1, collision: 1, catalyst: 2 } as const;
    for (const challenge of challenges) {
      const demo = CAPTIONS_STATE_ANSWER[challenge.id];
      expect(captions(container), challenge.title).toHaveLength(
        ALL_CAPTIONS - (demo ? held[demo] : 0)
      );
      clickOption(container, challenge.options!.find((option) => option.correct)!.text);
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      advance(ui);
    }
  });

  it('opens the whole catalyst demo with question 4\u2019s last verdict, not before', () => {
    // Its diagram draws the lower Ea the question asks about, caption or no caption
    // (Siggi, 2026-12-25).
    const { container, ui } = start();
    const opened = () => ({
      demo: container.querySelectorAll('[aria-label^="Orkurit: Án hvata"]').length,
      line: ui.queryAllByText(CATALYST_DEMO_WAITS).length,
    });
    const open = { demo: 1, line: 0 };
    const shut = { demo: 0, line: 1 };
    for (const challenge of challenges) {
      const until = CAPTIONS_STATE_ANSWER[challenge.id] === 'catalyst' ? shut : open;
      const right = challenge.options!.find((option) => option.correct)!;
      const wrong = challenge.options!.find((option) => !option.correct)!;

      expect(opened(), `${challenge.title}: open`).toEqual(until);
      clickOption(container, wrong.text);
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      expect(opened(), `${challenge.title}: after a wrong first try`).toEqual(until);
      fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
      expect(opened(), `${challenge.title}: on the second try`).toEqual(until);
      clickOption(container, right.text);
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      expect(opened(), `${challenge.title}: after the verdict`).toEqual(open);
      advance(ui);
    }
  });
});
