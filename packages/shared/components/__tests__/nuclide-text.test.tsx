// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { NuclideText, Unbroken } from '../Practice';

afterEach(cleanup);

const nuclides = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-nuclide]')].map((one) => one.textContent);

describe('NuclideText', () => {
  it('finds the nuclides and particles and changes no character', () => {
    const text = 'Hér er ²³⁸₉₂U → ²³⁴₉₀Th + ⁴₂He, og ⁰₋₁e að auki.';
    const { container } = render(<NuclideText text={text} />);
    expect(container.textContent).toBe(text);
    expect(nuclides(container)).toEqual(['²³⁸₉₂U', '²³⁴₉₀Th', '⁴₂He', '⁰₋₁e']);
  });

  it('leaves formulas, charges and powers alone', () => {
    for (const text of ['Fe³⁺ + SO₄²⁻', '10²³ L', 'Hg₂²⁺', '1s² 2s²']) {
      const { container } = render(<NuclideText text={text} />);
      expect(container.innerHTML).toBe(text);
    }
  });

  it('keeps the name of a nuclide on one line, and no other name', () => {
    const { container } = render(<NuclideText text="Af úrani-238 verður þóríum-234." />);
    const kept = [...container.querySelectorAll('span')].map((one) => one.textContent);
    expect(kept).toEqual(['úrani-238', 'þóríum-234']);
    const organic = render(<NuclideText text="própan-2-ól og 2-metýlbútan" />);
    expect(organic.container.innerHTML).toBe('própan-2-ól og 2-metýlbútan');
  });

  it('works inside the braces of a sentence', () => {
    const { container } = render(<Unbroken text="Kjarninn {¹⁴₆C} sundrast." />);
    expect(nuclides(container)).toEqual(['¹⁴₆C']);
    expect(container.textContent).toBe('Kjarninn ¹⁴₆C sundrast.');
  });
});
