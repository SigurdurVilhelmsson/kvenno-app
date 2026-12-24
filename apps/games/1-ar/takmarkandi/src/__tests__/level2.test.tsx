// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Level2, NOT_A_COUNT } from '../components/Level2';
import {
  LARGER_QUOTIENT,
  NOT_MULTIPLIED,
  PRODUCTS_METHOD,
  RAW_COUNT,
  TIMES_METHOD,
} from '../utils/slips';
import {
  FAR_OFF,
  TITLES,
  button,
  check,
  count2,
  enter,
  entryAlert,
  field,
  hasRunningScore,
  next,
  position,
  press,
  result,
  retry,
  setup,
  verdict,
  verdictText,
  write,
} from './play';

setup();

/**
 * Stig 2 on the practice loop of `docs/game-ux-standard.md`: eight typed
 * counts, by turns how often the reaction runs and how much product forms.
 *
 * A wrong first answer gets a reason and `Reyna aftur` beside `Næsta`, a right
 * second answer counts, a second wrong one prints the answer. The worked sum
 * states the answer, so it waits until the answer is out.
 */

function start(onComplete = vi.fn()) {
  render(<Level2 title={TITLES[2]} onComplete={onComplete} onBack={vi.fn()} />);
  return onComplete;
}

/** Answers the question on screen right and moves on. */
function right() {
  write(String(count2().answer));
  check();
  next();
}

/** Answers it wrong twice and moves on. */
function wrongTwice() {
  write(FAR_OFF);
  check();
  retry();
  check();
  next();
}

describe('a question', () => {
  it('opens on the questions, with the section named in its bar', () => {
    const { container } = render(
      <Level2 title={TITLES[2]} onComplete={vi.fn()} onBack={vi.fn()} />
    );
    expect(container.querySelector('h1')?.textContent).toBe(TITLES[2]);
    expect(position()).toBe('1/8');
    expect(count2().type).toBe('times');
  });

  it('asks by turns how often the reaction runs and how much product forms', () => {
    start();
    const types: string[] = [];
    for (let q = 0; q < 8; q++) {
      types.push(count2().type);
      right();
    }
    expect(types).toEqual([
      'times',
      'products',
      'times',
      'products',
      'times',
      'products',
      'times',
      'products',
    ]);
  });

  it('is not checked before there is an answer', () => {
    start();
    expect(button('Athuga')).toHaveProperty('disabled', true);
    enter();
    expect(verdict()).toBeNull();
    write('  ');
    expect(button('Athuga')).toHaveProperty('disabled', true);
  });

  it('checks on Enter, the Go key of a phone keyboard', () => {
    start();
    expect(field().getAttribute('enterkeyhint')).toBe('done');
    write(String(count2().answer));
    enter();
    expect(verdictText()).toContain('Rétt!');
  });

  it('a right answer comes with the worked sum', () => {
    start();
    const count = count2();
    write(String(count.answer));
    check();
    expect(verdictText()).toContain('Rétt!');
    expect(verdictText()).toContain('Útreikningur:');
    expect(verdictText()).toContain(`Hvörfin gerast: ${count.times} sinnum`);
    expect(button('Reyna aftur')).toBeNull();
  });
});

