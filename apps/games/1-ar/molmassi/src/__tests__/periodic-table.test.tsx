// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';

import { PeriodicTable } from '../components/PeriodicTable';

/**
 * The element detail panel's close button was a bare `×`, so a screen reader
 * announced it as "times" (or "multiplication sign"). The modal's own close
 * button already carried `Loka lotukerfinu`.
 */

afterEach(cleanup);

describe('periodic table detail panel', () => {
  it('has a close button with an Icelandic name', () => {
    const onClose = vi.fn();
    const { container } = render(<PeriodicTable onClose={onClose} />);
    const ui = within(container);

    fireEvent.click(ui.getAllByRole('button', { name: /Súrefni|^8\s*O/ })[0]);
    const close = ui.getByRole('button', { name: 'Loka nánari upplýsingum' });

    fireEvent.click(close);
    expect(ui.queryByRole('button', { name: 'Loka nánari upplýsingum' })).toBeNull();
    // Closing the panel is not closing the table.
    expect(onClose).not.toHaveBeenCalled();
  });
});

/**
 * The legend's words, ruled 2026-10-02 (decisions items 21 and 35): post-transition metals are
 * `tregir málmar`, not the coined `P-málmar`, and the plain-nonmetal swatch reads
 * `Aðrir málmleysingjar`, because the halogens and noble gases beside it are málmleysingjar too.
 */
describe('periodic table legend', () => {
  it('names the categories as ruled', () => {
    const { container } = render(<PeriodicTable onClose={() => {}} />);
    const text = container.textContent ?? '';
    expect(text).toContain('Tregir málmar');
    expect(text).toContain('Aðrir málmleysingjar');
    expect(text).not.toMatch(/P-málm/);
  });
});

/** Found by pressing every control (clarity review, 2026-12-26). */
describe('the controls above the table', () => {
  const cell = (container: HTMLElement, symbol: string) =>
    within(container)
      .getAllByRole('button')
      .find((b) => [...b.querySelectorAll('span')].some((s) => s.textContent === symbol))!;

  it('search in the table too: what it does not find is dimmed', () => {
    // It filtered the list alone, so in the table, which opens first, typing did nothing.
    const { container } = render(<PeriodicTable onClose={() => {}} />);
    const ui = within(container);
    fireEvent.change(ui.getByRole('textbox'), { target: { value: 'járn' } });
    expect(cell(container, 'Fe').className).not.toContain('opacity-25');
    expect(cell(container, 'O').className).toContain('opacity-25');

    // An atomic number finds its own element, not every number that holds the digit.
    fireEvent.change(ui.getByRole('textbox'), { target: { value: '8' } });
    expect(cell(container, 'O').className).not.toContain('opacity-25');
    expect(cell(container, 'Ar').className).toContain('opacity-25');

    fireEvent.change(ui.getByRole('textbox'), { target: { value: 'qq' } });
    expect(ui.getByText(/Ekkert frumefni/)).toBeTruthy();
  });

  it('name both ways of showing the mass, and say which is on', () => {
    // One button read `Nákvæmt`: what is shown now, or what a press would show?
    const { container } = render(<PeriodicTable onClose={() => {}} />);
    const ui = within(container);
    const rounded = ui.getByRole('button', { name: 'Námundaður massi' });
    expect(rounded.getAttribute('aria-pressed')).toBe('false');
    expect(cell(container, 'Cl').textContent).toContain('35,4');
    fireEvent.click(rounded);
    expect(rounded.getAttribute('aria-pressed')).toBe('true');
    // 35,5 and not 35, as the hint in part 1 says: 35 puts HCl half a gram off.
    expect(cell(container, 'Cl').textContent).toContain('≈35,5');
  });

  it("say what the ring round a compound's elements means", () => {
    const { container } = render(
      <PeriodicTable onClose={() => {}} highlightElements={['H', 'O']} highlightLabel="H₂O" />
    );
    expect(container.textContent).toContain('Dökkur rammi er um frumefnin í H₂O.');
    expect(cell(container, 'O').className).toContain('ring-warm-900');
    expect(cell(container, 'N').className).not.toContain('ring-warm-900');
  });
});
