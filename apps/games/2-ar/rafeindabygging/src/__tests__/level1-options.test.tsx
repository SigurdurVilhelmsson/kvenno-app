// @vitest-environment jsdom
import { fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clockPastNextGuard } from './next-guard-clock';
import {
  advance,
  isValidOption,
  playLevel1,
  setTicks,
  startLevel1,
  tickBoxes,
} from './playthrough';
import { puzzles } from '../data/quantum-numbers';

/**
 * Stig 1's options.
 *
 * - The data lists every valid combination before every invalid one, and the
 *   level drew them in data order, so "tick the first two or three" passed all
 *   eight questions without reading a quantum number. It now shuffles per
 *   question — and grading has to read the shuffled list too, which is the half
 *   a careless fix leaves out (see docs/README.md on kinetics).
 * - mₛ was printed `+0.5` / `-0.5`: a decimal point, which the platform does not
 *   print, beside teaching text that writes +½ and −½ throughout.
 * - Every valid combination is to be ticked, so an option is a tick box
 *   (`role="checkbox"`), and after a check nothing on it says whether it was
 *   right: the verdict does, so a first wrong try cannot read the answer off
 *   the options (docs/game-ux-standard.md, 2026-12-22).
 *
 * Queries are scoped to this render's container: vitest runs with `retry: 2`
 * and no RTL auto-cleanup, so a failed attempt leaves its DOM behind.
 */

clockPastNextGuard();

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  delete (Element.prototype as Partial<Element>).scrollIntoView;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('the order of the options', () => {
  it('is not "every valid one first", which the data order is on all eight questions', () => {
    // Pin the shuffle so the test cannot pass or fail by luck: with random() = 0
    // Fisher–Yates rotates the list left by one, moving a valid first option to
    // the end.
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { container } = startLevel1();
    const validFirstThenInvalid = (flags: boolean[]) =>
      flags.every((v, i) => i === 0 || Number(v) <= Number(flags[i - 1]));
    const flags = tickBoxes(container).map((box) => isValidOption(box, 0));
    expect(validFirstThenInvalid(flags)).toBe(false);
  });

  it('holds still while the student works on a question, and through a second try', () => {
    const { container, ui } = startLevel1();
    const before = tickBoxes(container).map((box) => box.textContent);
    fireEvent.click(tickBoxes(container)[0]);
    fireEvent.click(tickBoxes(container)[1]);
    expect(tickBoxes(container).map((box) => box.textContent)).toEqual(before);

    setTicks(container, 0, (valid) => !valid);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    fireEvent.click(ui.getByRole('button', { name: 'Reyna aftur' }));
    expect(tickBoxes(container).map((box) => box.textContent)).toEqual(before);
  });
});

describe('grading the shuffled options', () => {
  it('counts 8 of 8 right when exactly the valid ones are ticked', () => {
    expect(playLevel1('correct').correct).toBe(8);
  });

  it('counts 0 right when exactly the invalid ones are ticked', () => {
    expect(playLevel1('wrong').correct).toBe(0);
  });

  it('counts a question wrong when one valid combination is left out', () => {
    const { container, ui, onComplete } = startLevel1();
    puzzles.forEach((_, index) => {
      setTicks(container, index, (valid) => valid);
      // Untick one valid combination on the first question only.
      if (index === 0) fireEvent.click(tickBoxes(container).find((b) => isValidOption(b, 0))!);
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      if (index === 0) {
        expect(container.textContent).toContain(
          'Allt sem þú valdir er gilt, en það vantar eina gilda samsetningu.'
        );
      }
      advance(ui);
    });
    expect(onComplete).toHaveBeenCalledWith(7, 8);
  });
});

describe('what an option says', () => {
  it('writes spin as +½ and −½, never with a decimal point', () => {
    const run = playLevel1('correct');
    expect(run.prompts).toHaveLength(8);
    const { container } = startLevel1();
    for (const box of tickBoxes(container)) {
      expect(box.textContent).not.toMatch(/\d\.\d/);
      expect(box.textContent).toMatch(/mₛ = ([+−]½|[+−]?\d)$/);
    }
    for (const prompt of run.prompts) expect(prompt).not.toMatch(/mₛ = [+-]?0\.5/);
  });

  it('tells assistive technology which are ticked, in a group named by the question', () => {
    const { container } = startLevel1();
    const group = within(container).getByRole('group', { name: puzzles[0].description_is });
    const [box] = tickBoxes(group);
    expect(box.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(box);
    expect(box.getAttribute('aria-checked')).toBe('true');
  });

  it('carries no mark of right or wrong after a check, and cannot be changed', () => {
    const { container, ui } = startLevel1();
    setTicks(container, 0, (valid) => !valid);
    const before = tickBoxes(container).map((box) => box.textContent);
    fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
    expect(container.textContent).toContain('Rangt');
    expect(tickBoxes(container).map((box) => box.textContent)).toEqual(before);
    for (const box of tickBoxes(container)) {
      // The ✓ in a box is the student's own tick, the same before and after.
      expect(box.textContent).not.toMatch(/Gilt|Ógilt|✗/);
      expect(box.className).not.toMatch(/green|red/);
      expect((box as HTMLButtonElement).disabled).toBe(true);
    }
  });
});
