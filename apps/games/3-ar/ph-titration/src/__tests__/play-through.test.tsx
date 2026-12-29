// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { LEVEL1_CHALLENGES } from '../data/level1-challenges';
import { LEVEL2_PUZZLES } from '../data/level2-puzzles';
import {
  WRONG,
  answer,
  answer1,
  answer3,
  chooseIndicator,
  concentrationFrom,
  indicatorName,
  onward,
  openHints,
  openLevel1,
  openLevel2,
  openLevel3,
  playPuzzle,
  position,
  pour,
  press,
  reading,
  recordEndpoint,
  settle,
  stubBrowser,
  titrate,
  titrationOf,
  type3,
  verdict,
  walkLevel3,
  wrongIndicator,
} from './play';

/**
 * Plays every question of every level through the real components and checks
 * what a student reads on each screen:
 *
 * - **No decimal point**, in the text or in an accessible name. Until
 *   2026-09-23 the game printed `0.100 M`, `+0.05 mL`, `Rétt svar: 0.13`, the
 *   pKa table and every burette and flask readout with a full stop.
 * - **The bar never counts past the total.** The old counter counted questions
 *   *finished* plus one, so the last click showed `7 / 6` (and `9 / 8` on
 *   Level 3) while the level faded out. The shared bar's `n/total` is held to
 *   the same.
 */

beforeAll(stubBrowser);

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function expectNoDecimalPoint(where: string) {
  expect(document.body.textContent, `${where}: text`).not.toMatch(/\d\.\d/);
  for (const el of document.querySelectorAll('[aria-label]')) {
    expect(el.getAttribute('aria-label'), `${where}: aria-label`).not.toMatch(/\d\.\d/);
  }
}

function expectPositionWithin(total: number, where: string) {
  const [shown, of] = position().split('/').map(Number);
  expect(of, `${where}: "${position()}"`).toBe(total);
  expect(shown, `${where}: "${position()}"`).toBeGreaterThanOrEqual(1);
  expect(shown, `${where}: "${position()}"`).toBeLessThanOrEqual(total);
}

describe('Level 1 played through', () => {
  it('keeps the space around the terms the intro sets in bold', () => {
    render(<Level1 onComplete={() => {}} onBack={() => {}} />);
    // JSX drops a line break beside a tag, so a term once ran into the word after it.
    expect(document.body.textContent).toContain('Hún heitir títrantur. Á meðan');
    expect(document.body.textContent).toContain('títrantsins heitir títrunarferill.');
  });

  it('lets the shuffle letter the options, so no label carries a letter of its own', () => {
    // Challenge 1's labels began "Ferill A:", "Ferill B:", "Ferill C:" — curves
    // never drawn, since the preview shows one. Behind the shuffled a/b/c an
    // option read "b. Ferill A: …", and the right answer was always "A".
    for (const c of LEVEL1_CHALLENGES) {
      for (const o of c.options ?? []) {
        expect(o.labelIs, `challenge ${c.id}`).not.toMatch(/^\S+ [A-Z]:/);
      }
      expect(Object.values(c.hints).join(' '), `challenge ${c.id}`).not.toMatch(/Ferill [A-Z]\b/);
    }
  });

  it('shows no decimal point and never counts past the last question', () => {
    render(<Level1 onComplete={() => {}} onBack={() => {}} />);
    expectNoDecimalPoint('intro');
    // The teaching page is no question, so the bar counts nothing there.
    expect(position()).toBe('');
    press('Byrja');

    const n = LEVEL1_CHALLENGES.length;
    LEVEL1_CHALLENGES.forEach((challenge, i) => {
      openHints();
      expectNoDecimalPoint(`question ${i + 1}`);
      expectPositionWithin(n, `question ${i + 1}`);

      // Wrong twice, so both verdicts and the printed answer are read.
      answer1(challenge, 'twice');
      expectNoDecimalPoint(`question ${i + 1}, answer printed`);
      expect(position()).toBe(`${i + 1}/${n}`);

      onward();
      if (i < n - 1) expectPositionWithin(n, `after question ${i + 1}`);
    });
    expectNoDecimalPoint('result');
    expect(document.body.textContent).toContain(`0 af ${n} rétt`);
  });

  it('shows no decimal point under a right answer either', () => {
    openLevel1();
    for (const challenge of LEVEL1_CHALLENGES) {
      answer1(challenge);
      expect(verdict()).toBe(true);
      expectNoDecimalPoint(`question ${challenge.id}, right`);
      onward();
    }
  });
});

