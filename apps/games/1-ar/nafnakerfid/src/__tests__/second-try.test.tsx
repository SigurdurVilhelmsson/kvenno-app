// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LEVEL1_ITEMS, Level1 } from '../components/Level1';
import { MISCONCEPTIONS, warmupQuestions, type QuizQuestion } from '../data/rules';
import {
  check,
  item1,
  next,
  options,
  pick,
  pick1,
  result,
  retry,
  setup,
  startLevel1,
  verdictText,
} from './play';

setup();

/**
 * Second tries in part 1 (`docs/game-ux-standard.md`): a wrong first choice
 * gets a reason and `Reyna aftur`, a right second choice counts, a second
 * wrong one prints the answer. An element has two options, so the other one
 * *is* the answer and there is no second try at it.
 *
 * (part 2's and part 3's are in `level-results.test.tsx`, Frá nafni til
 * formúlu's in `name-to-formula.test.tsx`.)
 */

/** The question's own common mistake, or the one its rule is most often missed by. */
const misconceptionOf = (question: QuizQuestion) =>
  question.misconception ?? MISCONCEPTIONS[question.ruleId];

const button = (name: string) => screen.queryByRole('button', { name });

function start() {
  const onComplete = vi.fn();
  render(<Level1 onComplete={onComplete} onBack={vi.fn()} />);
  startLevel1();
  return onComplete;
}

/** Past the eight elements, all right, to the first rule question. */
function pastElements() {
  for (let i = 0; i < warmupQuestions.length; i++) {
    pick1(true);
    check();
    next();
  }
}

describe('an element: metal or non-metal', () => {
  it('has no second try, and says which it is', () => {
    start();
    const item = item1();
    if (item.kind !== 'element') throw new Error('the run opens on the elements');
    pick1(false);
    check();
    expect(verdictText()).toContain('Rangt');
    expect(verdictText()).toContain(item.element.isMetal ? 'málmur' : 'málmleysingi');
    expect(button('Reyna aftur')).toBeNull();
    expect(button('Næsta')).not.toBeNull();
  });
});

describe('a question on the rules', () => {
  it('a wrong first choice gets its own reason, not the answer, and both buttons', () => {
    start();
    pastElements();
    const item = item1();
    if (item.kind !== 'rule') throw new Error('the rule questions follow the elements');
    const { question } = item;
    const picked = pick1(false);
    check();
    expect(verdictText()).toContain(question.reasons[picked]);
    expect(verdictText()).not.toContain('Rétt svar:');
    expect(verdictText()).not.toContain(misconceptionOf(question));
    expect(button('Reyna aftur')).not.toBeNull();
    expect(button('Næsta')).not.toBeNull();
    // The options are closed while the verdict stands, and none is coloured.
    for (const option of options()) {
      expect(option.getAttribute('aria-disabled') ?? String(option.disabled)).toBe('true');
      expect(option.className).not.toMatch(/green|red/);
    }
  });

  it('"Reyna aftur" clears the choice, and a right second one counts', () => {
    const onComplete = start();
    pastElements();
    pick1(false);
    check();
    retry();
    expect(options().filter((o) => o.getAttribute('aria-checked') === 'true')).toHaveLength(0);
    expect(button('Athuga')?.hasAttribute('disabled')).toBe(true);
    pick1(true);
    check();
    expect(verdictText()).toContain('Rétt');
    expect(button('Reyna aftur')).toBeNull();
    next();
    for (let i = warmupQuestions.length + 1; i < LEVEL1_ITEMS; i++) {
      pick1(true);
      check();
      next();
    }
    expect(result()).toBe('18 af 18 rétt');
    expect(onComplete).toHaveBeenCalledWith(18, 18);
  });

  it('a second wrong choice prints the answer and the misconception, and does not count', () => {
    const onComplete = start();
    pastElements();
    const item = item1();
    if (item.kind !== 'rule') throw new Error('the rule questions follow the elements');
    const { question } = item;
    const right = question.options[question.correctIndex];
    const [first, second] = question.options.filter((o) => o !== right);
    pick(first);
    check();
    retry();
    pick(second);
    check();
    expect(verdictText()).toContain(`Rétt svar: ${right}`);
    expect(verdictText()).toContain(misconceptionOf(question));
    expect(button('Reyna aftur')).toBeNull();
    next();
    for (let i = warmupQuestions.length + 1; i < LEVEL1_ITEMS; i++) {
      pick1(true);
      check();
      next();
    }
    expect(result()).toBe('17 af 18 rétt');
    expect(onComplete).toHaveBeenCalledWith(17, 18);
  });

  it('skipping the second try with "Næsta" leaves the item wrong', () => {
    start();
    pastElements();
    pick1(false);
    check();
    next();
    for (let i = warmupQuestions.length + 1; i < LEVEL1_ITEMS; i++) {
      pick1(true);
      check();
      next();
    }
    expect(result()).toBe('17 af 18 rétt');
  });
});
