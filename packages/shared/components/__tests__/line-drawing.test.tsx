// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { parseSmiles } from '../../engine/molecule';
import { BOND, HYDROGEN_MARGIN, layoutMolecule, MARGIN } from '../../engine/moleculeLayout';
import { LineView } from '../LineDrawing';

/**
 * The line drawing: a picture, a drawing whose every carbon is a button, or one where only
 * the carbons a numbering may start from are. What it shows is in the layout's own tests;
 * these hold what a finger and a screen reader meet.
 */

afterEach(cleanup);

const BRANCHED = parseSmiles('CC(C)CC');
const atoms = () => [...document.querySelectorAll<HTMLElement>('[data-atom]')];
const buttons = () => [...document.querySelectorAll<HTMLButtonElement>('button[data-atom]')];
const lines = () => document.querySelectorAll('svg line').length;

/**
 * The drawing's size as its style gives it, in pixels. jsdom prints a length to six significant
 * digits, so a size is compared to a hundredth of a pixel and never as text.
 */
const expectSize = ({ width, height }: { width: number; height: number }) => {
  const { style } = screen.getByRole('img');
  expect(style.width).toMatch(/^[\d.]+px$/);
  expect(style.height).toMatch(/^[\d.]+px$/);
  expect(parseFloat(style.width)).toBeCloseTo(width, 2);
  expect(parseFloat(style.height)).toBeCloseTo(height, 2);
};

