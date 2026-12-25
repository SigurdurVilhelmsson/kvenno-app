// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CollisionDemo } from '../components/CollisionDemo';
import { COLLISION_SCALE_NOTE } from '../utils/collision-scale';

/**
 * Árekstrarhermun run for a minute at a time, through the real component and the real
 * simulation: only the canvas and the frame clock are stood in for, since jsdom has neither.
 *
 * Siggi's ruling, 2026-12-25: a few reactions a minute show at the setting Stig 1 starts on
 * (350 K, 40 kJ/mól), more when it is hotter and fewer with a higher Ea. Until then a student
 * could watch for a minute and see none.
 *
 * The runs draw their chance from a seeded generator, so the test gives the same counts every
 * time.
 */

const FRAMES_PER_MINUTE = 60 * 60;
/** The demo's width in Stig 1 on a laptop. */
const LAPTOP_WIDTH = 360;

const noop = () => undefined;
/** Everything the simulation draws with, doing nothing. */
const drawing = new Proxy<Record<string, unknown>>(
  {
    createRadialGradient: () => ({ addColorStop: noop }),
    createLinearGradient: () => ({ addColorStop: noop }),
    measureText: () => ({ width: 10 }),
  },
  { get: (target, key: string) => (key in target ? target[key] : noop) }
);

/** Mulberry32: a small seeded generator, uniform on 0 to 1. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let queue: FrameRequestCallback[] = [];

beforeEach(() => {
  queue = [];
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => queue.push(callback));
  vi.stubGlobal('cancelAnimationFrame', () => {
    queue = [];
  });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(drawing as never);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(LAPTOP_WIDTH);
  vi.spyOn(Math, 'random').mockImplementation(seeded(20261225));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const frames = (count: number) =>
  act(() => {
    for (let i = 0; i < count; i++) {
      const due = queue;
      queue = [];
      due.forEach((callback) => callback(i));
    }
  });

const reactions = (container: HTMLElement) =>
  Number(/Hvörf: (\d+)/.exec(container.textContent ?? '')![1]);

const RUNS = 8;

/** The mean count of `Hvörf` after a minute at a setting. */
function perMinute(temperature: number, activationEnergy: number): number {
  let sum = 0;
  for (let i = 0; i < RUNS; i++) {
    const view = render(
      <CollisionDemo temperature={temperature} activationEnergy={activationEnergy} />
    );
    frames(FRAMES_PER_MINUTE);
    sum += reactions(view.container);
    view.unmount();
  }
  return sum / RUNS;
}

describe('Árekstrarhermun shows the reactions it is about', () => {
  it('shows a few a minute where Stig 1 starts, and not all of them', () => {
    const start = perMinute(350, 40);
    expect(start).toBeGreaterThanOrEqual(3);
    expect(start).toBeLessThanOrEqual(8);
  }, 30_000);

  it('shows more when it is hotter and fewer when it is colder', () => {
    const [cold, start, hot] = [250, 350, 500].map((T) => perMinute(T, 40));
    expect(cold).toBeLessThan(start - 1);
    expect(hot).toBeGreaterThan(start + 1);
  }, 30_000);

  it('shows fewer with a higher Ea, and some of them at the highest when it is hot', () => {
    const [low, start, high] = [20, 40, 60].map((Ea) => perMinute(350, Ea));
    expect(low).toBeGreaterThan(start + 1);
    expect(high).toBeLessThan(start - 1);
    expect(perMinute(500, 80)).toBeGreaterThan(0);
  }, 30_000);

  it('goes on reacting after the first half minute', () => {
    // Each reaction used to cool the rest, so fewer came in the minute after the first 30 s
    // than in those 30 s.
    let first = 0;
    let after = 0;
    for (let i = 0; i < RUNS; i++) {
      const view = render(<CollisionDemo temperature={350} activationEnergy={40} />);
      frames(FRAMES_PER_MINUTE / 2);
      const early = reactions(view.container);
      frames(FRAMES_PER_MINUTE);
      first += early;
      after += reactions(view.container) - early;
      view.unmount();
    }
    expect(after).toBeGreaterThan(first);
  }, 30_000);

  it('starts over when either slider moves, so every setting is seen from the same start', () => {
    const view = render(<CollisionDemo temperature={500} activationEnergy={20} />);
    frames(FRAMES_PER_MINUTE);
    expect(reactions(view.container)).toBeGreaterThan(5);
    view.rerender(<CollisionDemo temperature={500} activationEnergy={80} />);
    expect(reactions(view.container)).toBe(0);

    view.rerender(<CollisionDemo temperature={500} activationEnergy={20} />);
    frames(FRAMES_PER_MINUTE);
    expect(reactions(view.container)).toBeGreaterThan(5);
    view.rerender(<CollisionDemo temperature={490} activationEnergy={20} />);
    expect(reactions(view.container)).toBe(0);
  }, 30_000);

  it('says that its scale is not the true one, with the captions held back too', () => {
    const { container } = render(<CollisionDemo captions={false} />);
    expect(container.textContent).toContain(COLLISION_SCALE_NOTE);
  });
});
