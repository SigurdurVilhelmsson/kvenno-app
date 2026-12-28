// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { begin, problem3, result, scientific, write } from './play';

/**
 * A level is recorded as its result screen opens, and the best run is kept
 * (`docs/game-ux-standard.md`).
 *
 * The history this replaces: part 3 once recorded itself and switched to the
 * menu in one step, so its summary showed for no frames at all; then it
 * recorded only from a `Ljúka stigi` on the summary (mobile-pass decision
 * 42 (c)), and part 2 only at six of ten or better. The result screen has two
 * buttons now, `Til baka í valmynd` and `Æfa aftur`, and neither records
 * anything: the screen opening does.
 *
 * This drives the real App, because the first defect was in how the two fit
 * together, with a clock the test moves by hand so the double-tap guards can
 * be checked.
 */

const PROGRESS_KEY = 'molhugtakidProgress';

let now = 0;
/** Half a second on, past every double-tap guard. */
const later = () => (now += 500);

beforeEach(() => {
  localStorage.clear();
  now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const saved = () => JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}');
const press = (name: string | RegExp) => {
  later();
  fireEvent.click(screen.getByRole('button', { name }));
};

/** A number no problem in this game comes to. */
const WRONG = '0,000001';

/** Plays part 3 from the menu to its result, answering `right` of the eight right. */
function playLevel3(right: number) {
  press(/3\. Dæmi í þremur skrefum/);
  for (let question = 0; question < 8; question++) {
    write(question < right ? scientific(problem3().answer) : WRONG);
    press('Athuga');
    press(question < 7 ? 'Næsta' : 'Sjá niðurstöður');
  }
}

describe('Part 3 is recorded as its result opens', () => {
  it('shows the result after the last question and has recorded it, even at 0 of 8', () => {
    render(<App />);
    playLevel3(0);
    expect(result()).toBe('0 af 8 rétt');
    expect(saved()).toMatchObject({ level3Completed: true, level3Correct: 0, level3Total: 8 });
  });

  it('returns to the menu, where the card shows the count', () => {
    render(<App />);
    playLevel3(3);
    press('Til baka í valmynd');
    expect(screen.getByRole('button', { name: /3\. Dæmi í þremur skrefum/ }).textContent).toContain(
      '✓ 3 af 8 rétt'
    );
  });

  it('drops a press on the result’s buttons within 400 ms of its opening', () => {
    render(<App />);
    playLevel3(0);
    // The second tap of a double tap on `Sjá niðurstöður` lands here.
    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(result()).toBe('0 af 8 rétt');
    fireEvent.click(screen.getByRole('button', { name: 'Æfa aftur' }));
    expect(result()).toBe('0 af 8 rétt');
    press('Til baka í valmynd');
    expect(result()).toBeNull();
    expect(screen.getByRole('button', { name: /3\. Dæmi í þremur skrefum/ })).toBeTruthy();
  });

  it('keeps the best run when a later one is worse', () => {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ level3Completed: true, level3Correct: 6, level3Total: 8 })
    );
    render(<App />);
    playLevel3(2);
    expect(result()).toBe('2 af 8 rétt');
    expect(saved()).toMatchObject({ level3Completed: true, level3Correct: 6, level3Total: 8 });
  });

  it('takes a better run in place of a worse one, and a count where there was none', () => {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ level3Completed: true, level3Correct: 2, level3Total: 8 })
    );
    const first = render(<App />);
    playLevel3(5);
    expect(saved()).toMatchObject({ level3Correct: 5, level3Total: 8 });
    first.unmount();

    // Finished before counts were kept: done, with no count.
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ level3Completed: true }));
    render(<App />);
    playLevel3(1);
    expect(saved()).toMatchObject({ level3Completed: true, level3Correct: 1, level3Total: 8 });
  });

  it('records nothing for a level left by "Til baka" before its end', () => {
    render(<App />);
    press(/3\. Dæmi í þremur skrefum/);
    write(WRONG);
    press('Athuga');
    press('Næsta');
    press(/Til baka$/);
    expect(screen.getByRole('button', { name: /3\. Dæmi í þremur skrefum/ })).toBeTruthy();
    expect(saved().level3Completed).toBeFalsy();
  });
});

describe('Part 2 is recorded at any count', () => {
  it('records 0 of 10, which the six-of-ten gate used to leave unrecorded', () => {
    render(<App />);
    press(/2\. Í mól og til baka/);
    // First time in: the teaching page comes before the ten.
    later();
    begin();
    for (let question = 0; question < 10; question++) {
      write(WRONG);
      press('Athuga');
      press(question < 9 ? 'Næsta' : 'Sjá niðurstöður');
    }
    expect(result()).toBe('0 af 10 rétt');
    expect(saved()).toMatchObject({ level2Completed: true, level2Correct: 0, level2Total: 10 });
    press('Til baka í valmynd');
    expect(screen.getByRole('button', { name: /2\. Í mól og til baka/ }).textContent).toMatch(
      /(?<!✓ )0 af 10 rétt/
    );
  });
});
