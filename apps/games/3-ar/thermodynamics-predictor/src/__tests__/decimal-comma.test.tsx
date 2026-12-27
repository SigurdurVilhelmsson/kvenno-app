import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { GIBBS_K_PROBLEMS } from '../data/gibbs-k';
import {
  ALL_PROBLEMS,
  answerRight,
  answerWrong,
  clockPastGuards,
  failTwice,
  next,
  openProblem,
  press,
  stubBrowser,
} from './play';

/**
 * Every number a student reads in this game is written with the Icelandic decimal comma.
 *
 * **Why this exists.** The answer field reads a comma (`parseStudentNumber`), but everything
 * the game printed wrote a full stop: its own placeholder (`t.d. -33.5`), the stored ΔH° and
 * ΔS° (`-1.9 kJ/mol`), the live ΔG° panel, the worked solution, the feedback, `R = 8.314`
 * and `E° = 1.10 V`. Rounding also printed `-0` (`273 K (-0°C)` for freezing water), and the
 * solution printed a negative TΔS bare, as `-283 - -25.9`. And ΔS° = 3,3 J/(mol·K) was
 * converted to `0.003` kJ/(mol·K), a figure short, so the steps did not add up to their own
 * total.
 *
 * A negative number is written with a real minus, `−91,8`, as the sentences around it have
 * (Siggi, 2026-12-25); it used to be the keyboard's hyphen. The field reads both.
 *
 * Every problem is played to its worked solution and the whole screen is read.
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

/** A digit, a full stop, a digit: a number printed with a decimal point. */
const DECIMAL_POINT = /\d\.\d/;
/** `−0` or `−0,0` standing alone: a rounded negative zero. */
const NEGATIVE_ZERO = /(^|[^\d,])[-−]0(,0+)?(?![\d,])/;
/** A hyphen where a negative number's minus belongs. */
const HYPHEN_MINUS = /(^|[\s(=→≈,×/])-\s?\d/;
/** A minus sign straight after a binary minus. */
const DOUBLE_MINUS = /[-−]\s*[-−]/;

function readScreen(container: HTMLElement, where: string) {
  const text = container.textContent ?? '';
  expect(text, `${where}: decimal point in "${text.match(DECIMAL_POINT)?.[0]}"`).not.toMatch(
    DECIMAL_POINT
  );
  expect(text, `${where}: negative zero`).not.toMatch(NEGATIVE_ZERO);
  expect(text, `${where}: a hyphen for a minus`).not.toMatch(HYPHEN_MINUS);
  expect(text, `${where}: double minus`).not.toMatch(DOUBLE_MINUS);
  for (const input of container.querySelectorAll('input[placeholder]')) {
    expect(input.getAttribute('placeholder'), where).not.toMatch(DECIMAL_POINT);
    expect(input.getAttribute('placeholder'), where).not.toMatch(HYPHEN_MINUS);
  }
}

describe('decimal comma on screen', () => {
  // One test a problem: all thirty in one came close to the time limit on the slower test
  // machine.
  const EVERY = ALL_PROBLEMS.map(({ problem }) => [problem.id] as const);

  it('covers all thirty problems', () => {
    expect(ALL_PROBLEMS.length).toBe(30);
  });

  it.each(EVERY)(
    'on problem %i: as asked, after a wrong try, and with the answer and solution out',
    (id) => {
      const { container } = openProblem(id);
      readScreen(container, `id ${id}, question`);
      answerWrong(container);
      readScreen(container, `id ${id}, first verdict`);
      press(container, 'Reyna aftur');
      // The second wrong try brings the answer, the reasoning with its TΔS figure, the two
      // bars and the worked solution.
      answerWrong(container);
      readScreen(container, `id ${id}, solution`);
    }
  );

  it.each(EVERY)('on problem %i in Keppnishamur, with its points', (id) => {
    const { container } = openProblem(id, 'challenge');
    readScreen(container, `id ${id}, Keppnishamur question`);
    answerRight(container);
    readScreen(container, `id ${id}, Keppnishamur verdict`);
  });

  it('prints the stored ΔH° and ΔS° with a comma', () => {
    const { container } = openProblem(15);
    expect(within(container).getByText(/−1,9 kJ\/mól/)).toBeTruthy();
    expect(within(container).getByText(/3,3 J\/\(mól·K\)/)).toBeTruthy();
  });

  it('converts 3,3 J/(mol·K) to 0,0033 kJ/(mol·K), not 0,003', () => {
    const { container } = openProblem(15);
    // In the line above the field, and in the worked solution.
    expect(container.querySelector('[data-thermo-setup]')!.textContent).toBe(
      'ΔG° = (−1,9) − (298)(0,0033)'
    );
    failTwice(container);
    expect(within(container).getByText(/× \(1 kJ \/ 1000 J\) = 0,0033 kJ/)).toBeTruthy();
  });

  it('puts a negative TΔS in brackets', () => {
    // Id 10, CO + ½O₂: TΔS = 298 × (−0,087) = −25,9 at 298 K.
    const { container } = openProblem(10);
    failTwice(container);
    expect(container.textContent).toContain('ΔG° = (−283) − (−25,9)');
  });

  it('prints the crossover for freezing water as 0 °C, not -0 °C', () => {
    const { container } = openProblem(2);
    expect(container.textContent).toContain('273 K (0 °C)');
    expect(container.textContent).not.toMatch(/[-−]0 °C/);
  });

  it('in Kanna', () => {
    const { container } = render(<App />);
    press(container, /ΔG° breytist með hitastigi/);
    for (const T of ['200', '499', '500', '501', '1200']) {
      fireEvent.change(within(container).getByLabelText(/Hitastig:/), { target: { value: T } });
      readScreen(container, `Kanna at ${T} K`);
    }
  });

  it('in ΔG° og K: the teaching page, each problem and its worked solution', () => {
    const { container } = render(<App />);
    press(container, /ΔG° og K/);
    // The slider's end stands beside its other end, so the reader above cannot see its sign.
    expect(within(container).getByText('−60 kJ/mól')).toBeTruthy();
    for (const value of ['-60', '-7', '0', '6', '60']) {
      fireEvent.change(within(container).getByLabelText(/^ΔG° = /), { target: { value } });
      readScreen(container, `ΔG° og K, slider at ${value}`);
    }
    press(container, 'Byrja');
    for (const p of GIBBS_K_PROBLEMS) {
      readScreen(container, `ΔG° og K ${p.id}, question`);
      // Nothing typed is asked for again; then two wrong tries bring the working.
      for (const input of container.querySelectorAll('input')) {
        fireEvent.change(input, { target: { value: '7' } });
      }
      press(container, 'Athuga');
      readScreen(container, `ΔG° og K ${p.id}, first verdict`);
      press(container, 'Reyna aftur');
      press(container, 'Athuga');
      readScreen(container, `ΔG° og K ${p.id}, solution`);
      next(container);
    }
  });

  it('on the menu', () => {
    const { container } = render(<App />);
    readScreen(container, 'menu');
  });
});

describe('decimal comma in the source', () => {
  const SRC = join(__dirname, '..');
  const files = [
    'App.tsx',
    ...readdirSync(join(SRC, 'components'))
      .filter((name) => name.endsWith('.tsx'))
      .map((name) => `components/${name}`),
  ];

  it('reads every screen', () => {
    expect(files).toEqual(
      expect.arrayContaining([
        'components/GameScreen.tsx',
        'components/GibbsKScreen.tsx',
        'components/KonnunScreen.tsx',
        'components/MenuScreen.tsx',
        'components/ProblemParts.tsx',
      ])
    );
  });

  it('nothing formats a number with toFixed', () => {
    // `toFixed` writes a full stop; `formatDecimal` and `formatRounded` are the route.
    for (const file of files) {
      readFileSync(join(SRC, file), 'utf8')
        .split('\n')
        .forEach((line, i) => {
          expect(line, `${file}:${i + 1}`).not.toContain('.toFixed(');
        });
    }
  });

  it('the stored ΔH° and ΔS° are not interpolated raw', () => {
    // `{problem.deltaH}` renders −1,9 as `-1.9`. A prop (`deltaS={…}`) is not text.
    for (const file of files) {
      readFileSync(join(SRC, file), 'utf8')
        .split('\n')
        .forEach((line, i) => {
          expect(line, `${file}:${i + 1}`).not.toMatch(/(?<!=)\{(problem|p)\.delta[HSG]\}/);
        });
    }
  });
});
