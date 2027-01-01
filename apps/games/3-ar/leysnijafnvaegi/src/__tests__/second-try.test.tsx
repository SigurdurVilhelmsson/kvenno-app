import { cleanup, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AefaScreen } from '../components/AefaScreen';
import { BeitaScreen } from '../components/BeitaScreen';
import { FRACTIONAL_PROBLEMS, MIXING_PROBLEMS } from '../data/problems';
import { saltBy } from '../data/salts';
import { formatScientific } from '../engine/ksp';
import { clockPastNextGuard } from './next-guard-clock';
import {
  AEFA_RUN,
  answer,
  answerBeita,
  asEntry,
  BEITA_RUN,
  BEITA_TAUGHT,
  check,
  has,
  next,
  pick,
  playBeitaTaught,
  press,
  rank,
  reachBeita,
  resultCount,
  verdict,
  verdictGroup,
} from './play';

/**
 * The shared practice loop in parts 2 and 3 (`docs/game-ux-standard.md`): a
 * first wrong verdict says what is wrong and never gives the answer, `Reyna
 * aftur` keeps what was entered, a right second try counts, a second wrong try
 * prints the answer, and an item with two possible answers has one try.
 */

clockPastNextGuard();

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  localStorage.clear();
});

/** The answer as the game prints it, and its digits alone. */
function printed(value: number) {
  return [formatScientific(value, 3), formatScientific(value, 2), asEntry(value).mantissa];
}

describe('Part 2: a first wrong verdict does not give the answer', () => {
  // The wrong numbers a student lands on: each of the two roots, a power of
  // ten off, and digits that are simply wrong.
  const WRONG: [string, (p: (typeof AEFA_RUN)[number]) => number][] = [
    ['the square root', (p) => Math.sqrt(saltBy(p.formula).ksp)],
    ['the cube root', (p) => Math.cbrt(saltBy(p.formula).ksp)],
    ['a power of ten off', (p) => p.answer * 10],
    ['other digits', (p) => p.answer * 1.3],
  ];

  for (const [name, wrong] of WRONG) {
    it(`on any problem, entering ${name}`, () => {
      const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
      AEFA_RUN.forEach((p, i) => {
        const value = wrong(p);
        // Where the wrong number happens to be the answer (√Ksp on a 1:1 salt), enter another.
        const isAnswer = Math.abs(value - p.answer) / p.answer <= 0.02;
        answer(container, isAnswer ? p.answer * 3 : value);
        const group = verdictGroup(container)!;
        expect(verdict(container), p.id).toMatch(/Rangt/);
        expect(group.textContent, p.id).not.toMatch(/Rétt svar/);
        // A right-digits verdict is given to a student who typed the digits; it prints none.
        for (const text of printed(p.answer)) expect(group.textContent, p.id).not.toContain(text);
        expect(has(container, 'Reyna aftur'), p.id).toBe(true);
        if (i + 1 < AEFA_RUN.length) next(container);
      });
    });
  }

  it('the note on why the square root fails waits for the answer', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    const index = AEFA_RUN.findIndex((p) => {
      const salt = saltBy(p.formula);
      return p.direction === 'kspToS' && salt.x * salt.y > 1;
    });
    for (let i = 0; i < index; i++) {
      answer(container, AEFA_RUN[i].answer);
      next(container);
    }
    const p = AEFA_RUN[index];
    answer(container, p.answer * 1.3);
    expect(container.textContent).not.toMatch(/Kvaðratrótin á ekki við hér/);
    press(container, 'Reyna aftur');
    answer(container, p.answer);
    expect(container.textContent).toMatch(/Kvaðratrótin á ekki við hér/);
  });
});