describe('a wrong first answer', () => {
  it('gets the method, not the answer, and both buttons', () => {
    start();
    const count = count2();
    write(FAR_OFF);
    check();
    expect(verdictText()).toContain('Rangt');
    expect(verdictText()).toContain(TIMES_METHOD);
    expect(verdictText()).not.toContain('Rétt svar');
    expect(verdictText()).not.toContain('Útreikningur');
    expect(verdictText()).not.toMatch(new RegExp(`\\b${count.answer}\\b`));
    expect(button('Reyna aftur')).not.toBeNull();
    expect(button('Næsta')).not.toBeNull();
    // The answer stays in the field, closed, while the verdict stands.
    expect(field().value).toBe(FAR_OFF);
    expect(field().readOnly).toBe(true);
  });

  // One mistake a question, since a question has two tries: by turns the
  // higher quotient and a count left undivided, and the factor left out.
  // Each run is a test of its own, so that none plays ninety-six questions:
  // as one test this took half the time a test is given on a slow runner.
  const RUNS = Array.from({ length: 12 }, (_, run) => run);
  const seen = new Set<string>();

  it.each(RUNS)('is told the mistake its number makes (run %i)', (run) => {
    start();
    for (let q = 0; q < 8; q++) {
      const count = count2();
      const mistakes: [number, string][] = [];
      if (count.type === 'times') {
        const higher = Math.max(...count.quotients);
        if (higher !== count.answer) mistakes.push([higher, LARGER_QUOTIENT]);
        const undivided = count.reactants.find(
          (r) => r.coeff !== 1 && r.count !== count.answer && r.count !== higher
        );
        if (undivided) mistakes.push([undivided.count, RAW_COUNT]);
      } else if (count.productCoeff !== 1) {
        mistakes.push([count.times, NOT_MULTIPLIED]);
      }
      const [number, reason] =
        mistakes.length > 0
          ? mistakes[(run + q) % mistakes.length]
          : [Number(FAR_OFF), count.type === 'times' ? TIMES_METHOD : PRODUCTS_METHOD];
      write(String(number));
      check();
      expect(verdictText(), `${count.asked}: ${number}`).toContain(reason);
      expect(verdictText()).not.toContain('Rétt svar');
      seen.add(reason);
      retry();
      write(String(count.answer));
      check();
      next();
    }
  });

  it('has met every kind of mistake in those runs', () => {
    // Reads what the runs above met, so it says nothing when run alone.
    for (const reason of [LARGER_QUOTIENT, RAW_COUNT, NOT_MULTIPLIED]) {
      expect(seen, `never reached: ${reason}`).toContain(reason);
    }
  });

  it('a right second answer counts', () => {
    const onComplete = start();
    for (let q = 0; q < 8; q++) {
      const count = count2();
      write(FAR_OFF);
      check();
      retry();
      // The answer to change is still there, and open again.
      expect(field().value).toBe(FAR_OFF);
      expect(field().readOnly).toBe(false);
      write(String(count.answer));
      check();
      expect(verdictText()).toContain('Rétt!');
      expect(verdictText()).toContain('Útreikningur:');
      next();
    }
    expect(result()).toBe('8 af 8 rétt');
    expect(onComplete).toHaveBeenCalledWith(8, 8);
  });

  it('a second wrong answer prints the answer and the worked sum, and is not counted', () => {
    const onComplete = start();
    const count = count2();
    write(FAR_OFF);
    check();
    retry();
    write('9998');
    check();
    expect(verdictText()).toContain('Rangt');
    expect(verdictText()).toContain(`Rétt svar: ${count.answer}.`);
    expect(verdictText()).toContain('Útreikningur:');
    expect(button('Reyna aftur')).toBeNull();
    next();
    for (let q = 1; q < 8; q++) right();
    expect(result()).toBe('7 af 8 rétt');
    expect(onComplete).toHaveBeenCalledWith(7, 8);
  });

  it('Enter straight after Reyna aftur does not spend the second try', () => {
    // The clock is moved by hand here, so the Enter can come within the 400 ms.
    let now = performance.now() + 1000;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
    const later = () => {
      now += 1000;
    };
    start();
    write(FAR_OFF);
    check();
    later();
    retry();
    enter();
    expect(verdict(), 'the same answer was checked again').toBeNull();
    later();
    enter();
    expect(verdictText()).toContain('Rétt svar');
    clock.mockRestore();
  });
});

describe('an entry that is no count', () => {
  it.each(['0', '-3', '2.5'])('"%s" is asked for again and is not a try', (entry) => {
    start();
    const count = count2();
    write(entry);
    check();
    expect(entryAlert()).toBe(NOT_A_COUNT);
    expect(verdict()).toBeNull();
    expect(field().getAttribute('aria-invalid')).toBe('true');
    // Typing clears the line; both tries are still there.
    write(FAR_OFF);
    expect(entryAlert()).toBeNull();
    check();
    expect(button('Reyna aftur')).not.toBeNull();
    retry();
    write(String(count.answer));
    check();
    expect(verdictText()).toContain('Rétt!');
  });
});

describe('a run', () => {
  it('shows where the run is, and no score', () => {
    start();
    expect(hasRunningScore()).toBe(false);
    right();
    expect(position()).toBe('2/8');
    write(FAR_OFF);
    check();
    expect(hasRunningScore()).toBe(false);
  });

  it('ends on "N af 8 rétt" and reports the count as the result opens', () => {
    const onComplete = start();
    for (let q = 0; q < 8; q++) {
      expect(onComplete).not.toHaveBeenCalled();
      if (q < 2) wrongTwice();
      else right();
    }
    expect(result()).toBe('6 af 8 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(6, 8);
  });

  it('draws a new set on Æfa aftur', () => {
    start();
    const play = () => {
      const asked: string[] = [];
      for (let q = 0; q < 8; q++) {
        asked.push(count2().asked);
        right();
      }
      return asked;
    };
    const first = play();
    press('Æfa aftur');
    expect(position()).toBe('1/8');
    expect(field().value).toBe('');
    const second = play();
    expect(second, 'the replay posed the questions whose solutions were just shown').not.toEqual(
      first
    );
  });
});
