import { expect, it } from 'vitest';

import { stepFigures } from '../scientific';

it('keeps a fourth figure only where three would round to another answer', () => {
  expect(stepFigures(0.048462, (x) => x + 2.51e-6)).toBe(4);
  expect(stepFigures(1.0488e-5, (s) => s * 233.39)).toBe(4);
  expect(stepFigures(0.01619, (s) => s * 278.1)).toBe(3);
});