describe('Part 2: the second try', () => {
  it('keeps what was typed, and a right second try counts', () => {
    const onComplete = vi.fn();
    const { container } = render(<AefaScreen onComplete={onComplete} onBack={() => {}} />);
    AEFA_RUN.forEach((p, i) => {
      if (i === 0) {
        answer(container, p.answer * 10);
        press(container, 'Reyna aftur');
        // The verdict is gone and the fields are open, with the entry in them.
        expect(verdict(container)).toBeNull();
        const digits = within(container).getByLabelText('Tala') as HTMLInputElement;
        expect(digits.disabled).toBe(false);
        expect(digits.value).toBe(asEntry(p.answer * 10).mantissa);
      }
      answer(container, p.answer);
      expect(verdict(container), p.id).toMatch(/Rétt!/);
      next(container);
    });
    expect(resultCount(container)).toBe(`${AEFA_RUN.length} af ${AEFA_RUN.length} rétt`);
    // Recorded as the result opens, with no button to finish.
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(AEFA_RUN.length, AEFA_RUN.length);
  });

  it('a second wrong try prints the answer, and the problem is not counted', () => {
    const onComplete = vi.fn();
    const { container } = render(<AefaScreen onComplete={onComplete} onBack={() => {}} />);
    AEFA_RUN.forEach((p, i) => {
      if (i === 0) {
        answer(container, p.answer * 1.3);
        press(container, 'Reyna aftur');
        answer(container, p.answer * 1.4);
        const unit = p.direction === 'kspToS' ? ' M' : '';
        expect(verdict(container)).toContain(`Rétt svar: ${formatScientific(p.answer)}${unit}.`);
        expect(has(container, 'Reyna aftur')).toBe(false);
      } else {
        answer(container, p.answer);
      }
      next(container);
    });
    expect(resultCount(container)).toBe(`${AEFA_RUN.length - 1} af ${AEFA_RUN.length} rétt`);
    expect(onComplete).toHaveBeenCalledWith(AEFA_RUN.length - 1, AEFA_RUN.length);
  });

  it('Æfa aftur starts a new round from the first problem', () => {
    const { container } = render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    AEFA_RUN.forEach((p) => {
      answer(container, p.answer * 1.3);
      next(container);
    });
    expect(resultCount(container)).toBe(`0 af ${AEFA_RUN.length} rétt`);
    press(container, 'Æfa aftur');
    expect(within(container).getByLabelText(`1 af ${AEFA_RUN.length}`)).toBeTruthy();
    expect((within(container).getByLabelText('Tala') as HTMLInputElement).value).toBe('');
  });
});

describe('Part 3: an item with two possible answers has one try', () => {
  it('yes or no: each answer is centred on its own label, not through the option', () => {
    // The shared option sets its own text to the left, and in the stylesheet that rule comes
    // after the centring one, so a centring class on the option itself does nothing. A browser
    // check (the desktop comparison of PR 260) found the words at the left edge that way.
    const { container } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    const radios = within(container).getAllByRole('radio');
    expect(radios).toHaveLength(2);
    for (const one of radios) {
      expect(one.className).not.toMatch(/\btext-center\b/);
      expect(one.querySelector('.text-center')?.textContent).toBe(one.textContent);
    }
  });

  it('yes or no: the answer and the working come with the verdict', () => {
    const { container } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    MIXING_PROBLEMS.forEach((p, i) => {
      // The dilution is the student's to do: nothing of it shows before the check.
      expect(container.textContent, p.id).not.toMatch(/Útreikningur/);
      pick(container, !p.precipitates);
      expect(container.textContent, p.id).not.toMatch(/Útreikningur/);
      check(container);
      expect(verdict(container), p.id).toMatch(/Rangt/);
      expect(verdict(container), p.id).toContain(
        `Rétt svar: ${p.precipitates ? 'Já, Q > Ksp' : 'Nei, Q < Ksp'}.`
      );
      expect(verdictGroup(container)!.textContent, p.id).toMatch(/Útreikningur/);
      expect(has(container, 'Reyna aftur'), p.id).toBe(false);
      if (i + 1 < MIXING_PROBLEMS.length) next(container);
    });
  });

  it('an order of two salts: the same', () => {
    const index = BEITA_RUN.findIndex(
      (item) => item.kind === 'fractional' && item.problem.candidates.length === 2
    );
    expect(index).toBeGreaterThanOrEqual(0);
    const { container } = render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    reachBeita(container, index);
    answerBeita(container, index, false);
    const problem = BEITA_RUN[index].problem as (typeof FRACTIONAL_PROBLEMS)[number];
    expect(verdict(container)).toContain(
      `Rétt svar: ${problem.order.map((o) => o.formula).join(', ')}.`
    );
    expect(has(container, 'Reyna aftur')).toBe(false);
  });

  it('a wrong one-try item is not counted', () => {
    const onComplete = vi.fn();
    const { container } = render(<BeitaScreen onComplete={onComplete} onBack={() => {}} />);
    playBeitaTaught(container, (i) => i !== 0);
    const n = BEITA_TAUGHT.length;
    expect(resultCount(container)).toBe(`${n - 1} af ${n} rétt`);
    expect(onComplete).toHaveBeenCalledWith(n - 1, n);
  });
});

