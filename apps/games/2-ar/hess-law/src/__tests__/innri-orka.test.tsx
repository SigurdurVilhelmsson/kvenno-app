import { cleanup, fireEvent, queries, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { judgeTarget } from '@shared/utils/labRun';

import { InnriOrkaScreen } from '../components/InnriOrkaScreen';
import { INNRI_ORKA_ITEMS } from '../data/innri-orka';

const numbers = INNRI_ORKA_ITEMS.flatMap((one) => (one.kind === 'number' ? one.versions : []));
const choices = INNRI_ORKA_ITEMS.flatMap((one) => (one.kind === 'choice' ? one.versions : []));

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('Innri orka: the numbers', () => {
  /** Worked by hand from each item's sentence. */
  const BY_HAND: Record<string, number> = {
    'tekur-varma': 160,
    'tekur-varma-2': -65,
    'gefur-varma': -270,
    'gefur-varma-2': 180,
    'finna-w': -120,
    'finna-w-2': -85,
    'finna-q': 180,
    'finna-q-2': 265,
  };

  it('come out as they do by hand', () => {
    expect(numbers.map((item) => item.id).sort()).toEqual(Object.keys(BY_HAND).sort());
    for (const item of numbers) expect(item.target.raw, item.id).toBe(BY_HAND[item.id]);
  });

  it('accept the answer alone, and tell each slip what it is without giving the answer', () => {
    for (const item of numbers) {
      const { raw, slips, printed } = item.target;
      expect(judgeTarget(item.target, String(raw)).right, item.id).toBe(true);
      expect(slips.length, item.id).toBeGreaterThanOrEqual(2);
      for (const wrong of [0, raw * 2, raw / 2, -raw, ...slips.map((slip) => slip.value)]) {
        const verdict = judgeTarget(item.target, String(wrong));
        expect(verdict.right, `${item.id}: ${wrong}`).toBe(false);
        expect(verdict.hint ?? '').not.toContain(printed.text);
      }
      expect(item.why).toContain(`${raw < 0 ? '−' : '+'}${Math.abs(raw)} J`);
    }
  });
});

describe('Innri orka: the choices', () => {
  it('have one right option each, and a reason of its own under every other', () => {
    for (const item of choices) {
      expect(
        item.options.filter((option) => option.correct),
        item.id
      ).toHaveLength(1);
      for (const option of item.options) expect(option.why.length, item.id).toBeGreaterThan(20);
    }
  });
});

describe('the screen', () => {
  const play = (ui: ReturnType<typeof within<typeof queries>>, round: number) => {
    for (const one of INNRI_ORKA_ITEMS) {
      if (one.kind === 'choice') {
        const right = one.versions[0].options.find((option) => option.correct)!;
        const label = right.text.replace(/[{}]/g, '');
        fireEvent.click(
          ui.getAllByRole('radio').find((radio) => radio.textContent?.includes(label)) ??
            ui.getByRole('radio', { name: label })
        );
      } else {
        fireEvent.change(ui.getByRole('textbox'), {
          target: { value: String(one.versions[round].target.raw) },
        });
      }
      fireEvent.click(ui.getByRole('button', { name: 'Athuga' }));
      fireEvent.click(ui.getByRole('button', { name: /^(Næsta|Sjá niðurstöður)$/ }));
    }
  };

  it('is played to its count, and has other numbers the next time', () => {
    // Every press is past the guard on a button that has just appeared.
    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (now += 1000));
    vi.spyOn(Date, 'now').mockImplementation(() => (now += 1000));
    const onComplete = vi.fn();
    const { container } = render(<InnriOrkaScreen onComplete={onComplete} onBack={() => {}} />);
    const ui = within(container);
    fireEvent.click(ui.getByRole('button', { name: 'Byrja' }));
    play(ui, 0);
    expect(onComplete).toHaveBeenCalledWith(8, 8);
    fireEvent.click(ui.getByRole('button', { name: 'Æfa aftur' }));
    play(ui, 1);
    expect(onComplete).toHaveBeenLastCalledWith(8, 8);
  });
});
