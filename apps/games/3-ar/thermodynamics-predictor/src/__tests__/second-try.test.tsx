import { cleanup, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PROBLEMS } from '../data';
import { formatRounded } from '../utils/format';
import { METHOD_TEXT, SIGN_RULE, SLIP_TEXT, slipValues, sumSlip } from '../utils/slips';
import { calculateDeltaG } from '../utils/thermo-calculations';
import {
  ALL_PROBLEMS,
  answer,
  answerRight,
  answerWrong,
  askedAt,
  check,
  clockPastGuards,
  entryAlert,
  field,
  has,
  isRight,
  next,
  openProblem,
  panel,
  pick,
  position,
  press,
  radio,
  reason,
  resultCount,
  rightAnswer,
  stubBrowser,
  type,
  wrongVerdict,
} from './play';

/**
 * The two tries of a level's problem (`docs/game-ux-standard.md`).
 *
 * A wrong first try is told which of the two answers is off and what went wrong, never the
 * answer, and offers `Reyna aftur` on the same problem at the same temperature, with what was
 * right kept. A right second try counts. A second wrong try prints the answer. An entry that
 * is not a number is asked for again and uses no try.
 */

clockPastGuards();

beforeEach(() => {
  localStorage.clear();
  stubBrowser();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const TOTAL = PROBLEMS.beginner.length;
const comma = (x: number) => String(x).replace('.', ',');
/** What the panel says under `Rangt`. */
const said = reason;

/** Play the rest of the level right, to its result. */
function finish(container: HTMLElement) {
  next(container);
  while (resultCount(container) === null) {
    answerRight(container);
    next(container);
  }
  return resultCount(container);
}

// Id 3, 2H₂O₂ → 2H₂O + O₂: ΔG° = −196,1 − 298 × 0,126 = −233,6 kJ/mól at its 298 K, and
// spontaneous at every temperature. −233,5 is within what the grader takes.
const H2O2 = 3;

describe('a first wrong try', () => {
  it('offers Reyna aftur beside Næsta, and no answer', () => {
    const { container } = openProblem(H2O2);
    answerWrong(container);
    expect(isRight(container)).toBe(false);
    expect(has(container, 'Reyna aftur')).toBe(true);
    expect(has(container, 'Næsta')).toBe(true);
    expect(has(container, 'Athuga')).toBe(false);
    expect(panel(container)).not.toContain('Rétt svar');
    expect(panel(container)).not.toContain('233,6');
  });

  it('with the ΔG° right, gives the rule for reading its sign', () => {
    const { container } = openProblem(H2O2);
    answer(container, '-233,5', 'non-spontaneous');
    expect(said(container)).toBe(`ΔG° er rétt en sjálfgengið ekki. ${SIGN_RULE}`);
  });

  it('with a ΔG° that is no known mistake, gives the method', () => {
    const { container } = openProblem(H2O2);
    answer(container, '12345', 'spontaneous');
    expect(said(container)).toBe(`Sjálfgengið er rétt en ΔG° ekki. ${METHOD_TEXT}`);
  });

  it('names each known mistake by the number it makes', () => {
    // Id 11, Haber at 500 K: not spontaneous, ΔG° = 7,7 kJ/mól.
    const values = slipValues(-91.8, -199, 500);
    for (const slip of ['joule', 'celsius', 'plus', 'formerki'] as const) {
      const { container } = openProblem(11);
      answer(container, comma(values[slip]), 'non-spontaneous');
      expect(said(container), slip).toBe(`Sjálfgengið er rétt en ΔG° ekki. ${SLIP_TEXT[slip]}`);
      cleanup();
    }
  });

  // One test a problem: all thirty in one ran past the time limit on the slower test machine.
  it.each(ALL_PROBLEMS.map(({ problem }) => [problem.id, problem] as const))(
    'on problem %i does not say the answer, whatever the mistake',
    (_id, problem) => {
      const answerG = calculateDeltaG(problem.deltaH, problem.deltaS, problem.defaultTemp);
      const values = slipValues(problem.deltaH, problem.deltaS, problem.defaultTemp);
      const wrong = [99999, ...Object.values(values)].filter(
        (v) =>
          sumSlip(v, problem.deltaH, problem.deltaS, problem.defaultTemp) !== null || v === 99999
      );
      for (const value of wrong) {
        const { container } = openProblem(problem.id);
        answer(container, comma(Number(value.toFixed(3))), wrongVerdict(container));
        const where = `id ${problem.id}, typed ${value}`;
        expect(isRight(container), where).toBe(false);
        const text = said(container);
        expect(text, where).toMatch(/^Hvorki ΔG° né sjálfgengið er rétt\. /);
        expect(text, where).not.toContain('Rétt svar');
        // No number but the two every sum here uses.
        expect(text.replace(/1000|273/g, ''), where).not.toMatch(/\d/);
        expect(text, where).not.toContain(formatRounded(answerG, 1));
        cleanup();
      }
    }
  );

  it('covers all thirty problems', () => {
    expect(ALL_PROBLEMS.length).toBe(30);
  });
});

describe('The three verdicts', () => {
  it('are centred each on its own label, not through the option', () => {
    // The shared option sets its own text to the left, and in the stylesheet that rule comes
    // after the centring one, so a centring class on the option itself does nothing. A browser
    // check (the desktop comparison of PR 260) found the words at the left edge that way.
    const { container } = openProblem(H2O2);
    const radios = within(container).getAllByRole('radio');
    expect(radios).toHaveLength(3);
    for (const one of radios) {
      expect(one.className).not.toMatch(/\btext-center\b/);
      expect(one.querySelector('.text-center')?.textContent).toBe(one.textContent);
    }
  });
});

describe('Reyna aftur', () => {
  it('keeps a right ΔG° locked and asks for the verdict again', () => {
    const { container } = openProblem(H2O2);
    answer(container, '-233,5', 'non-spontaneous');
    press(container, 'Reyna aftur');
    expect(panel(container)).toBeNull();
    expect(field(container).disabled).toBe(true);
    expect(field(container).value).toBe('-233,5');
    // The wrong choice is cleared, to be made again.
    for (const one of within(container).getAllByRole('radio')) {
      expect(one.getAttribute('aria-checked')).toBe('false');
      expect((one as HTMLButtonElement).disabled).toBe(false);
    }
    expect(
      (within(container).getByRole('button', { name: 'Athuga' }) as HTMLButtonElement).disabled
    ).toBe(true);
  });

  it('keeps a right verdict locked and what was typed, to be corrected', () => {
    const { container } = openProblem(H2O2);
    answer(container, '12345', 'spontaneous');
    press(container, 'Reyna aftur');
    expect(field(container).disabled).toBe(false);
    expect(field(container).value).toBe('12345');
    expect(radio(container, 'spontaneous').getAttribute('aria-checked')).toBe('true');
    for (const one of within(container).getAllByRole('radio')) {
      expect((one as HTMLButtonElement).disabled).toBe(true);
    }
  });

  it('with both wrong, opens both again', () => {
    const { container } = openProblem(H2O2);
    answer(container, '12345', 'equilibrium');
    press(container, 'Reyna aftur');
    expect(field(container).disabled).toBe(false);
    expect(field(container).value).toBe('12345');
    expect(radio(container, 'equilibrium').getAttribute('aria-checked')).toBe('false');
    expect(radio(container, 'spontaneous').disabled).toBe(false);
  });

  it('is on the same problem at the same temperature', () => {
    const { container } = openProblem(H2O2);
    const before = { asked: askedAt(container), place: position(container) };
    answerWrong(container);
    press(container, 'Reyna aftur');
    expect(askedAt(container)).toBe(before.asked);
    expect(position(container)).toBe(before.place);
    expect(
      within(container).getByRole('heading', { level: 2, name: /vetnisperoxíð/i })
    ).toBeTruthy();
  });
});

describe('the second try', () => {
  it('right, it counts', () => {
    const { container } = openProblem(H2O2);
    answer(container, '12345', 'equilibrium');
    press(container, 'Reyna aftur');
    answer(container, '-233,5', 'spontaneous');
    expect(isRight(container)).toBe(true);
    expect(finish(container)).toBe(`${TOTAL} af ${TOTAL} rétt`);
  });

  it('right in the part that was wrong, it counts', () => {
    const { container } = openProblem(H2O2);
    answer(container, '-233,5', 'equilibrium');
    press(container, 'Reyna aftur');
    pick(container, 'spontaneous');
    check(container);
    expect(isRight(container)).toBe(true);
    expect(finish(container)).toBe(`${TOTAL} af ${TOTAL} rétt`);
  });

  it('wrong, it prints the answer with the reason, and does not count', () => {
    const { container } = openProblem(H2O2);
    answer(container, '12345', 'equilibrium');
    press(container, 'Reyna aftur');
    answer(container, '54321', 'non-spontaneous');
    expect(isRight(container)).toBe(false);
    expect(said(container)).toMatch(
      /^Hvorki ΔG° né sjálfgengið er rétt\. Rétt svar: ΔG° = −233,6 kJ\/mól, sjálfgengt\. ΔH° er neikvætt/
    );
    expect(has(container, 'Reyna aftur')).toBe(false);
    expect(within(container).getByText(/^📝 Útreikningur við \d+ K$/)).toBeTruthy();
    expect(finish(container)).toBe(`${TOTAL - 1} af ${TOTAL} rétt`);
  });

  it('not taken, the problem does not count', () => {
    const { container } = openProblem(H2O2);
    answerWrong(container);
    expect(finish(container)).toBe(`${TOTAL - 1} af ${TOTAL} rétt`);
  });
});

describe('an entry that is not a number', () => {
  it('is asked for again and uses no try', () => {
    const { container } = openProblem(H2O2);
    type(container, 'mínus tvö hundruð');
    pick(container, 'spontaneous');
    check(container);
    expect(entryAlert(container)).toBe('Skrifaðu ΔG° sem tölu í kJ/mól, t.d. 5,5 eða −5,5.');
    expect(panel(container)).toBeNull();
    expect(has(container, 'Athuga')).toBe(true);
    expect(field(container).disabled).toBe(false);

    // Both tries are still there, and the message goes with a real one.
    type(container, '12345');
    check(container);
    expect(entryAlert(container)).toBe('');
    expect(has(container, 'Reyna aftur')).toBe(true);
    press(container, 'Reyna aftur');
    const right = rightAnswer(container);
    answer(container, right.value, right.verdict);
    expect(isRight(container)).toBe(true);
    expect(finish(container)).toBe(`${TOTAL} af ${TOTAL} rétt`);
  });
});