describe('Part 3: an order of three salts has a second try', () => {
  const index = BEITA_RUN.findIndex(
    (item) => item.kind === 'fractional' && item.problem.candidates.length === 3
  );
  const problem = BEITA_RUN[index].problem as (typeof FRACTIONAL_PROBLEMS)[number];
  const order = problem.order.map((o) => o.formula);

  function open() {
    const onComplete = vi.fn();
    const { container } = render(<BeitaScreen onComplete={onComplete} onBack={() => {}} />);
    reachBeita(container, index);
    return { container, onComplete };
  }

  it('is the last Ítarefni item, so they end with it', () => {
    expect(index).toBe(BEITA_RUN.length - 1);
  });

  it('the first wrong verdict says how to work it out, and gives no order', () => {
    const { container } = open();
    rank(container, [...order].reverse());
    check(container);
    const group = verdictGroup(container)!;
    expect(verdict(container)).toMatch(/Rangt/);
    expect(group.textContent).toMatch(/minnstan styrk fellur út fyrst/);
    expect(group.textContent).not.toMatch(/Rétt svar|Rétt röð/);
    // Neither the order nor the numbers it rests on.
    expect(group.textContent).not.toContain(order.join(', '));
    for (const o of problem.order) {
      expect(group.textContent).not.toContain(formatScientific(o.threshold));
    }
    expect(has(container, 'Reyna aftur')).toBe(true);
  });

  it('Reyna aftur keeps the order tapped, and a right second try counts', () => {
    const { container, onComplete } = open();
    const wrong = [...order].reverse();
    rank(container, wrong);
    check(container);
    press(container, 'Reyna aftur');
    const group = within(container).getByRole('group', { name: 'Röðin sem efnin falla út í' });
    const tapped = within(group)
      .getAllByRole('button', { pressed: true })
      .map((b) => b.textContent);
    expect(tapped.sort()).toEqual(wrong.map((f, i) => `${i + 1}.${f}`).sort());
    rank(container, order);
    check(container);
    expect(verdict(container)).toMatch(/Rétt!/);
    next(container);
    // Back on the result of the counted items, which the orders are no part of.
    const n = BEITA_TAUGHT.length;
    expect(resultCount(container)).toBe(`${n} af ${n} rétt`);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(n, n);
  });

  it('a second wrong try prints the order with what each salt needs', () => {
    const { container } = open();
    rank(container, [...order].reverse());
    check(container);
    press(container, 'Reyna aftur');
    rank(container, [order[1], order[0], order[2]]);
    check(container);
    expect(verdict(container)).toContain(`Rétt svar: ${order.join(', ')}.`);
    const group = verdictGroup(container)!;
    for (const o of problem.order) {
      expect(group.textContent).toContain(formatScientific(o.threshold));
    }
    expect(has(container, 'Reyna aftur')).toBe(false);
  });
});
