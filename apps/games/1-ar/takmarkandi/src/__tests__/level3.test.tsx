// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Level3, NOT_POSITIVE, UNREADABLE_ANSWER } from '../components/Level3';
import { EXAMPLE, YIELD_PROBLEMS } from '../data/yieldProblems';
import {
  PERCENT_AS_FRACTION,
  PERCENT_INVERTED,
  PERCENT_METHOD,
  THEORETICAL_METHOD,
  theoreticalSlips,
} from '../utils/slips';
import {
  FAR_OFF_MASS,
  TITLES,
  begin,
  button,
  check,
  comma,
  enter,
  entryAlert,
  excessOf,
  field,
  hasRunningScore,
  next,
  options,
  pick,
  playProblem3,
  position,
  press,
  printedYield,
  problem3,
  question3,
  result,
  retry,
  setup,
  verdict,
  verdictText,
  write,
} from './play';

setup();

/**
 * Part 3 on the practice loop of `docs/game-ux-standard.md`: five problems of
 * three steps each, one run of fifteen, `N af 15 rétt`, after one page on the
 * three words it asks with.
 *
 * **The molar masses are the route to the answer here**, so a test reads them
 * off the screen: a level that asks for grams of product while hiding the
 * molar mass of that product is answerable only by someone who has memorised
 * a periodic table. And each step works from the one before, so what a step
 * found stays on the card for the next, right or wrong.
 */

const PROBLEMS = YIELD_PROBLEMS.length;
const STEPS = PROBLEMS * 3;

function start(onComplete = vi.fn()) {
  render(<Level3 title={TITLES[3]} onComplete={onComplete} onBack={vi.fn()} />);
  begin();
  return onComplete;
}

/** Which parts of the calculation are worked on screen. */
const workedParts = () =>
  [...document.querySelectorAll('[data-yield-part]')].map((e) => e.getAttribute('data-yield-part'));

/** Past the first step of the problem on screen, answered right. */
function toTheoretical() {
  pick(problem3().result.limitingFormula);
  check();
  next();
}

/** Past the first two steps, answered right. */
function toPercent() {
  toTheoretical();
  write(comma(problem3().result.theoreticalGrams));
  check();
  next();
}

describe('what is on the card', () => {
  it('names the section, the problem and the step', () => {
    const { container } = render(
      <Level3 title={TITLES[3]} onComplete={vi.fn()} onBack={vi.fn()} />
    );
    begin();
    expect(container.querySelector('h1')?.textContent).toBe(TITLES[3]);
    expect(position()).toBe(`1/${STEPS}`);
    expect(container.textContent).toContain(`Dæmi 1 af ${PROBLEMS} · Skref 1 af 3`);
    toTheoretical();
    expect(position()).toBe(`2/${STEPS}`);
    expect(container.textContent).toContain(`Dæmi 1 af ${PROBLEMS} · Skref 2 af 3`);
  });

  it('prints a molar mass for every formula the student has to weigh', () => {
    start();
    const problem = problem3();
    const table = screen.getByText('Mólmassar').parentElement!.textContent ?? '';
    for (const formula of [
      problem.reaction.reactant1.formula,
      problem.reaction.reactant2.formula,
      problem.productFormula,
    ]) {
      expect(table, `${formula} has no molar mass on screen`).toContain(formula);
    }
    expect(table).toMatch(/g\/mól/);
  });

  it('keeps what a step found for the next step, which works from it', () => {
    const { container } = render(
      <Level3 title={TITLES[3]} onComplete={vi.fn()} onBack={vi.fn()} />
    );
    begin();
    const problem = problem3();
    const { result: r } = problem;
    // Nothing of the answer before the first step is answered.
    expect(container.textContent).not.toContain('Takmarkandi hvarfefni:');
    // Wrong on the first step, and left at that: the next step still names it.
    pick(excessOf(problem));
    check();
    next();
    expect(container.textContent).toContain(`Takmarkandi hvarfefni: ${r.limitingFormula}`);
    expect(container.textContent).not.toContain('Fræðilegar heimtur:');
    expect(question3()).toBe(
      `Hve mikið af ${problem.productFormula} getur mest myndast (fræðilegar heimtur)?`
    );
    // Wrong on the second, left after one try: the third still has the mass.
    write(FAR_OFF_MASS);
    check();
    next();
    expect(container.textContent).toContain(
      `Fræðilegar heimtur: ${printedYield(problem)} af ${problem.productFormula}`
    );
    expect(container.textContent).toContain(
      `Raunheimtur: ${comma(r.actualGrams)} g af ${problem.productFormula}`
    );
    expect(question3()).toBe('Hve mörg prósent fengust af fræðilegu heimtunum (prósentuheimtur)?');
  });
});

