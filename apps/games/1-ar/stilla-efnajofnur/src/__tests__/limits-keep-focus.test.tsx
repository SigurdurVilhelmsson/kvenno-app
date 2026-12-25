// @vitest-environment jsdom
import { useState } from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { EquationEditor } from '../components/EquationEditor';

afterEach(cleanup);

/**
 * A coefficient runs from 1 to 9. A button that disables itself under the
 * finger drops keyboard focus to the page (seen in Chromium), so at its limit
 * it only says it is off, and pressing it again changes nothing. An answered
 * item still turns every button off.
 */

const mol = (formula: string) => ({ formula, elements: { [formula[0]]: 2 }, coefficient: 1 });

function Editor({ disabled = false }: { disabled?: boolean }) {
  const [left, setLeft] = useState([1]);
  return (
    <EquationEditor
      reactants={[mol('H₂')]}
      products={[mol('O₂')]}
      reactantCoeffs={left}
      productCoeffs={[1]}
      onReactantCoeffChange={(_, v) => setLeft([v])}
      onProductCoeffChange={() => {}}
      disabled={disabled}
    />
  );
}

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const value = () =>
  screen.getByRole('spinbutton', { name: 'Stuðull H₂' }).getAttribute('aria-valuenow');

it('a coefficient at its limit keeps its button and the focus', () => {
  render(<Editor />);
  for (const [name, limit] of [
    ['Hækka stuðul H₂', '9'],
    ['Lækka stuðul H₂', '1'],
  ]) {
    const step = button(name);
    step.focus();
    expect(step.getAttribute('aria-disabled')).toBe('false');
    for (let i = 0; i < 12; i++) fireEvent.click(step);
    expect(value()).toBe(limit);
    expect(step.getAttribute('aria-disabled')).toBe('true');
    expect(step.disabled).toBe(false);
    expect(document.activeElement).toBe(step);
  }
});

it('an answered equation turns every button off', () => {
  render(<Editor disabled />);
  expect(button('Hækka stuðul H₂').disabled).toBe(true);
  expect(button('Lækka stuðul H₂').disabled).toBe(true);
});
