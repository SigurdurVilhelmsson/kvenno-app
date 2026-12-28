import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Level0Electrolytes } from '../components/Level0Electrolytes';
import { Level1 } from '../components/Level1';
import { Level2 } from '../components/Level2';
import { Level3 } from '../components/Level3';
import { CLASSES, SOLUTES, classOf } from '../data/electrolytes';
import { SCENARIOS } from '../data/scenarios';
import type { Problem } from '../types';
import { clockPastNextGuard } from './next-guard-clock';

/**
 * No points anywhere in Lausnir — mobile-pass decision 58 (b), item 1 (b)
 * applied to this game. No running score inside a level, and each level ends
 * on the shared result screen with how many the student got right:
 * `N af M rétt` (`docs/game-ux-standard.md`). Part 1 cannot be got wrong (a
 * miss leaves the beaker live, and `Næsta` comes only with the right
 * concentration), so it reports completion and says `Lokið`.
 *
 * A wrong first try may be tried again, and a right second try counts. Every
 * level here is the real component, played through its buttons.
 */

// Part 3's problems are random; record each one the real generator makes, so
// the test can look up the answer to the question on screen.
const generated: Problem[] = [];
vi.mock('../utils/problem-generator', async (importOriginal) => {
  const real = await importOriginal<typeof import('../utils/problem-generator')>();
  return {
    ...real,
    generateProblem: (...args: Parameters<typeof real.generateProblem>) => {
      const p = real.generateProblem(...args);
      generated.push(p);
      return p;
    },
  };
});
vi.mock('../utils/concentration-units', async (importOriginal) => {
  const real = await importOriginal<typeof import('../utils/concentration-units')>();
  return {
    ...real,
    generateUnitProblem: (...args: Parameters<typeof real.generateUnitProblem>) => {
      const p = real.generateUnitProblem(...args);
      generated.push(p);
      return p;
    },
  };
});

afterEach(cleanup);
clockPastNextGuard();

/** A running score: "Stig: 300", "300 stig", or a tally tile headed "Stig". */
function expectNoRunningScore(container: HTMLElement) {
  const text = container.textContent ?? '';
  expect(text).not.toMatch(/\bStig:\s*\d/);
  expect(text).not.toMatch(/\d+\s*stig\b/);
  expect(text).not.toMatch(/Heildarstig/);
  // The old header tiles were a number over the bare word "Stig".
  const tiles = [...container.querySelectorAll('div')].filter(
    (d) => d.children.length === 0 && d.textContent === 'Stig'
  );
  expect(tiles).toEqual([]);
}

const button = (ui: ReturnType<typeof within>, name: string | RegExp) =>
  ui.getByRole('button', { name });
const radio = (ui: ReturnType<typeof within>, name: string | RegExp) =>
  ui.getByRole('radio', { name });
/** `Næsta`, or `Sjá niðurstöður` on the last item. */
const next = (ui: ReturnType<typeof within>) =>
  fireEvent.click(button(ui, /^(Næsta|Sjá niðurstöður)$/));