describe('the limiting reactant', () => {
  it('is not checked before a reactant is picked', () => {
    start();
    expect(button('Athuga')).toHaveProperty('disabled', true);
    expect(verdict()).toBeNull();
    fireEvent.click(options()[0]);
    expect(verdict()).toBeNull();
    expect(button('Athuga')).toHaveProperty('disabled', false);
  });

  it('a right pick is confirmed', () => {
    start();
    const { result: r } = problem3();
    pick(r.limitingFormula);
    check();
    expect(verdictText()).toContain('Rétt!');
    expect(verdictText()).toContain(`${r.limitingFormula} klárast fyrst.`);
  });

  it('a wrong pick gets the answer and the reason at once, and no second try', () => {
    start();
    const problem = problem3();
    pick(excessOf(problem));
    check();
    expect(verdictText()).toContain('Rangt');
    expect(verdictText()).toContain(`Rétt svar: ${problem.result.limitingFormula}.`);
    expect(verdictText()).toContain('Algeng villa');
    expect(button('Reyna aftur')).toBeNull();
    expect(button('Næsta')).not.toBeNull();
  });

  it('answers a wrong pick according to which reactant was picked', () => {
    // Decision 56 (a): a student who picked the lighter mass is told that a
    // lighter reactant can be in excess, one who picked the reactant with
    // fewer moles to divide by the coefficient.
    start();
    const seen = new Set<string>();
    for (let p = 0; p < PROBLEMS; p++) {
      const problem = problem3();
      const { reaction, result: r, gramsR1, gramsR2 } = problem;
      const wrongIsFirst = r.limitingFormula !== reaction.reactant1.formula;
      const [wrongGrams, rightGrams] = wrongIsFirst ? [gramsR1, gramsR2] : [gramsR2, gramsR1];
      const [wrongMoles, rightMoles] = wrongIsFirst
        ? [r.molesR1, r.molesR2]
        : [r.molesR2, r.molesR1];
      const expected =
        wrongGrams < rightGrams
          ? /minna er af í grömmum/
          : wrongMoles < rightMoles
            ? /Mólfjöldinn einn og sér/
            : /Hvarfefnið sem meira er af í grömmum klárast ekki alltaf fyrst/;
      seen.add(String(expected));
      pick(excessOf(problem));
      check();
      expect(verdictText()).toMatch(expected);
      next();
      for (let step = 0; step < 2; step++) {
        write(FAR_OFF_MASS);
        check();
        next();
      }
    }
    // The lighter pick is the one the grams guess makes; it must be answered.
    expect(seen).toContain(String(/minna er af í grömmum/));
  });
});

