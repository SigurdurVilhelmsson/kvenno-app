// @vitest-environment jsdom
/**
 * Level 2 counts out of its own problem set.
 *
 * The header ("Verkefni n / 15"), the progress bar, the mastery check and the
 * maximum score all hardcoded 15. That held only while the set had exactly
 * fifteen problems: with any other number the header lied, the bar never
 * filled, and mastery was never even evaluated. Here the set is cut to three,
 * and the section bar, its line and the result all follow.
 */

import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';

import { formatDecimal } from '@shared/utils';

vi.mock('../data/problems', async (importOriginal) => {
  const real = await importOriginal<typeof import('../data/problems')>();
  return { ...real, level2Problems: real.level2Problems.slice(0, 3) };
});

import { Level2 } from '../components/Level2';
import { level2Problems } from '../data/problems';
import { applyFactorPath } from '../utils/grading';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();

const label = (factor: string) => factor.split(' / ').join('');

function solveCurrent(index: number) {
  const problem = level2Problems[index];
  for (const factor of problem.correctPath) {
    const button = screen.getAllByRole('button').find((b) => b.textContent === label(factor));
    fireEvent.click(button!);
  }
  fireEvent.change(screen.getByPlaceholderText('Sláðu inn svar'), {
    target: { value: formatDecimal(applyFactorPath(problem.startValue, problem.correctPath)) },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
}

afterEach(cleanup);

describe('Level 2 with a three-problem set', () => {
  it('counts, fills and reports out of three', () => {
    expect(level2Problems).toHaveLength(3);
    const onComplete = vi.fn();
    const { container } = render(<Level2 onComplete={onComplete} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
    fireEvent.click(screen.getByRole('button', { name: /Skipta yfir í hnappalista/ }));
    // The section bar's line: the share of the run reached, the open problem included.
    const bar = () => container.querySelector<HTMLElement>('.bg-kvenno-orange.h-full')!;
    // jsdom prints a width to six significant digits, so it is compared to three decimals.

    expect(container.textContent).toContain('1/3');
    expect(parseFloat(bar().style.width)).toBeCloseTo((1 / 3) * 100, 3);

    for (let i = 0; i < 3; i++) {
      solveCurrent(i);
      expect(onComplete).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: i < 2 ? 'Næsta' : 'Sjá niðurstöður' }));
      if (i < 2) {
        expect(container.textContent).toContain(`${i + 2}/3`);
        expect(parseFloat(bar().style.width)).toBeCloseTo(((i + 2) / 3) * 100, 3);
      }
    }

    // The run is reported once, as its result opens, with nothing left to press.
    expect(container.textContent).toContain('3 af 3 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(3, 3);
  });
});
