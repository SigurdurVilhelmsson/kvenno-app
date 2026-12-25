// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { hintCostLabel } from '@shared/components';

import App from '../App';
import { getQuestionsForLevel } from '../data';
import { questions } from '../data/questions';
import { answerText, hintReveal, hintsOffered } from '../utils/gas-calculations';
import { givenLabel } from '../utils/given';

/**
 * The last hint states the answer, so a right answer given with it open does not count
 * (Item 1 as applied, call 3, Siggi 2026-10-23). Every question's fourth hint ends on the
 * number the grader accepts (`Reiknaðu: V = 3,82 L`): typing it back is copying the answer,
 * as it is after "Sýna lausn". The earlier tiers stay free (decision 2).
 *
 * Until this ruling a right answer counted after every hint, so a student could open four
 * hints on each question and finish a round "13 af 13 rétt" without working one.
 *
 * **The hint before it leaves only arithmetic, and does not count either (Siggi,
 * 2026-12-23: one rule in every game).** Every question's third hint is the substitution,
 * each number in its place (`Settu inn: V = (0,15)(0,08206)(310)/(1,0)`), so what is left
 * is a calculator's work. The verdict says which hint it was. The two hints before it,
 * the law and the rearranged formula, stay free. Keppnishamur, which scores, offers only
 * those two.
 *
 * **The button says so before the hint is opened (Siggi, 2026-12-24).** Until then the
 * third and fourth hint stood behind the same `Vísbending` as the two free ones, and a
 * student learned what they cost from the verdict, after the answer was in. Now the
 * button for the third reads `Sýna útreikninginn (svarið telst þá ekki með)` and the one
 * for the fourth `Sýna svarið (svarið telst þá ekki með)`, the shared `HintButton`'s
 * words, which the Year 1 and Year 2 games with such a hint say too.
 *
 * Math.random is pinned to 0, so a round plays its level in the level's own order.
 */

const KEY = 'gas-law-challenge-progress';
const NOT_COUNTED = 'Síðasta vísbendingin gaf svarið, svo svarið telst ekki með.';
const ARITHMETIC_SHOWN = 'Vísbendingin sýndi útreikninginn, svo svarið telst ekki með.';
/** The shared button's words for the two hints that cost the count. */
const HINT_SHOWS_ARITHMETIC = hintCostLabel('arithmetic');
const HINT_SHOWS_ANSWER = hintCostLabel('answer');
/** The button above the worked solution, while it is closed. */
const SHOW_SOLUTION = 'Sýna lausn (svarið telst þá ekki með)';

/** The numbers written in a string, Icelandic decimal comma included. */
const numbersIn = (text: string): string[] => text.match(/\d+(?:,\d+)?/g) ?? [];

function settle(ms = 500) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** Skip the law step where there is one. */
function skipLaw() {
  const skip = screen.queryByRole('button', { name: 'Sleppa' });
  if (skip) {
    fireEvent.click(skip);
    settle();
  }
}

/** The one hint button on screen, whatever it says, or null once every hint is open. */
function hintButton(): HTMLElement | null {
  const found = screen
    .queryAllByRole('button')
    .filter((button) =>
      ['Vísbending', HINT_SHOWS_ARITHMETIC, HINT_SHOWS_ANSWER].includes(
        (button.textContent ?? '').replace(/\s+/g, ' ').trim()
      )
    );
  expect(found.length).toBeLessThanOrEqual(1);
  return found[0] ?? null;
}

function openHints(count: number) {
  for (let i = 0; i < count; i++) {
    fireEvent.click(hintButton()!);
  }
}

