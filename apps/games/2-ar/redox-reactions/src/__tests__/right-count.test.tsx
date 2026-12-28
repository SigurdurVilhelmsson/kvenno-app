// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from '../App';
import { METHOD_HINTS, problems as balancing, STEPS } from '../data/half-reactions';
import { KER_ITEMS } from '../data/kerspenna';
import { problems as numbers } from '../data/oxidation-numbers';
import { HINT_GAVE_ANSWER } from '../utils/answers';
import { stepAnswer } from '../utils/step-answer';
import { clockPastNextGuard } from './next-guard-clock';
import {
  LEVEL2_TOTAL,
  LEVEL3_TOTAL,
  hintButton,
  openEveryHint,
  openHint,
  playKerspenna,
  playLevel1,
  playLevel2,
  playLevel3,
  type Pick,
  type Playthrough,
} from './playthrough';

/**
 * No running score inside a level, and `N af M rétt` at its end (mobile-pass decision 1 (b),
 * ruled platform-wide). Each level showed `Stig: N` beside its counter; part 1 paid 10, 5 or 2
 * for a right answer by the try it came on, part 2 paid 10 a question and part 3 15, 10, 10 and
 * 20 for its four steps; the menu and the closing screen showed points and a `Heildarstig`.
 *
 * The counting rule: a right answer counts and a wrong one does not, and opening a hint never
 * changes that (decision 2 (b)), with one exception: a right answer given while a hint that
 * states it is open is a revealed answer, said so and not counted (REVIEW-QUEUE C3). Since
 * 2026-12-22 a wrong first try gets a second one and a right second try counts
 * (docs/game-ux-standard.md); `second-try.test.tsx` holds that. The picks here do not use it.
 *
 * Each section is played through the real buttons (`playthrough.tsx`).
 */

clockPastNextGuard();
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  localStorage.clear();
});

/** A running score: `Stig: 30`, `30 stig`. Not the level's name, `1. Oxunartölur`. */
const RUNNING_SCORE = [/\bStig:\s*\d/, /\d+\s*stig\b/];

const everyScreen = (run: Playthrough) => [...run.prompts, ...run.verdicts.flat(), run.result];

/** Wrong on every third item (0, 3, 6, …), right on the rest. */
const mixed = (i: number): Pick => (i % 3 === 0 ? 'wrong' : 'correct');
const rightOf = (n: number) =>
  Array.from({ length: n }, (_, i) => i).filter((i) => mixed(i) === 'correct').length;

describe('each section reports its right answers and shows no score on the way', () => {
  const sections = [
    ['1. Oxunartölur', () => playLevel1(mixed), numbers.length],
    ['2. Greina redox-hvörf', () => playLevel2(mixed), LEVEL2_TOTAL],
    ['3. Stilla redox-jöfnur', () => playLevel3(mixed), LEVEL3_TOTAL],
    ['Kerspenna', () => playKerspenna(mixed), KER_ITEMS.length],
  ] as const;
  for (const [name, play, total] of sections) {
    it(name, () => {
      const run = play();
      expect(run).toMatchObject({ correct: rightOf(total), total, reports: 1 });
      // The section ends on its own result screen, with the count it reported.
      expect(run.result).toContain(`${rightOf(total)} af ${total} rétt`);
      for (const text of everyScreen(run)) {
        for (const pattern of RUNNING_SCORE) expect(text).not.toMatch(pattern);
      }
    });
  }
});

