// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Powers, powersText } from '../Practice/Powers';
import { Verdict } from '../Practice/StepParts';

afterEach(cleanup);

describe('Powers', () => {
  it('raises the exponent and leaves no caret on the page', () => {
    const { container } = render(<Powers text="Hlutfall = 10^(0,20) = 1,585." />);
    expect(container.querySelector('sup')?.textContent).toBe('0,20');
    expect(container.textContent).toBe('Hlutfall = 10 í veldinu 0,20 = 1,585.');
    expect(container.querySelector('.sr-only')?.textContent).toBe(' í veldinu ');
  });

  it('takes several powers, a formula as the exponent and a sentence without one', () => {
    const text = 'Hlutfall = 10^(7,40 − 7,20) = 10^(0,20).';
    const { container, rerender } = render(<Powers text={text} />);
    expect([...container.querySelectorAll('sup')].map((s) => s.textContent)).toEqual([
      '7,40 − 7,20',
      '0,20',
    ]);
    expect(container.textContent).toBe(powersText(text));
    rerender(<Powers text="pH = pKa" />);
    expect(container.querySelector('sup')).toBeNull();
    expect(container.textContent).toBe('pH = pKa');
  });
});

describe('Verdict', () => {
  it('names the step it is about above the panel, when it is given one', () => {
    const { container, rerender } = render(
      <Verdict right reason="" caption="Svar þitt við skrefi 1:" />
    );
    const group = container.querySelector('[role="group"]')!;
    expect(group.textContent).toMatch(/^Svar þitt við skrefi 1:/);
    rerender(<Verdict right reason="" />);
    expect(container.textContent).not.toContain('Svar þitt');
  });
});
