import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MISSED_HEADING, REPEAT_OPEN, ResultScreen, TOLD_NOTE, usePracticeRun } from '../Practice';

/**
 * The result says how many were right on the first try, lists what was missed and lets the student
 * practise that alone (Siggi, 2026-12-30: "Fix 1, 2 and 5 first", the independent review's second
 * finding). `N af M rétt` is counted as before: a right second try counts.
 */

const QUESTIONS = ['Fyrsta', 'Önnur', 'Þriðja', 'Fjórða'];

interface HlutiProps {
  group?: number;
  repeats?: boolean;
  question?: (place: number) => string;
}

function Hluti({ group = 1, repeats, question }: HlutiProps) {
  const run = usePracticeRun(QUESTIONS.length, { group, question });
  if (run.done) {
    return (
      <ResultScreen
        title="Hluti"
        correct={run.correctCount}
        total={run.total}
        repeats={repeats}
        onMenu={() => {}}
        onAgain={() => run.restart()}
      />
    );
  }
  return (
    <div>
      <div data-item-start>
        <p>{QUESTIONS[run.index]}</p>
        <svg>
          <text>teikning</text>
        </svg>
      </div>
      <button onClick={() => run.check(true)}>rétt</button>
      <button onClick={() => run.check(false)}>rangt</button>
      <button onClick={() => run.check(true, true)}>gefið</button>
      <button onClick={run.retry}>aftur</button>
      <button onClick={run.next}>{run.isLast ? 'niðurstöður' : 'næsta'}</button>
    </div>
  );
}

const press = (...names: string[]) =>
  names.forEach((name) => fireEvent.click(screen.getByRole('button', { name })));
const pastGuard = () =>
  act(() => {
    vi.advanceTimersByTime(500);
  });
const text = (selector: string) => document.querySelector(selector)?.textContent ?? null;
const asked = () => text('[data-item-start] p');
const listed = () =>
  [...document.querySelectorAll('[data-result-missed] li')].map((li) => li.textContent);

/** First right at once, the second right after a slip, the third missed, the fourth told. */
function playMixed() {
  press('rétt', 'næsta');
  press('rangt', 'aftur', 'rétt', 'næsta');
  press('rangt', 'aftur', 'rangt', 'næsta');
  press('gefið', 'niðurstöður');
  pastGuard();
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['performance', 'Date', 'setTimeout', 'clearTimeout'] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('the result of a run', () => {
  it('counts as before, and says first and second tries apart', () => {
    render(<Hluti />);
    playMixed();
    expect(text('[data-result]')).toBe('2 af 4 rétt');
    expect(text('[data-result-tries]')).toBe('1 í fyrstu tilraun, 1 í annarri');
  });

  it('lists what was missed, as it was asked', () => {
    render(<Hluti />);
    playMixed();
    expect(screen.getByText(MISSED_HEADING)).toBeTruthy();
    expect(listed()).toEqual(['3 Þriðja', `4 Fjórða (${TOLD_NOTE})`]);
  });

  it('lists a question passed without an answer', () => {
    render(<Hluti />);
    press('næsta', 'rétt', 'næsta', 'rétt', 'næsta', 'rétt', 'niðurstöður');
    expect(listed()).toEqual(['1 Fyrsta']);
  });

  it('has no list where everything was right', () => {
    render(<Hluti />);
    press('rétt', 'næsta', 'rétt', 'næsta', 'rétt', 'næsta', 'rétt', 'niðurstöður');
    expect(text('[data-result-tries]')).toBe('Allt rétt í fyrstu tilraun');
    expect(text('[data-result-missed]')).toBeNull();
  });

  it('leaves the words of a drawing out of the question', () => {
    render(<Hluti />);
    playMixed();
    expect(text('[data-result-missed]')).not.toContain('teikning');
  });

  it('takes the question from the section where it words one itself', () => {
    render(<Hluti question={(place) => `Spurning ${place + 1}`} />);
    playMixed();
    expect(listed()[0]).toContain('Spurning 3');
  });

  it('shows no record of another run', () => {
    render(<Hluti />);
    playMixed();
    const other = render(<ResultScreen title="Annar" correct={3} total={4} onMenu={() => {}} />);
    expect(other.container.querySelector('[data-result-tries]')).toBeNull();
    expect(other.container.querySelector('[data-result-missed]')).toBeNull();
  });
});

describe('practising what was missed', () => {
  it('asks only that, and leaves the result as it was', () => {
    render(<Hluti />);
    playMixed();
    press(REPEAT_OPEN);
    expect(asked()).toBe('Þriðja');
    press('rétt', 'næsta');
    expect(asked()).toBe('Fjórða');
    press('rangt', 'aftur', 'rangt', 'niðurstöður');
    pastGuard();
    expect(text('[data-result]')).toBe('2 af 4 rétt');
    expect(text('[data-result-tries]')).toBe('1 í fyrstu tilraun, 1 í annarri');
    expect(text('[data-result-repeated]')).toContain('1 af 2 rétt');
    // What is still missed can be practised once more.
    expect(listed()).toEqual([`4 Fjórða (${TOLD_NOTE})`]);
    press(REPEAT_OPEN);
    expect(asked()).toBe('Fjórða');
  });

  it('brings the steps of one problem back together', () => {
    render(<Hluti group={2} />);
    press('rétt', 'næsta', 'rétt', 'næsta', 'rétt', 'næsta');
    press('rangt', 'aftur', 'rangt', 'niðurstöður');
    pastGuard();
    press(REPEAT_OPEN);
    expect(asked()).toBe('Þriðja');
    press('rétt', 'næsta', 'rétt', 'niðurstöður');
    pastGuard();
    // One was missed; its other step was right already and is not counted again.
    expect(text('[data-result-repeated]')).toContain('1 af 1 rétt');
    expect(text('[data-result-missed]')).toBeNull();
  });

  it('is not offered where the section cannot ask one by itself', () => {
    render(<Hluti repeats={false} />);
    playMixed();
    expect(listed()).toHaveLength(2);
    expect(screen.queryByRole('button', { name: REPEAT_OPEN })).toBeNull();
  });

  it('is left behind by a new run of everything', () => {
    render(<Hluti />);
    playMixed();
    press('Æfa aftur');
    expect(asked()).toBe('Fyrsta');
    press('rétt', 'næsta');
    expect(asked()).toBe('Önnur');
  });
});