describe('Rafkleyfi ends with "N af M rétt"', () => {
  it('counts a right second try, shows no tally while playing, and reports the count', () => {
    const onComplete = vi.fn();
    const { container } = render(<Level0Electrolytes onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    fireEvent.click(button(ui, 'Byrja'));

    let right = 0;
    SOLUTES.forEach((_, i) => {
      expectNoRunningScore(container);
      const formula = container.querySelector('[data-item-start] .font-mono')?.textContent;
      const solute = SOLUTES.find((s) => s.formula === formula)!;
      const truth = classOf(solute);
      const wrong = (Object.keys(CLASSES) as (keyof typeof CLASSES)[]).find((c) => c !== truth)!;

      if (i % 3 === 0) {
        // Right at once.
        fireEvent.click(radio(ui, CLASSES[truth].name));
        fireEvent.click(button(ui, 'Athuga'));
        right++;
      } else if (i % 3 === 1) {
        // Wrong, then right on the second try: it counts.
        fireEvent.click(radio(ui, CLASSES[wrong].name));
        fireEvent.click(button(ui, 'Athuga'));
        // The first wrong verdict does not name the class.
        expect(container.querySelector('.feedback-panel')?.textContent).not.toContain('Rétt svar');
        fireEvent.click(button(ui, 'Reyna aftur'));
        fireEvent.click(radio(ui, CLASSES[truth].name));
        fireEvent.click(button(ui, 'Athuga'));
        right++;
      } else {
        // Wrong, and on: not counted.
        fireEvent.click(radio(ui, CLASSES[wrong].name));
        fireEvent.click(button(ui, 'Athuga'));
      }
      next(ui);
    });

    expect(right).toBeLessThan(SOLUTES.length);
    expect(container.querySelector('[data-result]')?.textContent).toBe(
      `${right} af ${SOLUTES.length} rétt`
    );
    // Recorded as the result opens: no button finishes the level.
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(right, SOLUTES.length);
  });

  it('prints the class after a second wrong try, and lights the bulb only then', () => {
    const { container } = render(<Level0Electrolytes onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    fireEvent.click(button(ui, 'Byrja'));
    const formula = container.querySelector('[data-item-start] .font-mono')?.textContent;
    const solute = SOLUTES.find((s) => s.formula === formula)!;
    const truth = classOf(solute);
    const wrong = (Object.keys(CLASSES) as (keyof typeof CLASSES)[]).filter((c) => c !== truth);
    const bulb = () => container.querySelector('[data-item-start] svg')?.getAttribute('aria-label');
    const unknown = bulb();

    fireEvent.click(radio(ui, CLASSES[wrong[0]].name));
    fireEvent.click(button(ui, 'Athuga'));
    expect(bulb()).toBe(unknown);
    fireEvent.click(button(ui, 'Reyna aftur'));
    fireEvent.click(radio(ui, CLASSES[wrong[1]].name));
    fireEvent.click(button(ui, 'Athuga'));

    expect(container.querySelector('.feedback-panel')?.textContent).toContain(
      `Rétt svar: ${CLASSES[truth].name}.`
    );
    expect(bulb()).not.toBe(unknown);
    expect(ui.queryByRole('button', { name: 'Reyna aftur' })).toBeNull();
  });
});

/** Volume, or particles, that bring each part 1 beaker to its target. */
const PART1_MOVES: ((ui: ReturnType<typeof within>) => void)[] = [
  (ui) => fireEvent.change(ui.getByRole('slider'), { target: { value: '250' } }),
  (ui) => fireEvent.click(button(ui, '+10')),
  (ui) => fireEvent.change(ui.getByRole('slider'), { target: { value: '500' } }),
  (ui) => {
    fireEvent.click(button(ui, '+10'));
    for (let i = 0; i < 5; i++) fireEvent.click(button(ui, '+1'));
  },
  (ui) => fireEvent.change(ui.getByRole('slider'), { target: { value: '300' } }),
  (ui) => fireEvent.change(ui.getByRole('slider'), { target: { value: '100' } }),
];

describe('Part 1 reports completion, not a count', () => {
  it('has no score while playing, and ends on "Lokið"', () => {
    const onComplete = vi.fn();
    const { container } = render(<Level1 onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    fireEvent.click(button(ui, 'Byrja'));

    PART1_MOVES.forEach((move) => {
      expectNoRunningScore(container);
      // The prediction is never counted, right or wrong.
      fireEvent.click(radio(ui, 'Breytist ekki'));
      fireEvent.click(button(ui, 'Sjá hvað gerist'));
      expect(container.textContent).toContain('Spáin stóðst ekki');
      fireEvent.click(button(ui, 'Áfram'));

      move(ui);
      fireEvent.click(button(ui, 'Athuga'));
      expect(container.querySelector('.feedback-panel')?.textContent).toContain('Rétt!');
      expect(onComplete).not.toHaveBeenCalled();
      next(ui);
    });

    expect(container.querySelector('[data-result]')?.textContent).toBe('Lokið');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('gives no way on from a beaker at the wrong concentration', () => {
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    fireEvent.click(button(ui, 'Byrja'));
    fireEvent.click(radio(ui, 'Minnkar'));
    fireEvent.click(button(ui, 'Sjá hvað gerist'));
    expect(container.textContent).toContain('Spáin stóðst');
    fireEvent.click(button(ui, 'Áfram'));

    fireEvent.click(button(ui, 'Athuga'));
    expect(container.querySelector('.feedback-panel')?.textContent).toContain('Rangt');
    expect(ui.queryByRole('button', { name: /^(Næsta|Sjá niðurstöður|Reyna aftur)$/ })).toBeNull();
    expect(button(ui, 'Athuga')).toBeTruthy();
  });

  // A button that disables itself under the finger drops keyboard focus to the
  // page (seen in Chromium), so at its limit it only says it is off.
  it('the particle buttons keep the focus at their limits', () => {
    const { container } = render(<Level1 onComplete={vi.fn()} onBack={vi.fn()} />);
    const ui = within(container);
    fireEvent.click(button(ui, 'Byrja'));
    const predict = () => {
      fireEvent.click(radio(ui, 'Breytist ekki'));
      fireEvent.click(button(ui, 'Sjá hvað gerist'));
      fireEvent.click(button(ui, 'Áfram'));
    };
    // The second beaker is the first whose particles can be changed.
    predict();
    PART1_MOVES[0](ui);
    fireEvent.click(button(ui, 'Athuga'));
    next(ui);
    predict();

    for (const name of ['−1', '−10', '+1', '+10']) {
      const step = button(ui, name) as HTMLButtonElement;
      step.focus();
      expect(step.getAttribute('aria-disabled'), name).toBe(name === '−10' ? 'true' : 'false');
      for (let i = 0; i < 120; i++) fireEvent.click(step);
      expect(step.getAttribute('aria-disabled'), name).toBe('true');
      expect(step.disabled, name).toBe(false);
      expect(document.activeElement, name).toBe(step);
      // Back from the top, so `+10` has somewhere to go.
      if (name === '+1') for (let i = 0; i < 3; i++) fireEvent.click(button(ui, '−10'));
    }
  });
});

describe('Part 2 shows no running score and reports a count', () => {
  it('counts a right second try and reports as the result opens', () => {
    const onComplete = vi.fn();
    const { container } = render(<Level2 onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    let right = 0;
    SCENARIOS.forEach((scenario, i) => {
      expectNoRunningScore(container);
      const good = scenario.options.find((o) => o.correct)!;
      const bad = scenario.options.find((o) => !o.correct)!;
      if (i % 3 === 0) {
        fireEvent.click(radio(ui, new RegExp(escape(good.text))));
        fireEvent.click(button(ui, 'Athuga'));
        right++;
      } else if (i % 3 === 1) {
        fireEvent.click(radio(ui, new RegExp(escape(bad.text))));
        fireEvent.click(button(ui, 'Athuga'));
        fireEvent.click(button(ui, 'Reyna aftur'));
        fireEvent.click(radio(ui, new RegExp(escape(good.text))));
        fireEvent.click(button(ui, 'Athuga'));
        right++;
      } else {
        fireEvent.click(radio(ui, new RegExp(escape(bad.text))));
        fireEvent.click(button(ui, 'Athuga'));
      }
      expectNoRunningScore(container);
      next(ui);
    });
    expect(container.querySelector('[data-result]')?.textContent).toBe(
      `${right} af ${SCENARIOS.length} rétt`
    );
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(right, SCENARIOS.length);
  });
});

describe('Part 3 counts right answers and never gates completion', () => {
  function play(rightAt: (i: number) => boolean) {
    generated.length = 0;
    const onComplete = vi.fn();
    const { container } = render(<Level3 onComplete={onComplete} onBack={vi.fn()} />);
    const ui = within(container);
    for (let i = 0; i < 10; i++) {
      expectNoRunningScore(container);
      const question = container.querySelector('[data-item-start] p.text-lg')?.textContent;
      const problem = generated.find((p) => p.question === question)!;
      // A wrong answer is a third of the right one: positive and in range, so
      // the field takes it.
      const value = rightAt(i) ? problem.answer : problem.answer / 3;
      const typed = String(value).replace('.', ',');
      fireEvent.change(ui.getByRole('textbox'), { target: { value: typed } });
      fireEvent.click(button(ui, 'Athuga'));
      next(ui);
    }
    return { onComplete, container, ui };
  }

  it('reports 3 of 10 when three are right', () => {
    const { onComplete, container } = play((i) => i < 3);
    expect(container.querySelector('[data-result]')?.textContent).toBe('3 af 10 rétt');
    expect(onComplete).toHaveBeenCalledWith(3, 10);
  });

  it('ends at 0 of 10 too, where it once needed 5 to finish', () => {
    const { onComplete, container, ui } = play(() => false);
    expect(container.querySelector('[data-result]')?.textContent).toBe('0 af 10 rétt');
    expect(onComplete).toHaveBeenCalledWith(0, 10);
    expect(button(ui, 'Til baka í valmynd')).toBeTruthy();
  });
});

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
