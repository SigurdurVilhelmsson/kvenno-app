// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { formatDecimal } from '@shared/utils';

import { HINT, Level1 } from '../components/Level1';
import { CONVERSION_METHOD, Level2, answerLabel as answerLabel2 } from '../components/Level2';
import { Level3, MULTI_STEP_METHOD, answerLabel as answerLabel3 } from '../components/Level3';
import { MOLAR_MASS_METHOD } from '../utils/slips';
import {
  FAR_OFF,
  TITLES,
  button,
  check,
  compound1,
  field,
  next,
  problem3,
  problems2,
  question2,
  result,
  retry,
  scientific,
  seedRandom,
  setup,
  startLevel1,
  verdictText,
  write,
  written,
} from './play';

setup();

/**
 * Second tries in all three levels (`docs/game-ux-standard.md`): a wrong first
 * answer gets a reason and `Reyna aftur` beside `Næsta`, a right second answer
 * counts, a second wrong one prints the answer. The worked solution states the
 * answer, so it waits until the answer is out.
 */

describe('1. Mólmassi', () => {
  function start() {
    const onComplete = vi.fn();
    render(<Level1 title={TITLES[1]} onBack={vi.fn()} onComplete={onComplete} />);
    startLevel1();
    return onComplete;
  }

  /** Answers the compound on screen right and moves on. */
  function right() {
    write(written(compound1().molarMass));
    check();
    next();
  }

  it('a wrong first answer gets the reason, not the molar mass, and both buttons', () => {
    start();
    const compound = compound1();
    write(FAR_OFF);
    check();
    expect(verdictText()).toContain('Rangt');
    expect(verdictText()).toContain(MOLAR_MASS_METHOD);
    expect(verdictText()).not.toContain(formatDecimal(compound.molarMass, 3));
    expect(verdictText()).not.toContain('Útreikningur');
    expect(button('Reyna aftur')).not.toBeNull();
    expect(button('Næsta')).not.toBeNull();
    // The answer stays in the field, closed, while the verdict stands.
    expect(field().value).toBe(FAR_OFF);
    expect(field().readOnly).toBe(true);
  });

  it('a right second answer counts, and comes with the worked sum', () => {
    const onComplete = start();
    const compound = compound1();
    write(FAR_OFF);
    check();
    retry();
    // The answer to change is still there.
    expect(field().value).toBe(FAR_OFF);
    expect(field().readOnly).toBe(false);
    write(written(compound.molarMass));
    check();
    expect(verdictText()).toContain('Rétt!');
    expect(verdictText()).toContain(
      `Mólmassi ${compound.nameGenitive} er ${formatDecimal(compound.molarMass, 3)} g/mól.`
    );
    expect(verdictText()).toContain('Útreikningur');
    expect(button('Reyna aftur')).toBeNull();
    next();
    for (let i = 1; i < 10; i++) right();
    expect(result()).toBe('10 af 10 rétt');
    expect(onComplete).toHaveBeenCalledWith(10, 10);
  });

  it('a second wrong answer prints the molar mass and the sum, and is not counted', () => {
    const onComplete = start();
    const compound = compound1();
    write(FAR_OFF);
    check();
    retry();
    write('4000');
    check();
    expect(verdictText()).toContain('Rangt');
    expect(verdictText()).toContain(
      `Mólmassi ${compound.nameGenitive} er ${formatDecimal(compound.molarMass, 3)} g/mól.`
    );
    expect(verdictText()).toContain('Útreikningur');
    expect(button('Reyna aftur')).toBeNull();
    next();
    for (let i = 1; i < 10; i++) right();
    expect(result()).toBe('9 af 10 rétt');
    expect(onComplete).toHaveBeenCalledWith(9, 10);
  });

  it('keeps an opened hint through the verdict, and the table beside it', () => {
    start();
    fireEvent.click(screen.getByRole('button', { name: 'Vísbending' }));
    expect(screen.getByRole('note').textContent).toBe(HINT);
    expect(button('Vísbending')).toBeNull();
    write(FAR_OFF);
    check();
    expect(screen.getByRole('note').textContent).toBe(HINT);
    expect(button('Lotukerfið')).not.toBeNull();
    // A new compound starts without it.
    next();
    expect(screen.queryByRole('note')).toBeNull();
    expect(button('Vísbending')).not.toBeNull();
  });

  it('starts a new run of ten from the result', () => {
    start();
    for (let i = 0; i < 10; i++) right();
    expect(result()).toBe('10 af 10 rétt');
    fireEvent.click(screen.getByRole('button', { name: 'Æfa aftur' }));
    expect(result()).toBeNull();
    expect(field().value).toBe('');
    expect(screen.getByLabelText('1 af 10')).toBeTruthy();
  });
});

