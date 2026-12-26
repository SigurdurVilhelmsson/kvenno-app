// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { AngleDiagram } from '../components/AngleDiagram';
import { molecules } from '../data/molecules';

/**
 * The drawing Stig 2 shows with a molecule's angle: every atom and every lone pair the
 * molecule has, and the angle the level grades.
 */

afterEach(cleanup);

describe('the drawn bond angle', () => {
  it.each(molecules.map((m) => [m.formula, m] as const))('is that of %s', (_formula, molecule) => {
    const { container } = render(<AngleDiagram molecule={molecule} />);
    const svg = container.querySelector('svg[role="img"]') as SVGSVGElement;
    expect(svg.querySelectorAll('[data-bond]')).toHaveLength(molecule.bondingPairs);
    // Two dots for each lone pair.
    expect(svg.querySelectorAll('[data-lone-pair]')).toHaveLength(2 * molecule.lonePairs);
    const words = Array.from(svg.querySelectorAll('text')).map((t) => t.textContent);
    expect(words).toContain(molecule.centralAtom);
    const angles = words.filter((word) => word?.endsWith('°'));
    expect(angles.join(' og ')).toBe(molecule.bondAngle);
    expect(svg.querySelectorAll('[data-angle-arc]')).toHaveLength(angles.length);
  });
});
