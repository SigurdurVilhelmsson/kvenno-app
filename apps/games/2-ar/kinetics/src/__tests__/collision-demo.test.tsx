// @vitest-environment jsdom
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ParticleSimulationProps } from '@shared/components';

import { CollisionDemo } from '../components/CollisionDemo';
import { simulationEnergy } from '../utils/collision-scale';

/**
 * Árekstrarhermun, the collision demo under Stig 1's questions.
 *
 * Until 2026-12-24 it could not show what its caption says. Its particles started over
 * about once a second, since the demo renders for its collision rate and each render
 * handed the simulation a new list of particles; and a reaction made two particles vanish
 * with no AB in their place, since the simulation never read a reaction's products. The
 * simulation's own half is held by `packages/shared/components/__tests__/
 * particle-simulation.test.tsx`. This file holds the demo's: what it hands over, and that
 * `Hvörf` is the product on screen. How often it reacts is `collision-scale.test.tsx`.
 */

/**
 * jsdom has no ResizeObserver, and the demo sizes itself with one. A no-op is enough: the
 * demo then keeps the width it starts with.
 */
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

const handed: ParticleSimulationProps[] = [];

vi.mock('@shared/components', async (original) => {
  const actual = await original<typeof import('@shared/components')>();
  return {
    ...actual,
    ParticleSimulation: (props: ParticleSimulationProps) => {
      handed.push(props);
      return <div data-testid="simulation" />;
    },
  };
});

const latest = () => handed[handed.length - 1];

beforeEach(() => {
  handed.length = 0;
});

afterEach(() => {
  vi.useRealTimers();
});

describe('CollisionDemo', () => {
  it('poses fifteen of each reactant and the reaction A + B → AB', () => {
    render(<CollisionDemo temperature={350} activationEnergy={40} />);
    expect(latest().particles).toEqual([
      { typeId: 'A', count: 15 },
      { typeId: 'B', count: 15 },
    ]);
    expect(latest().reactions).toHaveLength(1);
    expect(latest().reactions?.[0]).toMatchObject({
      reactants: ['A', 'B'],
      products: ['AB'],
      // Not the 40 on the slider: the simulation has an energy scale of its own.
      activationEnergy: simulationEnergy(40),
    });
    // The product has a type to be drawn as, or the simulation leaves it out.
    expect(latest().particleTypes.map((t) => t.id)).toContain('AB');
  });

  it('counts Hvörf as the product on screen', () => {
    const view = render(<CollisionDemo />);
    expect(view.container.textContent).toContain('Hvörf: 0');

    act(() => latest().onParticleCountChange?.({ A: 13, B: 13, AB: 2 }));
    expect(view.container.textContent).toContain('Hvörf: 2');

    // The simulation started over (a new temperature, a new size): the product is gone,
    // and the count goes with it.
    act(() => latest().onParticleCountChange?.({ A: 15, B: 15 }));
    expect(view.container.textContent).toContain('Hvörf: 0');
  });

  it('renders again for its collision rate without changing what it poses', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-24T12:00:00Z'));
    const view = render(<CollisionDemo />);
    const before = handed.length;
    const posed = JSON.stringify(latest().particles);

    vi.setSystemTime(new Date('2026-12-24T12:00:01.100Z'));
    act(() => latest().onCollisionCount?.(24));
    expect(handed.length).toBeGreaterThan(before);
    expect(view.container.textContent).toMatch(/Árekstrar á sekúndu:\s*2\d/);
    expect(JSON.stringify(latest().particles)).toBe(posed);
    // The same callbacks, so the frame loop is not torn down for a count either.
    expect(latest().onParticleCountChange).toBe(handed[before - 1].onParticleCountChange);
    expect(latest().onCollisionCount).toBe(handed[before - 1].onCollisionCount);
  });
});
