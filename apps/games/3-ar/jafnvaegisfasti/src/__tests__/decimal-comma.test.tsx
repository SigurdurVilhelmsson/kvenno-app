import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { AefaScreen } from '../components/AefaScreen';
import { BeitaScreen } from '../components/BeitaScreen';
import { KannaScreen } from '../components/KannaScreen';
import { SkiljaScreen } from '../components/SkiljaScreen';
import { BEITA_PROBLEMS, KP_PROBLEMS } from '../data/problems';
import { clockPastNextGuard } from './next-guard-clock';
import {
  checkExtent,
  checkRule,
  checkWay,
  onward,
  openAefa,
  OTHER_MIXTURES,
  playAefaRight,
  playKannaToMixtures,
  press,
  RULE_YES,
  typeScientific,
  wayOf,
} from './play';

/**
 * Every number a student reads in this game is written with the decimal comma.
 *
 * **Why this exists.** The gas constant was the one number on screen with a
 * full stop: the Kc→Kp prompt interpolated the literal `{0.0821}` and part 1's
 * Kp step interpolated `{R_GAS}`, so both printed `R = 0.0821` two lines from
 * `273,15`, in the one task where a student copies R into a calculation.
 * `formatDecimal` from `@shared/utils` is the route.
 *
 * The render checks walk every screen and step a student reaches without
 * answering; the source check refuses the two shapes that print a full stop.
 */

// "Næsta" ignores a press within 400 ms of appearing; these tests press at once.
clockPastNextGuard();

afterEach(cleanup);

/** A digit, a full stop, a digit: a number written the English way. */
const FULL_STOP_DECIMAL = /\d\.\d/;

function expectCommaOnly(where: string) {
  const text = document.body.textContent ?? '';
  const hit = text.match(new RegExp(`.{0,30}${FULL_STOP_DECIMAL.source}.{0,30}`));
  expect(hit?.[0], `${where} prints a decimal with a full stop`).toBeUndefined();
}

describe('the decimal comma on screen', () => {
  it('part 1 writes R with a comma, and so does every other step', () => {
    render(<SkiljaScreen onComplete={() => {}} onBack={() => {}} />);
    for (let step = 0; step < 6; step += 1) {
      expectCommaOnly(`part 1 step ${step + 1}`);
      if (step === 2) {
        expect(document.body.textContent).toContain('R er 0,0821');
        expect(document.body.textContent).toContain('Δn = 3 − 5 = −2');
      }
      fireEvent.click(screen.getByText(step === 5 ? 'Byrja' : 'Áfram'));
    }
  });

  it('the Kc→Kp prompt writes R with a comma', () => {
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByText('Kc yfir í Kp'));
    expect(document.body.textContent).toContain('R = 0,0821');
    expectCommaOnly('part 2, Kc yfir í Kp');
  });

  it('writes a negative Δn with a real minus in every worked Kc→Kp item', () => {
    openAefa('Kc yfir í Kp');
    for (const problem of KP_PROBLEMS) {
      typeScientific(problem.kp);
      press('Athuga');
      const { deltaN } = problem;
      const shown = deltaN < 0 ? `−${-deltaN}` : String(deltaN);
      expect(document.body.textContent, problem.id).toMatch(
        new RegExp(`Δn = \\d − \\d = ${shown}(?!\\d)`)
      );
      onward();
    }
  });

  it('the other part 2 tasks, Kanna and part 3 print no full-stop decimal', () => {
    render(<AefaScreen onComplete={() => {}} onBack={() => {}} />);
    for (const tab of ['Skrifa stæðuna', 'Spá fyrir um stefnu', 'Tengd jafnvægi']) {
      fireEvent.click(screen.getByText(tab));
      expectCommaOnly(`part 2, ${tab}`);
    }
    cleanup();

    render(<KannaScreen onComplete={() => {}} onBack={() => {}} />);
    playKannaToMixtures(() => expectCommaOnly('Kanna, before the mixtures'));
    for (const preset of OTHER_MIXTURES) {
      fireEvent.click(screen.getByText(preset));
      expectCommaOnly(`Kanna, ${preset}`);
    }
    cleanup();

    // Every part 3 problem, at every step, with the verdicts and the worked lines.
    render(<BeitaScreen onComplete={() => {}} onBack={() => {}} />);
    for (const problem of BEITA_PROBLEMS) {
      expectCommaOnly(`part 3 ${problem.id}, direction step`);
      checkWay(wayOf(problem));
      expectCommaOnly(`part 3 ${problem.id}, extent step`);
      checkExtent(problem);
      expectCommaOnly(`part 3 ${problem.id}, with x`);
      if (screen.queryByRole('radio', { name: RULE_YES })) {
        checkRule(problem);
        expectCommaOnly(`part 3 ${problem.id}, the rule's verdict`);
      }
      onward();
    }
    expect(document.body.textContent).toContain(
      `${BEITA_PROBLEMS.length} af ${BEITA_PROBLEMS.length} rétt`
    );
  });

  it('part 2 prints no full-stop decimal in any verdict or worked line', () => {
    openAefa();
    playAefaRight();
    expectCommaOnly('part 2, the result');
  });
});

describe('the decimal comma in source', () => {
  const dir = join(__dirname, '..', 'components');
  const files = readdirSync(dir).filter((f) => f.endsWith('.tsx'));

  it('finds the components to check', () => {
    expect(files.length).toBeGreaterThanOrEqual(5);
  });

  it('interpolates no decimal literal and no bare gas constant into JSX', () => {
    for (const file of files) {
      readFileSync(join(dir, file), 'utf8')
        .split('\n')
        .forEach((line, i) => {
          expect(line, `${file}:${i + 1} interpolates a decimal literal`).not.toMatch(
            /\{\s*\d+\.\d+\s*\}/
          );
          expect(line, `${file}:${i + 1} interpolates R_GAS raw`).not.toMatch(/\{\s*R_GAS\s*\}/);
        });
    }
  });
});
