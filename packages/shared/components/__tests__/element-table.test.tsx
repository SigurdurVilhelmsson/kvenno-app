import { useState } from 'react';

import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { elementOf, PERIODIC_TABLE } from '../../data/periodic-table';
import { BlockKey, BLOCK_PAINT, cellOf, ElementTable, stepFrom, TableSteps } from '../ElementTable';

afterEach(cleanup);

const z = (symbol: string) => elementOf(symbol).z;

describe('where the cells stand', () => {
  it('gives every element a cell of its own, in 18 columns and nine rows', () => {
    const at = PERIODIC_TABLE.map(cellOf);
    expect(new Set(at.map(({ row, column }) => `${row}:${column}`)).size).toBe(118);
    for (const { row, column } of at) {
      expect(row).toBeGreaterThanOrEqual(1);
      expect(row).toBeLessThanOrEqual(9);
      expect(column).toBeGreaterThanOrEqual(1);
      expect(column).toBeLessThanOrEqual(18);
    }
  });

  it('steps sideways by one electron and up and down in the column', () => {
    expect(stepFrom(z('Ba'), 'after')).toBe(z('La'));
    expect(stepFrom(z('Yb'), 'after')).toBe(z('Lu'));
    expect(stepFrom(z('Lu'), 'before')).toBe(z('Yb'));
    expect(stepFrom(z('Na'), 'after')).toBe(z('Mg'));
    expect(stepFrom(z('Be'), 'down')).toBe(z('Mg'));
    expect(stepFrom(z('B'), 'up')).toBeNull();
    expect(stepFrom(z('Lr'), 'down')).toBe(z('La'));
    expect(stepFrom(1, 'before')).toBeNull();
    expect(stepFrom(118, 'after')).toBeNull();
  });
});

function Pickable({ start = null }: { start?: number | null }) {
  const [picked, setPicked] = useState<number | null>(start);
  return (
    <>
      <ElementTable label="Tafla" picked={picked} onPick={setPicked} />
      <TableSteps z={picked} onPick={setPicked} />
    </>
  );
}

describe('ElementTable', () => {
  it('is one group of 118 named radio buttons where a cell can be picked', () => {
    const { container } = render(<Pickable />);
    const ui = within(container);
    expect(ui.getByRole('radiogroup', { name: 'Tafla' })).toBeTruthy();
    expect(ui.getAllByRole('radio')).toHaveLength(118);
    const neodymium = ui.getByRole('radio', { name: 'Neódýmíum (Nd), sætistala 60' });
    fireEvent.click(neodymium);
    expect(neodymium.getAttribute('aria-checked')).toBe('true');
    expect(container.querySelectorAll('[aria-checked="true"]')).toHaveLength(1);
    // One tab stop: the cell picked, or vetni before the first pick.
    expect([...container.querySelectorAll('[role="radio"][tabindex="0"]')]).toEqual([neodymium]);
  });

  it('moves the pick and the focus with the arrow keys', () => {
    const { container } = render(<Pickable start={z('Ba')} />);
    const cell = (at: number) => container.querySelector(`[data-z="${at}"]`) as HTMLElement;
    fireEvent.keyDown(cell(56), { key: 'ArrowRight' });
    expect(cell(57).getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(cell(57));
    fireEvent.keyDown(cell(57), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(cell(89));
    // At the edge the pick stays.
    fireEvent.keyDown(cell(89), { key: 'ArrowDown' });
    expect(cell(89).getAttribute('aria-checked')).toBe('true');
  });

  it('is a picture with its label where nothing can be picked, and paints and rings cells', () => {
    const { container } = render(
      <ElementTable label="Leiðin að Zr" painted={(at) => at > 36 && at <= 40} asked={40} />
    );
    const table = within(container).getByRole('img', { name: 'Leiðin að Zr' });
    expect(table.querySelectorAll('button')).toHaveLength(0);
    const cell = (at: number) => table.querySelector(`[data-z="${at}"]`)!.className;
    expect(cell(37)).toContain(BLOCK_PAINT.s.split(' ')[0]);
    expect(cell(39)).toContain(BLOCK_PAINT.d.split(' ')[0]);
    expect(cell(41)).not.toContain(BLOCK_PAINT.d.split(' ')[0]);
    expect(cell(40)).toContain('ring-warm-800');
  });
});

describe('TableSteps', () => {
  it('goes to vetni from no pick, and keeps an arrow at the edge focusable but idle', () => {
    const onPick = vi.fn();
    const { container, rerender } = render(<TableSteps z={null} onPick={onPick} />);
    const arrow = (name: string) => within(container).getByRole('button', { name });
    fireEvent.click(arrow('Niður í lotukerfinu'));
    expect(onPick).toHaveBeenLastCalledWith(1);
    onPick.mockClear();
    rerender(<TableSteps z={1} onPick={onPick} />);
    expect(arrow('Frumefnið á undan').getAttribute('aria-disabled')).toBe('true');
    expect((arrow('Frumefnið á undan') as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(arrow('Frumefnið á undan'));
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.click(arrow('Frumefnið á eftir'));
    expect(onPick).toHaveBeenLastCalledWith(2);
  });
});

describe('BlockKey', () => {
  it('names the blocks shown and leaves the others without a colour', () => {
    const { container } = render(
      <BlockKey shown={(b) => b === 'd'} text={(b) => `${b}!`} unshown="ófundið" />
    );
    const box = (b: string) => container.querySelector(`[data-block-key="${b}"]`)!;
    expect(box('d').textContent).toBe('dd!');
    expect(box('f').textContent).toBe('fófundið');
    expect(box('f').className).not.toContain(BLOCK_PAINT.f.split(' ')[0]);
  });
});
