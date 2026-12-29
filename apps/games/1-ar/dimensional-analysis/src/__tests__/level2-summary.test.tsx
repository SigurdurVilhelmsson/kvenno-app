// @vitest-environment jsdom
/**
 * Level 2 ends in the result screen every counted section has.
 *
 * Level 2 once returned to the menu from its last problem with no count; then
 * its last verdict carried `Stigi lokið: N af M rétt.` and a sentence on
 * mastery (decisions item 31; Item 1 as applied, Siggi 2026-10-23). Since
 * 2026-12-22 the run ends as every game's does (`docs/game-ux-standard.md`):
 * the last problem's button reads `Sjá niðurstöður`, the result says
 * `N af M rétt`, and the count shown is the count the level reports. Here the
 * set is cut to five.
 */

import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';

import { formatDecimal } from '@shared/utils';

vi.mock('../data/problems', async (importOriginal) => {
  const real = await importOriginal<typeof import('../data/problems')>();
  return { ...real, level2Problems: real.level2Problems.slice(0, 5) };
});

import { Level2 } from '../components/Level2';
import { level2Problems } from '../data/problems';
import { applyFactorPath } from '../utils/grading';
import { clockPastNextGuard } from './next-guard-clock';

clockPastNextGuard();

const label = (factor: string) => factor.split(' / ').join('');

/** Build the right chain on problem `index`, then type the right value or a wrong one. */
function answerCurrent(index: number, right: boolean) {
  const problem = level2Problems[index];
  for (const factor of problem.correctPath) {
    const button = screen.getAllByRole('button').find((b) => b.textContent === label(factor));
    fireEvent.click(button!);
  }
  fireEvent.change(screen.getByPlaceholderText('Sláðu inn svar'), {
    target: {
      value: right
        ? formatDecimal(applyFactorPath(problem.startValue, problem.correctPath))
        : '7777',
    },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Athuga' }));
}

const page = () => document.body.textContent ?? '';

/** Play the five problems, right where `rights` says, and read the end. */
function play(rights: boolean[]) {
  const onComplete = vi.fn();
  const onBack = vi.fn();
  render(<Level2 onComplete={onComplete} onBack={onBack} />);
  fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
  fireEvent.click(screen.getByRole('button', { name: /Skipta yfir í hnappalista/ }));
  for (let i = 0; i < rights.length; i++) {
    answerCurrent(i, rights[i]);
    // Nothing is summed up before the result screen.
    expect(page()).not.toMatch(/af 5 rétt|Stigi lokið/);
    expect(onComplete).not.toHaveBeenCalled();
    const last = i === rights.length - 1;
    // A wrong first try is left as it is: `Næsta` beside `Reyna aftur`.
    fireEvent.click(screen.getByRole('button', { name: last ? 'Sjá niðurstöður' : 'Næsta' }));
  }
  return { onComplete, onBack };
}

afterEach(cleanup);

describe('Level 2 ends in the result screen', () => {
  it('shows the count the level reports', () => {
    expect(level2Problems).toHaveLength(5);
    const { onComplete } = play([true, false, true, true, true]);
    expect(page()).toContain('4 af 5 rétt');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(4, 5);
    // No sentence on mastery: the count is the result.
    expect(page()).not.toMatch(/náð tökum|ná tökum/);
  });

  it('counts a lower run the same way, and offers the two ways on', () => {
    const { onComplete, onBack } = play([true, false, true, false, true]);
    expect(page()).toContain('3 af 5 rétt');
    expect(onComplete).toHaveBeenCalledWith(3, 5);

    fireEvent.click(screen.getByRole('button', { name: 'Til baka í valmynd' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('starts a clean run from Æfa aftur', () => {
    const { onComplete } = play([true, true, true, true, false]);
    fireEvent.click(screen.getByRole('button', { name: 'Æfa aftur' }));
    expect(page()).toContain('1/5');
    // Nothing built, nothing typed, and the hint is offered again.
    expect(screen.queryByText('Stuðlar notaðir:')).toBeNull();
    expect((screen.getByPlaceholderText('Sláðu inn svar') as HTMLInputElement).value).toBe('');
    expect(screen.getByRole('button', { name: 'Athuga' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: 'Vísbending' })).toBeTruthy();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('Level 2 keeps the keyboard’s place', () => {
  it('gives the focus to the hint when its button goes', async () => {
    render(<Level2 onComplete={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Byrja' }));
    fireEvent.click(screen.getByRole('button', { name: 'Vísbending' }));
    const hint = screen.getByRole('group', { name: 'Vísbending' });
    expect(screen.queryByRole('button', { name: 'Vísbending' })).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(hint));
  });
});
