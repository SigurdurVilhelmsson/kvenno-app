// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { BondType, Molecule } from '@shared/types';

import { AnimatedMolecule } from '../AnimatedMolecule';

/**
 * A double bond is two sticks and a triple bond three, and a reader has to be able to count
 * them: in Lífræn nafnagift that count is the answer. Until 2026-12-26 the sticks stood 4 px
 * apart whatever their width, so at the size Lewis-formúlur uses they touched and a double bond was one
 * bar with two streaks of light, which reads as three lines.
 */

afterEach(cleanup);

const pair = (type: BondType): Molecule => ({
  id: type,
  formula: 'C₂',
  name: type,
  atoms: [
    { id: 'a', symbol: 'C', position: { x: -0.6, y: 0 } },
    { id: 'b', symbol: 'C', position: { x: 0.6, y: 0 } },
  ],
  bonds: [{ from: 'a', to: 'b', type }],
});

/** The sticks of the one bond, by height: the middle of each and its width. */
function sticks(type: BondType, size: 'sm' | 'md' | 'lg' | 'xl') {
  const { container } = render(
    <AnimatedMolecule molecule={pair(type)} size={size} animation="none" />
  );
  return [...container.querySelectorAll('g.molecule-bond line')]
    .map((line) => ({
      y: Number(line.getAttribute('y1')),
      width: Number(line.getAttribute('stroke-width')),
    }))
    .sort((a, b) => a.y - b.y);
}

describe('the sticks of a double and a triple bond can be counted', () => {
  const COUNT = { double: 2, triple: 3 } as const;
  for (const type of ['double', 'triple'] as const) {
    it.each(['sm', 'md', 'lg', 'xl'] as const)(`${type}, size %s`, (size) => {
      const drawn = sticks(type, size);
      expect(drawn).toHaveLength(COUNT[type]);
      for (let i = 1; i < drawn.length; i++) {
        const empty = drawn[i].y - drawn[i - 1].y - (drawn[i].width + drawn[i - 1].width) / 2;
        // As much ground as stick, or nearly.
        expect(empty).toBeGreaterThan(drawn[i].width * 0.85);
      }
    });
  }
});
