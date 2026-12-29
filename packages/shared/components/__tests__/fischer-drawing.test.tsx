// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CARBONYL, fischerMolecule, type Fischer } from '../../engine/fischer';
import { parseSmiles } from '../../engine/molecule';
import { FischerView, fischerInWords, LineView } from '../LineDrawing';

afterEach(cleanup);

const DRAWING: Fischer = {
  top: 'CHO',
  bottom: 'CH₂OH',
  crossings: [
    { left: 'OH', right: 'H' },
    { left: 'H', right: 'OH' },
  ],
};
const ATOMS = fischerMolecule(DRAWING);

describe('a Fischer drawing', () => {
  it('is one image with its label where nothing is pressed', () => {
    const { container } = render(<FischerView drawing={DRAWING} label="sykra" />);
    const image = within(container).getByRole('img', { name: 'sykra' });
    expect(image).toBeTruthy();
    expect(within(container).queryAllByRole('button')).toHaveLength(0);
  });

  it('writes a group on the left so that its bond meets the right atom', () => {
    const { container } = render(<FischerView drawing={DRAWING} label="sykra" />);
    expect(container.textContent).toContain('HO');
    expect(container.textContent).toContain('OH');
  });

  it('makes a button of every carbon, the ones at the ends too, and hands it to the caller', () => {
    const onTap = vi.fn();
    const { container } = render(<FischerView drawing={DRAWING} label="sykra" onTap={onTap} />);
    const buttons = within(container).getAllByRole('button');
    for (const button of buttons) fireEvent.click(button);
    expect(onTap.mock.calls.map(([id]) => id).sort()).toEqual(
      [ATOMS.top, ATOMS.bottom, ...ATOMS.crossings].sort()
    );
  });

  it('draws a ketone inside the chain, and reads it out as one', () => {
    const ketose: Fischer = {
      top: 'CH₂OH',
      bottom: 'CH₂OH',
      crossings: [CARBONYL, { left: 'H', right: 'OH' }],
    };
    const { container } = render(<FischerView drawing={ketose} label="sykra" />);
    const [aldose] = [render(<FischerView drawing={DRAWING} label="sykra" />).container];
    // The double bond is two lines, and the chain's own line and one crossing are the rest.
    expect(container.querySelectorAll('line')).toHaveLength(4);
    expect(aldose.querySelectorAll('line')).toHaveLength(3);
    expect(fischerInWords(ketose)).toContain('Kross 1: C=O.');
  });

  it('numbers its carbons from the top where asked', () => {
    const numbers = (numbered: boolean) => {
      const { container } = render(
        <FischerView drawing={DRAWING} label="sykra" numbered={numbered} />
      );
      return container.textContent!.replace(/[^0-9]/g, '');
    };
    expect(numbers(false)).toBe('');
    expect(numbers(true)).toBe('1234');
  });

  it('is smaller where it stands beside something', () => {
    const height = (compact: boolean) => {
      const { container } = render(
        <FischerView drawing={DRAWING} label="sykra" compact={compact} />
      );
      return parseFloat(container.querySelector<HTMLElement>('[data-fischer]')!.style.height);
    };
    expect(height(true)).toBeLessThan(height(false));
  });

  it('makes no button of an end that holds no carbon', () => {
    const { container } = render(
      <FischerView
        drawing={{ top: 'OH', bottom: 'CH₃', crossings: [{ left: 'H', right: 'CHO' }] }}
        label="sameind"
        onTap={() => {}}
      />
    );
    expect(within(container).queryByRole('button', { name: /^OH/ })).toBeNull();
  });

  it('says which carbons are marked, and stars the ones that are settled', () => {
    const [first, second] = ATOMS.crossings;
    const { container, rerender } = render(
      <FischerView drawing={DRAWING} label="sykra" onTap={() => {}} marked={new Set([first])} />
    );
    const pressed = container.querySelectorAll('[aria-pressed="true"]');
    expect([...pressed].map((each) => each.getAttribute('data-atom'))).toEqual([String(first)]);
    rerender(<FischerView drawing={DRAWING} label="sykra" starred={new Set([first, second])} />);
    expect(container.textContent!.match(/\*/g)).toHaveLength(2);
  });

  it('is read aloud from the top down', () => {
    const words = fischerInWords(DRAWING);
    expect(words.indexOf('CHO')).toBeLessThan(words.indexOf('CH₂OH'));
  });
});

describe('a star in a line drawing', () => {
  it('stands on the carbon it is given and nowhere else', () => {
    const { container } = render(
      <LineView mol={parseSmiles('CCC(Cl)C')} label="2-klórbútan" starred={new Set([2])} />
    );
    expect(container.textContent!.match(/\*/g)).toHaveLength(1);
  });
});
