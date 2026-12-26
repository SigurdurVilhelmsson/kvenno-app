// @vitest-environment jsdom
/**
 * C1's balance is read right without a word: the glass with more water hangs lower. Until
 * 2026-12-26 it tipped the other way, down on the side of an empty glass, and its line said what
 * to do (`Þú þarft meira`) with an arrow that agreed with neither.
 */
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EquivalenceChallenge } from '../components/challenges/EquivalenceChallenge';
import { VolumeBalance, balanceVerdict } from '../components/VolumeBalance';

afterEach(cleanup);

const litre = { value: 1000, unit: 'mL' } as const;

describe('the balance', () => {
  it.each([
    [0, 'left', 'Of lítið vatn í hægra glasinu'],
    [0.5, 'left', 'Of lítið vatn í hægra glasinu'],
    [1, 'level', 'Jafnvægi: sama rúmmál'],
    [1.4, 'right', 'Of mikið vatn í hægra glasinu'],
  ] as const)('with %s L on the right it dips %s', (value, side, words) => {
    const right = { value, unit: 'L' } as const;
    const { container } = render(<VolumeBalance left={litre} right={right} />);
    const picture = container.querySelector('svg')!;
    expect(picture.getAttribute('data-balance-dip')).toBe(side);
    expect(picture.getAttribute('aria-label')).toContain(words);
    expect(balanceVerdict(litre, right)).toBe(words);
  });

  it('prints both amounts with a decimal comma', () => {
    const { container } = render(<VolumeBalance left={litre} right={{ value: 0.5, unit: 'L' }} />);
    expect(container.textContent).toContain('1000 mL');
    expect(container.textContent).toContain('0,5 L');
    expect(container.textContent).not.toMatch(/\d\.\d/);
  });
});

describe('every live step button changes the amount', () => {
  const open = () => {
    const onAttempt = vi.fn();
    const { container } = render(
      <EquivalenceChallenge onComplete={vi.fn()} onAttempt={onAttempt} />
    );
    const buttons = () => within(container).getAllByRole('button');
    const amount = () => container.querySelector('svg')!.getAttribute('aria-label');
    const greyed = () =>
      buttons()
        .filter((b) => b.getAttribute('aria-disabled') === 'true')
        .map((b) => b.textContent);
    const press = (text: string) => fireEvent.click(buttons().find((b) => b.textContent === text)!);
    return { onAttempt, amount, greyed, press };
  };

  it('greys the steps down from an empty glass, and they neither act nor count as a try', () => {
    const { onAttempt, amount, greyed, press } = open();
    expect(greyed()).toEqual(['−1', '−0,5', '−0,1']);
    const before = amount();
    press('−1');
    expect(amount()).toBe(before);
    expect(onAttempt).not.toHaveBeenCalled();
  });

  it('greys the steps the glass has no room for', () => {
    const { greyed, press } = open();
    press('+0,5');
    press('+0,1');
    press('+1');
    expect(greyed()).toEqual(['+0,5', '+1']);
  });
});
