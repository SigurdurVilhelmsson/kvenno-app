// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ParticleSimulation, reactionProducts } from '../ParticleSimulation';
import type { Particle, ParticleType } from '../ParticleSimulation';

/**
 * Two faults of the shared simulation, both found on 2026-12-24 in the collision demo of
 * `2-ar/kinetics`, and neither visible while the other was there:
 *
 * 1. It spawned its particles again whenever it was handed a new `particles` array. A list
 *    written in the JSX is a new array at every render, and the demo renders once a second
 *    for its collision rate, so the particles started over every second.
 * 2. A reaction removed both reactants and put nothing in their place. `products` was
 *    declared on every reaction and never read.
 *
 * jsdom has no canvas, so the frame loop never runs here. The first is held through the
 * spawn itself, which draws three random numbers a particle; the second through the pure
 * function the loop calls.
 */

const TYPES: ParticleType[] = [
  { id: 'A', color: '#f97316', radius: 6, mass: 1, shape: 'circle' },
  { id: 'B', color: '#3b82f6', radius: 6, mass: 1, shape: 'square' },
  { id: 'AB', color: '#22c55e', radius: 8, mass: 2, shape: 'diamond', strokeColor: '#15803d' },
];
const CONTAINER = { width: 300, height: 200 };
const DRAWS_PER_PARTICLE = 3;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ParticleSimulation, when it starts over', () => {
  const mount = (counts: [number, number]) => (
    <ParticleSimulation
      container={CONTAINER}
      particleTypes={TYPES}
      particles={[
        { typeId: 'A', count: counts[0] },
        { typeId: 'B', count: counts[1] },
      ]}
      temperature={300}
    />
  );

  it('spawns once for a list that says the same at every render', () => {
    const random = vi.spyOn(Math, 'random');
    const view = render(mount([15, 15]));
    expect(random).toHaveBeenCalledTimes(30 * DRAWS_PER_PARTICLE);

    // The same list written out again: a new array, as an inline prop is at every render.
    view.rerender(mount([15, 15]));
    view.rerender(mount([15, 15]));
    expect(random).toHaveBeenCalledTimes(30 * DRAWS_PER_PARTICLE);
  });

  it('spawns again when the list says something else', () => {
    const random = vi.spyOn(Math, 'random');
    const view = render(mount([15, 15]));
    view.rerender(mount([10, 15]));
    expect(random).toHaveBeenCalledTimes((30 + 25) * DRAWS_PER_PARTICLE);
  });

  it('reports the particles it spawned', () => {
    const counts = vi.fn();
    render(
      <ParticleSimulation
        container={CONTAINER}
        particleTypes={TYPES}
        particles={[
          { typeId: 'A', count: 15 },
          { typeId: 'B', count: 15 },
        ]}
        onParticleCountChange={counts}
      />
    );
    expect(counts).toHaveBeenLastCalledWith({ A: 15, B: 15 });
  });
});

describe('reactionProducts', () => {
  const typeMap = new Map(TYPES.map((t) => [t.id, t]));
  const particle = (over: Partial<Particle>): Particle => ({
    id: 'p-0',
    typeId: 'A',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 6,
    color: '#f97316',
    mass: 1,
    ...over,
  });
  const ids = () => {
    let n = 0;
    return () => `r-${n++}`;
  };
  const momentum = (ps: Particle[]) => ({
    x: ps.reduce((sum, p) => sum + p.mass * p.vx, 0),
    y: ps.reduce((sum, p) => sum + p.mass * p.vy, 0),
  });

  const a = particle({ id: 'p-1', typeId: 'A', x: 100, y: 50, vx: 3, vy: -1 });
  const b = particle({ id: 'p-2', typeId: 'B', x: 110, y: 58, vx: -1, vy: 2, color: '#3b82f6' });

  it('one product takes the place of the pair', () => {
    const made = reactionProducts(a, b, ['AB'], typeMap, ids());
    expect(made).toHaveLength(1);
    const [ab] = made;
    expect(ab.typeId).toBe('AB');
    expect(ab.id).toBe('r-0');
    // Its type's look, not a reactant's.
    expect(ab).toMatchObject({
      color: '#22c55e',
      strokeColor: '#15803d',
      radius: 8,
      shape: 'diamond',
      mass: 2,
    });
    // At the centre of mass, which for equal masses is halfway.
    expect(ab.x).toBeCloseTo(105);
    expect(ab.y).toBeCloseTo(54);
  });

  it('one product carries the momentum of both reactants', () => {
    const [ab] = reactionProducts(a, b, ['AB'], typeMap, ids());
    expect(momentum([ab]).x).toBeCloseTo(momentum([a, b]).x);
    expect(momentum([ab]).y).toBeCloseTo(momentum([a, b]).y);
    expect(ab.energy).toBeCloseTo(0.5 * ab.mass * (ab.vx * ab.vx + ab.vy * ab.vy));
  });

  it('the centre of mass leans towards the heavier reactant', () => {
    const heavy = particle({ id: 'p-3', typeId: 'AB', x: 0, y: 0, mass: 3 });
    const light = particle({ id: 'p-4', typeId: 'A', x: 8, y: 0, mass: 1 });
    const [made] = reactionProducts(heavy, light, ['AB'], typeMap, ids());
    expect(made.x).toBeCloseTo(2);
  });

  it('a product whose type states no mass has the mass of both reactants', () => {
    const noMass = new Map<string, ParticleType>([['C', { id: 'C', color: '#fff' }]]);
    const [c] = reactionProducts(a, b, ['C'], noMass, ids());
    expect(c.mass).toBe(2);
    expect(c.radius).toBe(4);
    expect(momentum([c]).x).toBeCloseTo(momentum([a, b]).x);
  });

  it('two products each take a reactant’s place and momentum', () => {
    const made = reactionProducts(a, b, ['B', 'A'], typeMap, ids());
    expect(made.map((p) => p.typeId)).toEqual(['B', 'A']);
    expect(made.map((p) => p.id)).toEqual(['r-0', 'r-1']);
    expect(made[0]).toMatchObject({ x: a.x, y: a.y });
    expect(made[1]).toMatchObject({ x: b.x, y: b.y });
    expect(momentum(made).x).toBeCloseTo(momentum([a, b]).x);
    expect(momentum(made).y).toBeCloseTo(momentum([a, b]).y);
  });

  it('leaves out a product of an undeclared type, and reads no third product', () => {
    expect(reactionProducts(a, b, ['X'], typeMap, ids())).toEqual([]);
    expect(reactionProducts(a, b, ['A', 'B', 'AB'], typeMap, ids())).toHaveLength(2);
    expect(reactionProducts(a, b, [], typeMap, ids())).toEqual([]);
  });

  it('gives a product a trail only where trails are drawn', () => {
    expect(reactionProducts(a, b, ['AB'], typeMap, ids())[0].trail).toBeUndefined();
    expect(reactionProducts(a, b, ['AB'], typeMap, ids(), true)[0].trail).toEqual([]);
  });
});