describe('a hint', () => {
  // REVIEW-QUEUE C3, extended 2026-11-15: three of part 1's hints end by naming the answer, and
  // a right answer given with one of them open is a revealed answer. The other hints change
  // nothing.
  it('part 1: costs nothing, unless it states the answer', () => {
    const stated = numbers.filter((problem) => problem.hintStatesAnswer);
    expect(stated).toHaveLength(3);
    const run = playLevel1('correct', { before: openHint });
    expect(run).toMatchObject({ correct: numbers.length - stated.length, total: numbers.length });
    for (const [i, [only]] of run.verdicts.entries()) {
      expect(only).toContain('Rétt!');
      expect(only.includes(HINT_GAVE_ANSWER), numbers[i].compound).toBe(
        numbers[i].hintStatesAnswer === true
      );
    }
  });

  it('part 1: a right second try under such a hint is not counted either', () => {
    const run = playLevel1('second', { before: openHint });
    const stated = numbers.filter((problem) => problem.hintStatesAnswer).length;
    expect(run.correct).toBe(numbers.length - stated);
  });

  // Siggi, 2026-12-24: a hint that makes the answer uncounted says so on its button before
  // it opens. The same data decides the button's words and the count.
  const COSTLY = 'Sýna svarið (svarið telst þá ekki með)';

  it('part 1: the button of a hint that states the answer says the answer will not count', () => {
    const labels: (string | undefined)[] = [];
    playLevel1('correct', { before: (section) => labels.push(hintButton(section)?.textContent) });
    expect(labels).toEqual(
      numbers.map((problem) => (problem.hintStatesAnswer ? COSTLY : 'Vísbending'))
    );
  });

  /** Part 3's item `i`: its problem, its step and the lines that state its answer. */
  const level3Item = (i: number) => {
    const problem = balancing[Math.floor(i / STEPS.length)];
    const step = STEPS[i % STEPS.length];
    return { problem, step, answer: stepAnswer(problem, step) };
  };

  // Siggi, 2026-12-25: every step of part 3 has a free hint about its method, and its answer
  // stands behind it (2026-12-26: on all 24 steps, and that step's answer alone).
  it("part 3: the free hint opens first on every step, that step's answer behind it", () => {
    const labels: (string | null | undefined)[][] = [];
    const hints: { method: boolean; answer: boolean }[] = [];
    playLevel3('correct', {
      before: (section) => {
        const { step, answer } = level3Item(labels.length);
        const reads = () => section.container.textContent ?? '';
        const first = hintButton(section)?.textContent;
        openHint(section);
        hints.push({
          method: reads().includes(METHOD_HINTS[step]),
          answer: answer.some((line) => reads().includes(line)),
        });
        labels.push([first, hintButton(section)?.textContent]);
      },
    });
    expect(labels).toEqual(Array.from({ length: LEVEL3_TOTAL }, () => ['Vísbending', COSTLY]));
    expect(hints).toEqual(
      Array.from({ length: LEVEL3_TOTAL }, () => ({ method: true, answer: false }))
    );
  });

  it('part 3: the free hint changes nothing', () => {
    const run = playLevel3('correct', { before: openHint });
    expect(run).toMatchObject({ correct: LEVEL3_TOTAL, total: LEVEL3_TOTAL });
    for (const text of everyScreen(run)) expect(text).not.toContain(HINT_GAVE_ANSWER);
  });

  it('part 2: never changes the count', () => {
    const run = playLevel2('correct', { before: openHint });
    expect(run).toMatchObject({ correct: LEVEL2_TOTAL, total: LEVEL2_TOTAL });
    for (const text of everyScreen(run)) expect(text).not.toContain(HINT_GAVE_ANSWER);
  });

  it('part 3: a step answered with its answer open is not counted', () => {
    const run = playLevel3('correct', { before: openEveryHint });
    expect(run).toMatchObject({ correct: 0, total: LEVEL3_TOTAL });
    for (const [i, [only]] of run.verdicts.entries()) {
      expect(only, `step ${i}`).toContain(HINT_GAVE_ANSWER);
    }
  });

  // Until 2026-12-26 the button opened one hint for the whole problem: opened on step 2, it had
  // given steps 3 and 4 away, and those counted.
  it.each(STEPS)(
    "part 3: the answer opened on '%s' costs that step and gives no later one",
    (at) => {
      const opened: string[] = [];
      const run = playLevel3('correct', {
        before: (section, i) => {
          if (level3Item(i).step !== at) return;
          openEveryHint(section);
          opened.push(section.container.textContent ?? '');
        },
      });
      expect(opened).toHaveLength(balancing.length);
      opened.forEach((screen, p) => {
        const { problem, answer } = level3Item(p * STEPS.length + STEPS.indexOf(at));
        for (const line of answer) expect(screen).toContain(line);
        for (const later of STEPS.slice(STEPS.indexOf(at) + 1)) {
          for (const line of stepAnswer(problem, later)) {
            // `Rétt svar: 2 e⁻` can be the answer to both halves: the line under it names which.
            if (!answer.includes(line)) expect(screen, `${at}, ${later}`).not.toContain(line);
          }
        }
      });
      expect(run).toMatchObject({ correct: LEVEL3_TOTAL - balancing.length, total: LEVEL3_TOTAL });
      for (const [i, [only]] of run.verdicts.entries()) {
        expect(only.includes(HINT_GAVE_ANSWER), `step ${i}`).toBe(level3Item(i).step === at);
      }
    }
  );

  it('part 3: without the hint every right step counts', () => {
    expect(playLevel3('correct').correct).toBe(LEVEL3_TOTAL);
  });
});

describe('the menu', () => {
  const KEY = 'redox-reactions-progress';
  const noScore = (text: string) => {
    for (const pattern of [...RUNNING_SCORE, /Heildarstig\b/, /Leikir spilaðir/]) {
      expect(text).not.toMatch(pattern);
    }
  };

  it('shows each level as "N af M rétt", with no points and no total', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level1Completed: true,
        level1Correct: 7,
        level1Total: 10,
        level2Completed: true,
        level2Correct: 30,
        level2Total: 32,
        level3Completed: false,
      })
    );
    const { container } = render(<App />);
    expect(container.textContent).toContain('✓ 7 af 10 rétt');
    expect(container.textContent).toContain('✓ 30 af 32 rétt');
    expect(container.textContent).toContain('2 af 3 hlutum lokið');
    noScore(container.textContent!);
  });

  it('shows a level finished under the old points format as "Lokið", never as a count', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        level1Completed: true,
        level1Score: 90,
        level2Completed: false,
        level2Score: 0,
        level3Completed: false,
        level3Score: 0,
        totalGamesPlayed: 1,
      })
    );
    const { container } = render(<App />);
    expect(container.textContent).toContain('✓ Lokið');
    expect(container.textContent).not.toMatch(/90/);
    noScore(container.textContent!);
  });

  it('shows no result, and no way to start over, before anything is played', () => {
    const { container } = render(<App />);
    expect(container.textContent).not.toMatch(/✓|hlutum lokið|Endurstilla/);
  });
});