describe('as a picture', () => {
  it('is one image with its label, and nothing in it can be pressed', () => {
    render(<LineView mol={BRANCHED} label="Fimm kolefni" />);
    const picture = screen.getByRole('img', { name: 'Fimm kolefni' });
    expect(picture.hasAttribute('data-line-drawing')).toBe(true);
    expect(atoms()).toHaveLength(5);
    expect(buttons()).toHaveLength(0);
    // The lines are decoration to a screen reader: the label says what is drawn.
    expect(document.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('is as large as its layout, so nothing is clipped or scaled', () => {
    render(<LineView mol={BRANCHED} label="x" />);
    expectSize(layoutMolecule(BRANCHED, BOND, MARGIN));
  });

  it('is smaller when compact', () => {
    render(<LineView mol={BRANCHED} label="x" compact />);
    const full = layoutMolecule(BRANCHED, BOND, MARGIN);
    expect(parseFloat(screen.getByRole('img').style.width)).toBeLessThan(full.width);
  });

  it('writes the numbers on the carbons that have one', () => {
    const numbers = new Map([
      [0, 1],
      [1, 2],
      [3, 3],
      [4, 4],
    ]);
    render(<LineView mol={BRANCHED} label="x" parent={[0, 1, 3, 4]} numbers={numbers} />);
    expect(atoms().map((each) => each.textContent)).toEqual(['1', '2', '', '3', '4']);
  });

  it('draws a double bond as two lines, a triple bond as three and benzene with its ring', () => {
    render(<LineView mol={parseSmiles('CC=CC')} label="x" />);
    expect(lines()).toBe(4);
    cleanup();
    render(<LineView mol={parseSmiles('CC#CC')} label="x" />);
    expect(lines()).toBe(5);
    cleanup();
    render(<LineView mol={parseSmiles('Cc1ccccc1')} label="x" />);
    expect(lines()).toBe(7);
    expect(document.querySelectorAll('svg circle')).toHaveLength(1);
  });
});

describe('with every carbon a button', () => {
  it('is a group, and names each carbon by its place and its neighbours', () => {
    render(<LineView mol={BRANCHED} label="Merktu keðjuna" onTap={() => {}} />);
    expect(screen.getByRole('group', { name: 'Merktu keðjuna' })).toBeTruthy();
    expect(buttons()).toHaveLength(5);
    expect(buttons().map((each) => each.getAttribute('aria-label'))).toEqual([
      'Kolefni 1 af 5. Tengist kolefni 2.',
      'Kolefni 2 af 5. Tengist kolefnum 1, 3 og 4.',
      'Kolefni 3 af 5. Tengist kolefni 2.',
      'Kolefni 4 af 5. Tengist kolefnum 2 og 5.',
      'Kolefni 5 af 5. Tengist kolefni 4.',
    ]);
  });

  it('hands the carbon pressed to its caller', () => {
    const onTap = vi.fn();
    render(<LineView mol={BRANCHED} label="x" onTap={onTap} />);
    fireEvent.click(buttons()[2]);
    expect(onTap).toHaveBeenCalledTimes(1);
    expect(onTap).toHaveBeenCalledWith(2);
  });

  it('says which carbons are marked', () => {
    render(<LineView mol={BRANCHED} label="x" onTap={() => {}} marked={new Set([0, 1])} />);
    expect(buttons().map((each) => each.getAttribute('aria-pressed'))).toEqual([
      'true',
      'true',
      'false',
      'false',
      'false',
    ]);
  });

  it('gives each carbon a press area a bond wide, so a finger finds it', () => {
    render(<LineView mol={BRANCHED} label="x" onTap={() => {}} />);
    expect(BOND).toBeGreaterThanOrEqual(44);
    for (const each of buttons()) {
      expect(each.style.width).toBe(`${BOND}px`);
      expect(each.style.height).toBe(`${BOND}px`);
    }
    // Two carbons are never closer than a bond, so two areas never overlap.
    const centres = buttons().map((each) => ({
      x: parseFloat(each.style.left) + BOND / 2,
      y: parseFloat(each.style.top) + BOND / 2,
    }));
    for (const [i, a] of centres.entries()) {
      for (const b of centres.slice(i + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(BOND - 0.01);
      }
    }
  });
});

describe('with a choice of carbons', () => {
  it('makes buttons of those alone, and says which is picked', () => {
    const onTap = vi.fn();
    render(
      <LineView
        mol={BRANCHED}
        label="x"
        parent={[0, 1, 3, 4]}
        choose={[0, 4]}
        chosen={[4]}
        onTap={onTap}
      />
    );
    expect(buttons().map((each) => each.getAttribute('data-atom'))).toEqual(['0', '4']);
    expect(buttons().map((each) => each.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    expect(atoms()).toHaveLength(5);
    fireEvent.click(buttons()[0]);
    expect(onTap).toHaveBeenCalledWith(0);
  });

  it('takes the caller`s words where a press changes the molecule, and marks nothing', () => {
    render(
      <LineView
        mol={BRANCHED}
        label="x"
        choose={[0, 1]}
        carbonLabel={(id) => `Kolefni ${id + 1}.`}
        onTap={vi.fn()}
      />
    );
    const button = screen.getByRole('button', { name: 'Kolefni 2.' });
    expect(button.hasAttribute('aria-pressed')).toBe(false);
  });

  it('says a carbon`s number in its name once it has one', () => {
    render(
      <LineView
        mol={BRANCHED}
        label="x"
        parent={[0, 1, 3, 4]}
        choose={[0, 4]}
        chosen={[0]}
        numbers={new Map([[0, 1]])}
        onTap={() => {}}
      />
    );
    expect(buttons()[0].getAttribute('aria-label')).toBe(
      'Kolefni 1 af 5. Tengist kolefni 2. Númer 1.'
    );
  });
});

describe('words on the carbons', () => {
  const carbonLabel = (id: number) => `Kolefni ${id + 1}.`;

  it('stand on them, in orange while they are the student`s and in teal once settled', () => {
    const tags = new Map([[1, 'sp³']]);
    const { rerender } = render(
      <LineView mol={BRANCHED} label="x" tags={tags} onTap={vi.fn()} carbonLabel={carbonLabel} />
    );
    expect(buttons()[1].textContent).toBe('sp³');
    expect(buttons()[1].innerHTML).toContain('border-kvenno-orange');
    expect(buttons()[0].innerHTML).toContain('border-dashed');
    rerender(<LineView mol={BRANCHED} label="x" tags={tags} tagsSettled />);
    expect(buttons()).toHaveLength(0);
    expect(atoms()[1].innerHTML).toContain('border-teal-700');
  });
});

describe('with its hydrogens', () => {
  const ACID = parseSmiles('CC(=O)O');
  const all = (name: string) => document.querySelectorAll(`[${name}]`).length;

  it('keeps the same size with room for them and with them drawn', () => {
    const { rerender } = render(<LineView mol={ACID} label="x" hydrogens="room" />);
    const layout = layoutMolecule(ACID, BOND, HYDROGEN_MARGIN);
    expectSize(layout);
    expect(all('data-hydrogen')).toBe(0);
    expect(document.querySelector('[data-letter="OH"]')).not.toBeNull();
    rerender(<LineView mol={ACID} label="x" hydrogens="drawn" />);
    expectSize(layout);
    // Three on the end and one on the oxygen, whose letters are then the O alone.
    expect(all('data-hydrogen')).toBe(4);
    expect(document.querySelector('[data-letter="OH"]')).toBeNull();
    expect(document.querySelectorAll('[data-letter="O"]')).toHaveLength(2);
  });

  it('colours every line by its bond: one σ in each, and the rest π', () => {
    const kinds = () => [
      document.querySelectorAll('[data-bond="sigma"]').length,
      document.querySelectorAll('[data-bond="pi"]').length,
    ];
    const { rerender } = render(<LineView mol={ACID} label="x" hydrogens="drawn" kinds />);
    expect(kinds()).toEqual([7, 1]);
    rerender(<LineView mol={parseSmiles('CC#CC')} label="x" kinds />);
    expect(kinds()).toEqual([3, 2]);
    rerender(<LineView mol={parseSmiles('CC#CC')} label="x" />);
    expect(kinds()).toEqual([0, 0]);
  });
});