describe('Level 2 played through', () => {
  it('shows no decimal point and never counts past the last puzzle', () => {
    openLevel2();
    const n = LEVEL2_PUZZLES.length;

    LEVEL2_PUZZLES.forEach((puzzle, i) => {
      const where = `puzzle ${i + 1}`;
      const t = titrationOf(puzzle);
      expectNoDecimalPoint(`${where} choosing`);
      expectPositionWithin(n, where);
      press('Vísbending');
      expectNoDecimalPoint(`${where} hint`);
      chooseIndicator(puzzle.acceptableIndicators[0]);
      pour(reading(t.equivalenceVolume));
      settle();
      expectNoDecimalPoint(`${where} titrating`);
      recordEndpoint();
      expectNoDecimalPoint(`${where} calculating`);
      answer(concentrationFrom(t, reading(t.equivalenceVolume)));
      expect(verdict(), where).toBe(true);
      expectNoDecimalPoint(`${where} result`);
      expect(position()).toBe(`${i + 1}/${n}`);

      onward();
      if (i < n - 1) expectPositionWithin(n, `after ${where}`);
    });
    expectNoDecimalPoint('result');
    expect(document.body.textContent).toContain(`${n} af ${n} rétt`);
  });

  it('shows no decimal point in a wrong verdict or under a printed answer', () => {
    openLevel2();
    for (const puzzle of LEVEL2_PUZZLES) {
      const where = `puzzle ${puzzle.id}`;
      // First everything wrong at once: the litvísir, the endpoint and the number.
      chooseIndicator(wrongIndicator(puzzle));
      pour(5);
      recordEndpoint();
      answer('9,99');
      expect(verdict(), where).toBe(false);
      expectNoDecimalPoint(`${where} first verdict`);
      press('Reyna aftur');
      // Then a wrong litvísir on a good titration, so every line of the result is printed.
      chooseIndicator(wrongIndicator(puzzle));
      titrate(puzzle, 3);
      expect(document.body.textContent, where).toContain('Góðir litvísar hér:');
      expect(document.body.textContent, where).toContain(indicatorName(wrongIndicator(puzzle)));
      expectNoDecimalPoint(`${where} answer printed`);
      onward();
    }
  });
});

describe("Level 2 grades the concentration on the student's own endpoint", () => {
  const puzzle = LEVEL2_PUZZLES[0];

  // A student who stops 0,15 mL past equivalence (inside the tolerance) and
  // works the concentration out correctly from that reading is right: the
  // calculation is graded on what they read, not on the hidden answer.
  it('accepts the concentration from an endpoint inside the tolerance', () => {
    openLevel2();
    playPuzzle(puzzle, 0.15);
    expect(verdict()).toBe(true);
  });

  it("rejects the true concentration when the student's endpoint gives another", () => {
    openLevel2();
    const t = titrationOf(puzzle);
    chooseIndicator(puzzle.acceptableIndicators[0]);
    pour(reading(t.equivalenceVolume + 0.15));
    recordEndpoint();
    // 25,15 mL gives 0,1006 M; 0,0980 M is more than 2 % from it.
    answer('0,0980');
    expect(verdict()).toBe(false);
    expect(document.body.textContent).toContain(
      'Styrkurinn kemur ekki heim og saman við endapunktinn'
    );
  });

  it('draws the sample once and does not print its concentration', () => {
    const drawn: number[] = [];
    render(
      <Level2
        onComplete={() => {}}
        onBack={() => {}}
        drawMolarity={(b) => {
          const m = b.analyte.molarity * 1.1;
          drawn.push(m);
          return m;
        }}
      />
    );
    expect(drawn.length).toBe(1);
    expect(document.body.textContent).toContain('styrkur óþekktur');
    expect(document.body.textContent).not.toContain('0,110');
  });
});

describe('Level 3 played through', () => {
  it('shows no decimal point and never counts past the last problem', () => {
    openLevel3();

    // The nine counted problems, and from the result the two Ítarefni ones.
    walkLevel3((challenge, i, list) => {
      const n = list.length;
      const where = `problem ${challenge.id}`;
      press('Vísbending');
      expectNoDecimalPoint(where);
      expectPositionWithin(n, where);

      type3('abc');
      press('Athuga');
      expectNoDecimalPoint(`${where}, entry asked again`);
      type3(WRONG);
      press('Athuga');
      expectNoDecimalPoint(`${where}, first verdict`);
      press('Reyna aftur');
      press('Athuga');
      // The answer is printed, and the worked steps are open under it.
      expect(document.querySelector('details')!.open, where).toBe(true);
      expectNoDecimalPoint(`${where}, answer printed`);
      expect(position()).toBe(`${i + 1}/${n}`);
    });
    expectNoDecimalPoint('result');
  });

  it('shows no decimal point under a right answer either', () => {
    openLevel3();
    walkLevel3((challenge) => {
      answer3(challenge);
      expect(verdict(), `problem ${challenge.id}`).toBe(true);
      document.querySelector('details')!.open = true;
      expectNoDecimalPoint(`problem ${challenge.id}, right`);
    });
  });
});

describe('Level 2 states its tolerance before the student titrates', () => {
  it('shows the endpoint tolerance with the pour controls', () => {
    openLevel2();
    chooseIndicator(LEVEL2_PUZZLES[0].acceptableIndicators[0]);
    expect(document.body.textContent).toContain('Leyfilegt svigrúm: ±0,2 mL');
  });
});
