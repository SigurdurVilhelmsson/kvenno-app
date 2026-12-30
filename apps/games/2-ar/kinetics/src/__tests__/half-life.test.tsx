import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { GRAPH, halvings } from '../components/ConcentrationTimeGraph';
import { HeildunScreen } from '../components/HeildunScreen';
import { halfLife } from '../engine/rate-laws';

/**
 * The half-life at each order, on the teaching page of Heildað hraðalögmál. The graph stood under
 * part 2 until 2026-12-26, and one of its lines once said that t½ at zero order grows as the
 * concentration falls, which is second order's behaviour.
 */
const openPage = () =>
  render(<HeildunScreen part="heildun" onBack={() => {}} onComplete={() => {}} />);
const choose = (order: number) =>
  fireEvent.click(screen.getByRole('button', { name: `${order}. stig` }));
const drag = (name: RegExp, value: number) =>
  fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(value) } });
/** The two times on screen: until a half is left, and from there until a quarter is. */
const times = () =>
  Array.from(document.querySelectorAll('[data-half-lives] strong')).map((time) =>
    Number(time.textContent!.replace(' s', '').replace(',', '.'))
  );
const points = () =>
  Array.from(document.querySelectorAll('[data-halving]')).map((point) =>
    Number(point.getAttribute('data-halving'))
  );

describe('the half-life beside the three curves', () => {
  it('shrinks at zero order, stands still at first and grows at second', () => {
    openPage();
    choose(0);
    expect(times()).toEqual([5, 2.5]);
    choose(1);
    expect(times()).toEqual([6.93, 6.93]);
    choose(2);
    expect(times()).toEqual([10, 20]);
  });

  it('puts the points on the graph where the text says, at every setting', () => {
    openPage();
    for (const order of [0, 1, 2] as const) {
      choose(order);
      for (const a0 of [0.5, 1, 1.5, 2]) {
        for (const k of [0.05, 0.1, 0.15, 0.2]) {
          drag(/Upphafsstyrkur/, a0);
          drag(/Hraðafasti/, k);
          const [first, second] = times();
          const on = points();
          expect(on[0] / first).toBeCloseTo(1, 2);
          expect(first).toBeCloseTo(Number(halfLife(a0, k, order).toPrecision(3)), 6);
          // A point beyond the end of the axis is left out, and the text says so.
          const beyond = halvings(a0, k, order)[1].t > GRAPH.maxT;
          expect(on).toHaveLength(beyond ? 1 : 2);
          expect(document.body.textContent!.includes('utan við grafið')).toBe(beyond);
          if (!beyond) expect((on[1] - on[0]) / second).toBeCloseTo(1, 2);
        }
      }
    }
  });

  it('draws all three curves, the chosen one bold', () => {
    openPage();
    for (const order of [0, 1, 2]) {
      choose(order);
      const curves = Array.from(document.querySelectorAll('path[data-order]'));
      expect(curves).toHaveLength(3);
      const widest = curves.reduce((a, b) =>
        Number(a.getAttribute('stroke-width')) > Number(b.getAttribute('stroke-width')) ? a : b
      );
      expect(widest.getAttribute('data-order')).toBe(String(order));
    }
  });

  it('gives k in the unit of the order', () => {
    openPage();
    for (const [order, unit] of [
      [0, 'M/s'],
      [1, 's⁻¹'],
      [2, 'L/(mól·s)'],
    ] as const) {
      choose(order);
      expect(
        screen.getByRole('slider', { name: /Hraðafasti/ }).getAttribute('aria-valuetext')
      ).toBe(`0,10 ${unit}`);
    }
  });
});
