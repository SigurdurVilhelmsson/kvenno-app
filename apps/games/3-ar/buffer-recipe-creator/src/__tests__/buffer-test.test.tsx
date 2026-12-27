// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BufferTest, type BufferTestProps } from '../components/BufferTest';

/**
 * `Prófaðu stuðpúðann`: strong acid or base into 1 L of the buffer and 1 L of water.
 *
 * **Why this exists.** The panel it replaced got the chemistry it exists to show wrong in
 * three ways until 2026-09-23, and a student saw all three on the first screen of Stig 1:
 * - Pure water given 0,01 M strong acid read pH 5,00, not 2,00: the amounts were in M, and
 *   the water's pH divided them by 1000 as if they were mmol.
 * - The buffer's change was measured from 7, not from where the buffer started, so an acetate
 *   buffer that moved 0,18 read 2,44, under a tip saying that the buffer changes less.
 * - Adding base took the amount off the acid's running total as well.
 * It also hid the water behind a button until 2026-12-27, and its curve's height had no unit
 * and no word for what it was.
 */

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const ACETATE: BufferTestProps = {
  pKa: 4.74,
  acid: 0.05,
  base: 0.05,
  acidForm: 'CH₃COOH',
  baseForm: 'CH₃COO⁻',
};

function setup(props: Partial<BufferTestProps> = {}) {
  const { container } = render(<BufferTest {...ACETATE} {...props} />);
  const ui = within(container);
  const button = (name: string) => ui.getByRole('button', { name });
  const tap = (name: string) => fireEvent.click(button(name));
  /** One row of the table: the buffer's value, then the water's. */
  const row = (name: string) =>
    [...ui.getByRole('rowheader', { name }).closest('tr')!.querySelectorAll('td')].map(
      (cell) => cell.textContent
    );
  const text = (selector: string) => container.querySelector(selector)?.textContent ?? null;
  return { container, ui, button, tap, row, text, added: () => text('[data-added]') };
}

const ACID = 'Sterk sýra: + 0,01 mól';
const ACID5 = 'Sterk sýra: + 0,05 mól';
const BASE = 'Sterkur basi: + 0,01 mól';
const BASE5 = 'Sterkur basi: + 0,05 mól';

describe('the buffer beside pure water', () => {
  it('shows both from the start, with nothing moved', () => {
    const { row, added } = setup();
    expect(added()).toBe('Engu hefur verið bætt í.');
    expect(row('pH í byrjun')).toEqual(['4,74', '7,00']);
    expect(row('pH nú')).toEqual(['4,74', '7,00']);
    expect(row('Breyting')).toEqual(['0,00', '0,00']);
  });

  it('takes water to pH 2 with 0,01 mól of acid while the buffer barely moves', () => {
    const { tap, row, added } = setup();
    tap(ACID);
    expect(added()).toBe('Bætt hefur verið í 0,01 mól af HCl.');
    // Buffer: 4,74 + log(0,04 / 0,06) = 4,56. Water: [H⁺] = 0,01 M.
    expect(row('pH nú')).toEqual(['4,56', '2,00']);
    expect(row('Breyting')).toEqual(['−0,18', '−5,00']);
  });

  it('keeps a running total of each addition and neutralises them once', () => {
    const { tap, row, added } = setup();
    tap(ACID5);
    tap(BASE);
    expect(added()).toBe(
      'Bætt hefur verið í 0,05 mól af HCl og 0,01 mól af NaOH. Þau eyða hvort öðru, og eftir standa 0,04 mól af HCl.'
    );
    // Net 0,04 mól of acid: HA 0,09, A⁻ 0,01.
    expect(row('pH nú')[0]).toBe((4.74 + Math.log10(0.01 / 0.09)).toFixed(2).replace('.', ','));
  });

  it('says so when the two cancel, and neither solution has moved', () => {
    const { tap, row, added } = setup();
    tap(ACID);
    tap(BASE);
    expect(added()).toContain('Þau eyða hvort öðru alveg.');
    expect(row('pH nú')).toEqual(['4,74', '7,00']);
    expect(row('Breyting')).toEqual(['0,00', '0,00']);
  });

  it('prints a change that is the difference between the two readings printed above it', () => {
    const number = (s: string | null) => Number(s!.replace('−', '-').replace(',', '.'));
    const { tap, row } = setup({ pKa: 7.21, acid: 0.039, base: 0.061 });
    for (const press of [ACID, ACID, BASE5, BASE, ACID5]) {
      tap(press);
      const [from, to, moved] = ['pH í byrjun', 'pH nú', 'Breyting'].map((r) => row(r).map(number));
      for (const i of [0, 1]) expect(to[i] - from[i]).toBeCloseTo(moved[i], 9);
    }
  });

  it('starts over with "Endurstilla", which is grey until something is in', () => {
    const { button, tap, row, added } = setup();
    expect(button('Endurstilla').getAttribute('aria-disabled')).toBe('true');
    tap(ACID5);
    expect(button('Endurstilla').getAttribute('aria-disabled')).toBe('false');
    tap('Endurstilla');
    expect(added()).toBe('Engu hefur verið bætt í.');
    expect(row('pH nú')).toEqual(['4,74', '7,00']);
  });

  it('takes no more than 0,30 mól of either, and greys the button that would', () => {
    const { button, tap, added } = setup();
    for (let i = 0; i < 6; i += 1) tap(ACID5);
    expect(button(ACID5).getAttribute('aria-disabled')).toBe('true');
    expect(button(ACID).getAttribute('aria-disabled')).toBe('true');
    expect(button(BASE).getAttribute('aria-disabled')).toBe('false');
    tap(ACID);
    expect(added()).toBe('Bætt hefur verið í 0,30 mól af HCl.');
  });
});