function answer(value: string) {
  skipLaw();
  fireEvent.change(screen.getByLabelText(/Svar fyrir/), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
  settle();
}

function next() {
  fireEvent.click(screen.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
  settle();
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0);
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
  // jsdom has no canvas; the particle simulation copes with a missing context.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  // Næsta drops a press within 400 ms of appearing (the double-tap guard).
  let t = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (t += 500));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('the hints', () => {
  it.each(questions.map((q) => [q.id, q] as const))(
    'question %i: only the last hint states the answer',
    (_id, q) => {
      const ans = answerText(q);
      expect(numbersIn(q.hints[q.hints.length - 1])).toContain(ans);
      for (const hint of q.hints.slice(0, -1)) {
        expect(numbersIn(hint), hint).not.toContain(ans);
      }
    }
  );

  it.each(questions.map((q) => [q.id, q] as const))(
    'question %i: the hint before the last is the substitution, and no earlier one is',
    (_id, q) => {
      expect(q.hints).toHaveLength(4);
      // Every number the law needs, in either state, as the worked solution writes it.
      // A temperature stated in °C goes in as its kelvin.
      const values = [q.given, q.second ?? {}].flatMap((state) =>
        (['P', 'V', 'T', 'n'] as const).flatMap((v) => {
          const given = state[v];
          if (!given) return [];
          return [given.celsius === undefined ? givenLabel(given) : String(given.value)];
        })
      );
      const holdsAll = (hint: string) => values.every((value) => numbersIn(hint).includes(value));
      expect(holdsAll(q.hints[2]), q.hints[2]).toBe(true);
      expect(holdsAll(q.hints[0]), q.hints[0]).toBe(false);
      expect(holdsAll(q.hints[1]), q.hints[1]).toBe(false);
    }
  );

  it('reveal by tier: two are free, then the arithmetic, then the answer', () => {
    for (const q of questions) {
      expect([0, 1, 2, 3, 4].map((shown) => hintReveal(q, shown))).toEqual([
        null,
        null,
        null,
        'arithmetic',
        'answer',
      ]);
      expect(hintsOffered(q, 'practice')).toBe(4);
      expect(hintsOffered(q, 'challenge')).toBe(2);
    }
  });
});

describe('Æfingahamur', () => {
  it('does not count a right answer given with either of the last two hints open; the earlier tiers still count', () => {
    const { container } = render(<App />);
    const level3 = getQuestionsForLevel(3);
    expect(level3).toHaveLength(4);

    fireEvent.click(screen.getByRole('button', { name: /Stig 3: Samanburður/ }));
    settle();

    // 1: right with every hint open, the last among them. Does not count.
    skipLaw();
    openHints(level3[0].hints.length);
    answer(answerText(level3[0]));
    expect(document.getElementById('gas-law-verdict')?.textContent).toContain(NOT_COUNTED);
    next();

    // 2: right with every hint but the last open: the substitution is on screen. Does not
    // count, and the verdict says it was the arithmetic that was shown, not the answer.
    skipLaw();
    openHints(level3[1].hints.length - 1);
    answer(answerText(level3[1]));
    expect(document.getElementById('gas-law-verdict')?.textContent).toContain(ARITHMETIC_SHOWN);
    expect(container.textContent).not.toContain(NOT_COUNTED);
    next();

    // 3: wrong, with the last hint open: a wrong answer is not told it would not count.
    skipLaw();
    openHints(level3[2].hints.length);
    answer('999999');
    expect(container.textContent).not.toContain('telst ekki með');
    next();

    // 4: right with the two free hints open. Counts, and says nothing.
    skipLaw();
    openHints(level3[3].hints.length - 2);
    answer(answerText(level3[3]));
    expect(container.textContent).not.toContain('telst ekki með');
    next();

    expect(screen.getByText('1 af 4 rétt')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(KEY)!).practice).toEqual({
      3: { correct: 1, total: 4 },
    });
  });
});