describe('2. Í mól og til baka', () => {
  let reset: () => void;
  beforeEach(() => {
    reset = seedRandom();
  });
  afterEach(() => vi.restoreAllMocks());

  function start() {
    const problems = problems2(reset);
    const onComplete = vi.fn();
    render(<Level2 title={TITLES[2]} onBack={vi.fn()} onComplete={onComplete} initialProgress />);
    expect(question2()).toBe(problems[0].questionText);
    return { problems, onComplete };
  }

  it('a wrong first answer is told the slip it makes, with no answer and no worked line', () => {
    const { problems } = start();
    const first = problems[0];
    expect(first.type).toBe('mass_to_moles');
    // Multiplied by the molar mass where it should have divided.
    const slip = first.correctAnswer * first.compound.molarMass ** 2;
    write(written(slip));
    check();
    expect(verdictText()).toContain('Rangt');
    expect(verdictText()).toContain('Þú virðist hafa margfaldað með mólmassanum.');
    expect(verdictText()).not.toContain(answerLabel2(first));
    expect(verdictText()).not.toContain('Útreikningur');
    expect(button('Reyna aftur')).not.toBeNull();
    expect(button('Næsta')).not.toBeNull();
  });

  it('a wrong answer no slip explains is told the method', () => {
    const { problems } = start();
    write(written(problems[0].correctAnswer * 1.7));
    check();
    expect(verdictText()).toContain(CONVERSION_METHOD);
  });

  it('a right second answer counts; a second wrong one prints the answer and the worked line', () => {
    const { problems, onComplete } = start();
    // First problem: wrong, then right.
    write(written(problems[0].correctAnswer * 1.7));
    check();
    retry();
    write(scientific(problems[0].correctAnswer));
    check();
    expect(verdictText()).toContain('Rétt!');
    expect(verdictText()).toContain(`Svarið er ${answerLabel2(problems[0])}.`);
    expect(verdictText()).toContain('Útreikningur');
    next();
    // Second problem: wrong twice.
    write(scientific(problems[1].correctAnswer * 1.7));
    check();
    retry();
    write(scientific(problems[1].correctAnswer * 3));
    check();
    expect(verdictText()).toContain(`Rétt svar er ${answerLabel2(problems[1])}.`);
    expect(verdictText()).toContain('Útreikningur');
    expect(button('Reyna aftur')).toBeNull();
    next();
    for (const problem of problems.slice(2)) {
      write(scientific(problem.correctAnswer));
      check();
      next();
    }
    expect(result()).toBe('9 af 10 rétt');
    expect(onComplete).toHaveBeenCalledWith(9, 10);
  });
});

describe('3. Dæmi í þremur skrefum', () => {
  function start() {
    const onComplete = vi.fn();
    render(<Level3 title={TITLES[3]} onBack={vi.fn()} onComplete={onComplete} />);
    return onComplete;
  }

  it('a wrong first answer gets a reason, not the answer or the worked steps', () => {
    start();
    const problem = problem3();
    write(scientific(problem.answer * 1.7));
    check();
    expect(verdictText()).toContain('Rangt');
    expect(verdictText()).toContain(MULTI_STEP_METHOD);
    expect(verdictText()).not.toContain(answerLabel3(problem));
    expect(verdictText()).not.toContain('Útreikningur');
    expect(button('Reyna aftur')).not.toBeNull();
    expect(button('Næsta')).not.toBeNull();
  });

  it('a right second answer counts; a second wrong one prints the answer and the steps', () => {
    const onComplete = start();
    const first = problem3();
    write(scientific(first.answer * 1.7));
    check();
    retry();
    write(scientific(first.answer));
    check();
    expect(verdictText()).toContain('Rétt!');
    expect(verdictText()).toContain(`Svarið er ${answerLabel3(first)}.`);
    expect(verdictText()).toContain('Útreikningur');
    next();
    const second = problem3();
    write(scientific(second.answer * 1.7));
    check();
    retry();
    write(scientific(second.answer * 3));
    check();
    expect(verdictText()).toContain(`Rétt svar er ${answerLabel3(second)}.`);
    expect(verdictText()).toContain('Útreikningur');
    expect(button('Reyna aftur')).toBeNull();
    next();
    for (let i = 2; i < 8; i++) {
      write(scientific(problem3().answer));
      check();
      next();
    }
    expect(result()).toBe('7 af 8 rétt');
    expect(onComplete).toHaveBeenCalledWith(7, 8);
  });
});