describe('what happens in the buffer', () => {
  it('counts the moles of each form as the acid turns the base into it', () => {
    const { tap, text } = setup();
    expect(text('[data-forms]')).toContain('0,05 mól');
    tap(ACID);
    expect(text('[data-forms]')).toContain('CH₃COOH, sýran0,06 mól');
    expect(text('[data-forms]')).toContain('CH₃COO⁻, basinn0,04 mól');
    expect(text('[data-spent]')).toBeNull();
  });

  it('says which form is used up, and takes the buffer off the capacity curve', () => {
    const { container, tap, text } = setup();
    expect(container.querySelector('[data-capacity-now]')).not.toBeNull();
    tap(ACID5);
    expect(text('[data-spent]')).toContain('Basinn er búinn.');
    expect(container.querySelector('[data-capacity-now]')).toBeNull();
    tap('Endurstilla');
    tap(BASE5);
    expect(text('[data-spent]')).toContain('Sýran er búin.');
  });

  it('says in words how much the height of the curve is', () => {
    const { container, tap } = setup();
    // 2,303 · 0,1 · ¼ · 0,1 · 1000 = 5,8 mmól at pKa, less once the pH has moved off it.
    expect(container.textContent).toContain('Nú þarf um 5,8 mmól.');
    tap(ACID);
    expect(container.textContent).toContain('Nú þarf um 5,5 mmól.');
  });
});

describe('the drawings', () => {
  it('are drawn at the width they are given, with 12 px text', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(260);
    const { container } = setup();
    const drawings = [...container.querySelectorAll('svg[role="img"]')];
    expect(drawings).toHaveLength(2);
    for (const svg of drawings) {
      expect(svg.getAttribute('viewBox')).toMatch(/^0 0 260 /);
      for (const text of svg.querySelectorAll('text')) {
        expect(text.getAttribute('font-size')).toBe('12');
      }
    }
  });

  it('say aloud what they show', () => {
    const { ui, tap } = setup();
    tap(ACID);
    expect(ui.getByRole('img', { name: /pH-kvarði/ }).getAttribute('aria-label')).toBe(
      'pH-kvarði. Stuðpúðinn: úr 4,74 í 4,56. Hreint vatn: úr 7,00 í 2,00.'
    );
    expect(ui.getByRole('img', { name: /Stuðpúðageta/ }).getAttribute('aria-label')).toContain(
      'Stuðpúðinn er við pH 4,56: 5,5 mmól.'
    );
  });
});