describe('the hint button says what the next hint costs, before it is opened', () => {
  it('says them in the words every game shares', () => {
    expect(HINT_SHOWS_ARITHMETIC).toBe('Sýna útreikninginn (svarið telst þá ekki með)');
    expect(HINT_SHOWS_ANSWER).toBe('Sýna svarið (svarið telst þá ekki með)');
  });

  it.each([1, 2, 3] as const)(
    'Stig %i: two free hints, then the arithmetic, then the answer',
    (level) => {
      render(<App />);
      const first = getQuestionsForLevel(level)[0];
      expect(first.hints).toHaveLength(4);
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Stig ${level}: `) }));
      settle();
      skipLaw();

      // The law and the rearranged formula cost nothing, and their button says nothing more.
      expect(screen.getByRole('button', { name: 'Vísbending' })).toBeTruthy();
      openHints(1);
      expect(screen.getByRole('button', { name: 'Vísbending' })).toBeTruthy();
      openHints(1);

      // The third is the substitution. Its button names it and what it costs.
      expect(screen.queryByRole('button', { name: 'Vísbending' })).toBeNull();
      expect(screen.getByRole('button', { name: HINT_SHOWS_ARITHMETIC })).toBeTruthy();
      expect(document.body.textContent).not.toContain(first.hints[2]);
      openHints(1);
      expect(document.body.textContent).toContain(first.hints[2]);

      // The fourth states the answer.
      expect(screen.queryByRole('button', { name: HINT_SHOWS_ARITHMETIC })).toBeNull();
      expect(screen.getByRole('button', { name: HINT_SHOWS_ANSWER })).toBeTruthy();
      expect(document.body.textContent).not.toContain(first.hints[3]);
      openHints(1);
      expect(document.body.textContent).toContain(first.hints[3]);
      expect(hintButton()).toBeNull();
    }
  );

  it('agrees with the rule that decides whether the answer counts', () => {
    // The button and the verdict read one function, so they cannot say different things.
    render(<App />);
    const first = getQuestionsForLevel(1)[0];
    fireEvent.click(screen.getByRole('button', { name: /^Stig 1: / }));
    settle();
    const WORDS = { arithmetic: HINT_SHOWS_ARITHMETIC, answer: HINT_SHOWS_ANSWER } as const;
    for (let shown = 0; shown < first.hints.length; shown++) {
      const reveals = hintReveal(first, shown + 1);
      const text = (hintButton()!.textContent ?? '').replace(/\s+/g, ' ').trim();
      expect(text).toBe(reveals ? WORDS[reveals] : 'Vísbending');
      openHints(1);
    }
  });

  it('says it again on the second try, where the hints carry over', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Stig 1: / }));
    settle();
    openHints(2);
    answer('999999');
    fireEvent.click(screen.getByRole('button', { name: 'Reyna aftur' }));
    settle();
    expect(screen.getByRole('button', { name: HINT_SHOWS_ARITHMETIC })).toBeTruthy();
  });
});

/**
 * Opening the worked solution costs the count as the last hint does, and its button said
 * nothing of it until 2026-12-25 (Siggi, "Make all ten").
 */
describe('Sýna lausn says that the answer will not count, before it is opened', () => {
  it.each([1, 2, 3] as const)('Stig %i', (level) => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Stig ${level}: `) }));
    settle();
    skipLaw();

    // Said while the solution is closed, not on the button that closes it.
    fireEvent.click(screen.getByRole('button', { name: SHOW_SOLUTION }));
    expect(screen.getByRole('button', { name: 'Fela lausn' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: SHOW_SOLUTION })).toBeNull();

    // Closing it again changes nothing: the solution has been seen.
    fireEvent.click(screen.getByRole('button', { name: 'Fela lausn' }));
    expect(screen.getByRole('button', { name: SHOW_SOLUTION })).toBeTruthy();
    answer(answerText(getQuestionsForLevel(level)[0]));
    expect(document.getElementById('gas-law-verdict')?.textContent).toContain(
      'Lausnin var opin þegar þú svaraðir, svo svarið telst ekki með.'
    );
  });
});

describe('Keppnishamur', () => {
  // It scores, and offers no worked solution, so its hints stop before the first one that
  // reveals: the substitution, which leaves only arithmetic.
  it('offers the two hints that reveal nothing, and a right answer still scores in full', () => {
    const { container } = render(<App />);
    const first = getQuestionsForLevel(1)[0];
    fireEvent.click(screen.getByRole('button', { name: 'Byrja keppni: Stig 1' }));
    settle();

    openHints(first.hints.length - 2);
    // With the last offered hint open the button is gone: nothing is left to ask for, and
    // no button here ever warns of a cost, since no hint on offer has one.
    expect(hintButton()).toBeNull();
    expect(document.body.textContent).not.toContain('telst þá ekki með');
    expect(container.textContent).toContain(first.hints[first.hints.length - 3]);
    expect(container.textContent).not.toContain(first.hints[first.hints.length - 2]);
    expect(container.textContent).not.toContain(first.hints[first.hints.length - 1]);

    answer(answerText(first));
    expect(document.getElementById('gas-law-verdict')?.textContent).not.toContain('telst ekki með');
    // Exact (150) with more than 60 s left (+50).
    expect(screen.getByText('+200 stig')).toBeTruthy();
  });

  it('does not open the last two hints from the keyboard either', () => {
    const { container } = render(<App />);
    const first = getQuestionsForLevel(1)[0];
    fireEvent.click(screen.getByRole('button', { name: 'Byrja keppni: Stig 1' }));
    settle();

    for (let i = 0; i < first.hints.length + 1; i++) fireEvent.keyDown(window, { key: 'h' });
    expect(container.textContent).toContain(first.hints[first.hints.length - 3]);
    expect(container.textContent).not.toContain(first.hints[first.hints.length - 2]);
    expect(container.textContent).not.toContain(first.hints[first.hints.length - 1]);
  });
});