describe('the theoretical yield', () => {
  it('is not checked before there is an answer', () => {
    start();
    toTheoretical();
    expect(button('Athuga')).toHaveProperty('disabled', true);
    write('   ');
    expect(button('Athuga')).toHaveProperty('disabled', true);
    enter();
    expect(verdict()).toBeNull();
  });

  it('takes the Icelandic decimal comma, and Enter', () => {
    start();
    toTheoretical();
    const withComma = comma(problem3().result.theoreticalGrams);
    write(withComma);
    // A numeric-typed field eats the comma before any code runs.
    expect(field().value).toBe(withComma);
    expect(field().getAttribute('inputmode')).toBe('decimal');
    expect(field().getAttribute('enterkeyhint')).toBe('done');
    enter();
    expect(verdictText()).toContain('Rétt!');
    expect(button('Reyna aftur')).toBeNull();
  });

  it('a wrong first answer gets the method, not the mass, and both buttons', () => {
    start();
    toTheoretical();
    const { result: r } = problem3();
    write(FAR_OFF_MASS);
    check();
    expect(verdictText()).toContain('Rangt');
    expect(verdictText()).toContain(THEORETICAL_METHOD);
    expect(verdictText()).not.toContain('Rétt svar');
    expect(verdictText()).not.toContain(comma(r.theoreticalGrams));
    expect(button('Reyna aftur')).not.toBeNull();
    expect(button('Næsta')).not.toBeNull();
    expect(field().value).toBe(FAR_OFF_MASS);
    expect(field().readOnly).toBe(true);
  });

  it('is told the mistake its mass makes, in every problem', () => {
    start();
    const seen = new Set<string>();
    for (let p = 0; p < PROBLEMS; p++) {
      toTheoretical();
      const problem = problem3();
      const slips = theoreticalSlips(problem);
      expect(slips.length, `${problem.id} has no known mistake`).toBeGreaterThan(0);
      const slip = slips[p % slips.length];
      write(comma(slip.value));
      check();
      expect(verdictText(), `${problem.id}: ${slip.value}`).toContain(slip.text);
      expect(verdictText()).not.toContain('Rétt svar');
      seen.add(slip.text);
      next();
      write(FAR_OFF_MASS);
      check();
      next();
    }
    expect(seen.size, 'the same mistake was the only one tried').toBeGreaterThan(1);
  });

  it('a right second answer counts; a second wrong one prints the mass', () => {
    const onComplete = start();
    // Problem 1: wrong, then right.
    toTheoretical();
    const first = problem3();
    write(FAR_OFF_MASS);
    check();
    retry();
    expect(field().value).toBe(FAR_OFF_MASS);
    expect(field().readOnly).toBe(false);
    write(comma(first.result.theoreticalGrams));
    check();
    expect(verdictText()).toContain('Rétt!');
    next();
    write(comma(first.result.percent, 1));
    check();
    next();
    // Problem 2: wrong twice.
    toTheoretical();
    const second = problem3();
    write(FAR_OFF_MASS);
    check();
    retry();
    write('0,002');
    check();
    expect(verdictText()).toContain(`Rétt svar: ${printedYield(second)}.`);
    expect(button('Reyna aftur')).toBeNull();
    next();
    write(comma(second.result.percent, 1));
    check();
    next();
    for (let p = 2; p < PROBLEMS; p++) playProblem3([true, true, true]);
    expect(result()).toBe(`${STEPS - 1} af ${STEPS} rétt`);
    expect(onComplete).toHaveBeenCalledWith(STEPS - 1, STEPS);
  });

  it.each([
    ['abc', UNREADABLE_ANSWER],
    ['0', NOT_POSITIVE],
    ['-4,5', NOT_POSITIVE],
  ])('"%s" is asked for again and is not a try', (entry, line) => {
    start();
    toTheoretical();
    const { result: r } = problem3();
    write(entry);
    check();
    expect(entryAlert()).toBe(line);
    expect(verdict()).toBeNull();
    write(FAR_OFF_MASS);
    expect(entryAlert()).toBeNull();
    check();
    // Both tries are still there.
    retry();
    write(comma(r.theoreticalGrams));
    check();
    expect(verdictText()).toContain('Rétt!');
  });

  it('Enter straight after Reyna aftur does not spend the second try', () => {
    // The clock is moved by hand here, so the Enter can come within the 400 ms.
    let now = performance.now() + 1000;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
    const later = () => {
      now += 1000;
    };
    start();
    pick(problem3().result.limitingFormula);
    later();
    check();
    later();
    next();
    later();
    write(FAR_OFF_MASS);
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

describe('the percent yield', () => {
  it('is told when the ratio is turned over, or left as a fraction', () => {
    start();
    toPercent();
    let { result: r } = problem3();
    write(comma((r.theoreticalGrams / r.actualGrams) * 100, 1));
    check();
    expect(verdictText()).toContain(PERCENT_INVERTED);
    expect(verdictText()).not.toContain('Rétt svar');
    next();
    toPercent();
    ({ result: r } = problem3());
    write(comma(r.percent / 100, 3));
    check();
    expect(verdictText()).toContain(PERCENT_AS_FRACTION);
    next();
    toPercent();
    write('3');
    check();
    expect(verdictText()).toContain(PERCENT_METHOD);
  });

  it('shows the whole calculation only once the last answer is out', () => {
    start();
    toPercent();
    const problem = problem3();
    expect(workedParts()).toEqual([]);
    write('3');
    check();
    // A first wrong try: the reason, and nothing that states the answer.
    expect(workedParts()).toEqual([]);
    expect(document.body.textContent).not.toContain(problem.context);
    retry();
    write(comma(problem.result.percent, 1));
    check();
    expect(verdictText()).toContain('Rétt!');
    expect(workedParts()).toEqual(['limiting', 'theoretical', 'percent']);
    expect(document.body.textContent).toContain(problem.context);
  });

  it('shows it after a second wrong answer too, with the answer', () => {
    start();
    toPercent();
    const { result: r } = problem3();
    write('3');
    check();
    retry();
    write('4');
    check();
    expect(verdictText()).toContain(`Rétt svar: ${comma(r.percent, 1)} %.`);
    expect(workedParts()).toHaveLength(3);
  });
});

describe('the working of a step', () => {
  it('comes with the step it explains, right or wrong, and only once its answer is out', () => {
    start();
    const problem = problem3();
    expect(workedParts()).toEqual([]);
    pick(excessOf(problem));
    check();
    expect(workedParts()).toEqual(['limiting']);
    expect(document.body.textContent).toContain(
      `Lægri talan er hjá ${problem.result.limitingFormula}, svo það klárast fyrst.`
    );
    next();
    expect(workedParts()).toEqual([]);
    write(FAR_OFF_MASS);
    check();
    expect(workedParts(), 'the working stood under a first wrong try').toEqual([]);
    retry();
    write(comma(problem.result.theoreticalGrams));
    check();
    expect(workedParts()).toEqual(['theoretical']);
  });
});

describe('the page before the problems', () => {
  it('says what the three words mean and works one example, which is no problem here', () => {
    const { container } = render(
      <Level3 title={TITLES[3]} onComplete={vi.fn()} onBack={vi.fn()} />
    );
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Heimtur í grömmum');
    for (const word of ['Fræðilegar heimtur:', 'Raunheimtur:', 'Prósentuheimtur:']) {
      expect(container.textContent).toContain(word);
    }
    expect(workedParts()).toEqual(['limiting', 'theoretical', 'percent']);
    expect(container.textContent).toContain(EXAMPLE.reaction.equation);
    expect(YIELD_PROBLEMS.map((p) => p.reaction.equation)).not.toContain(EXAMPLE.reaction.equation);
    expect(position()).toBeNull();
    begin();
    expect(position()).toBe(`1/${STEPS}`);
  });
});

describe('a run', () => {
  it('can be played to the end with right answers, with no score on the way', () => {
    const onComplete = start();
    const seen = new Set<string>();
    for (let p = 0; p < PROBLEMS; p++) {
      seen.add(problem3().id);
      expect(hasRunningScore()).toBe(false);
      expect(onComplete).not.toHaveBeenCalled();
      playProblem3([true, true, true]);
    }
    // Every shipped problem, once.
    expect(seen.size).toBe(PROBLEMS);
    expect(result()).toBe(`${STEPS} af ${STEPS} rétt`);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(STEPS, STEPS);
  });

  it('counts steps: one wrong step in each problem is ten of fifteen', () => {
    const onComplete = start();
    for (let p = 0; p < PROBLEMS; p++) playProblem3([false, true, true]);
    expect(result()).toBe(`${PROBLEMS * 2} af ${STEPS} rétt`);
    expect(onComplete).toHaveBeenCalledWith(PROBLEMS * 2, STEPS);
  });

  it('is recorded at nothing right, too', () => {
    const onComplete = start();
    for (let p = 0; p < PROBLEMS; p++) playProblem3([false, false, false]);
    expect(result()).toBe(`0 af ${STEPS} rétt`);
    expect(onComplete).toHaveBeenCalledWith(0, STEPS);
  });

  it('starts over on Æfa aftur, at the first step with nothing carried over', () => {
    start();
    for (let p = 0; p < PROBLEMS; p++) playProblem3([true, true, true]);
    press('Æfa aftur');
    expect(result()).toBeNull();
    expect(position()).toBe(`1/${STEPS}`);
    expect(options()).toHaveLength(2);
    expect(verdict()).toBeNull();
    expect(button('Athuga')).toHaveProperty('disabled', true);
  });
});
