// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { CatalystEffectDemo } from '../components/CatalystEffectDemo';
import { ConcentrationTimeGraph } from '../components/ConcentrationTimeGraph';
import { Level1 } from '../components/Level1';
import { INSET_SPAN, MaxwellBoltzmann } from '../components/MaxwellBoltzmann';

/**
 * jsdom has no ResizeObserver, and Stig 1's collision demo sizes itself with one. A no-op is
 * enough: the drawings then keep their default size, which is all these tests read.
 */
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

/**
 * The energy diagram drew energy from 0 to 80 kJ/mol above a reactant level of 50, while its
 * own "Ea (án hvata)" slider runs to 100. Any Ea above 30 put the uncatalysed peak off the top
 * of the drawing — including Level 1's default of 40, where the peak sits at 90.
 */
function peaks(container: HTMLElement): number[] {
  // The transition-state markers: the only circles in the drawing.
  return Array.from(container.querySelectorAll('svg circle')).map((c) =>
    Number(c.getAttribute('cy'))
  );
}

function plotTop(container: HTMLElement): number {
  // The y axis is the first vertical line from the top of the plot to the x axis.
  const axis = Array.from(container.querySelectorAll('svg line')).find(
    (l) => l.getAttribute('x1') === l.getAttribute('x2') && l.getAttribute('stroke') === '#6b7280'
  )!;
  return Math.min(Number(axis.getAttribute('y1')), Number(axis.getAttribute('y2')));
}

describe('CatalystEffectDemo', () => {
  it.each([30, 40, 60, 80, 100])('keeps both peaks inside the plot at Ea = %i kJ/mol', (ea) => {
    const { container, unmount } = render(
      <CatalystEffectDemo
        baseActivationEnergy={ea}
        catalyzedActivationEnergy={Math.max(10, ea - 25)}
      />
    );
    const top = plotTop(container);
    for (const cy of peaks(container)) expect(cy).toBeGreaterThanOrEqual(top);
    unmount();
  });

  it('labels the animation toggle with what pressing it will do', () => {
    // It read "Kyrrt" while still and "Sýna hreyfingu" while already moving — backwards.
    const { container, unmount } = render(<CatalystEffectDemo />);
    const ui = within(container);
    const toggle = ui.getByRole('button', { name: 'Sýna hreyfingu' });
    expect(container.querySelector('path.animate-pulse')).toBeNull();
    fireEvent.click(toggle);
    expect(container.querySelector('path.animate-pulse')).not.toBeNull();
    expect(ui.getByRole('button', { name: 'Stöðva hreyfingu' })).toBe(toggle);
    fireEvent.click(toggle);
    expect(container.querySelector('path.animate-pulse')).toBeNull();
    unmount();
  });

  it('has one slider, the catalysed Ea, and it has an accessible name', () => {
    // Mobile-pass decision 80 (b): the demo copied Stig 1's temperature and Ea on mount and
    // then ran sliders of its own, so the screen had two temperature sliders that disagreed.
    const { container, unmount } = render(<CatalystEffectDemo />);
    const ui = within(container);
    expect(ui.getAllByRole('slider')).toHaveLength(1);
    expect(ui.getByRole('slider', { name: /Ea \(með hvata\)/ })).toBeTruthy();
    unmount();
  });

  it('follows the temperature and the Ea it is given', () => {
    const { container, rerender, unmount } = render(
      <CatalystEffectDemo temperature={300} baseActivationEnergy={60} />
    );
    const text = () => container.textContent ?? '';
    expect(text()).toContain('Ea = 60 kJ/mól');
    expect(text()).toContain('Hitastigið (300 K) og Ea án hvata (60 kJ/mól)');
    const cold = /Hvörf hraðar um(.*?)×/.exec(text())?.[1];

    rerender(<CatalystEffectDemo temperature={450} baseActivationEnergy={70} />);
    expect(text()).toContain('Ea = 70 kJ/mól');
    expect(text()).toContain('Hitastigið (450 K) og Ea án hvata (70 kJ/mól)');
    // A catalyst buys less at a higher temperature, so the factor has to move.
    expect(/Hvörf hraðar um(.*?)×/.exec(text())?.[1]).not.toBe(cold);
    unmount();
  });

  it('names its share for collisions, which the energy panel names for molecules', () => {
    // e^(−Ea/RT) here, the integral above Ea there: different numbers at the same settings,
    // so they may not share a name (decision 80).
    const cat = render(<CatalystEffectDemo temperature={350} baseActivationEnergy={40} />);
    expect(cat.container.textContent).toMatch(/% árekstra hafa næga orku/);
    expect(cat.container.textContent).not.toMatch(/% sameinda/);
    cat.unmount();
    const mb = render(<MaxwellBoltzmann temperature={350} activationEnergy={40} />);
    expect(mb.container.textContent).toMatch(/% sameinda með E ≥ Ea/);
    expect(mb.container.textContent).not.toMatch(/árekstra/);
    mb.unmount();
  });

  it('keeps the catalysed Ea below the uncatalysed one when the Ea it follows is lowered', () => {
    // The "með hvata" slider's thumb is capped at Ea − 5, but everything else read the value it
    // held before the cap moved. Set it to 55, then lower the uncatalysed Ea to 30, and the
    // demo said Ea' = 55 above Ea = 30, "Hvati lækkar Ea um -25 kJ/mol", and a speed-up below
    // one: a catalyst that slows the reaction, beside a slider thumb sitting at 25.
    const { container, rerender, unmount } = render(
      <CatalystEffectDemo baseActivationEnergy={60} catalyzedActivationEnergy={35} />
    );
    const cat = container.querySelector<HTMLInputElement>('input[type=range]')!;
    fireEvent.change(cat, { target: { value: '55' } });
    rerender(<CatalystEffectDemo baseActivationEnergy={30} catalyzedActivationEnergy={35} />);

    const text = container.textContent ?? '';
    const shown = Number(/Ea' = (\d+) kJ\/mól/.exec(text)?.[1]);
    expect(shown).toBe(Number(cat.value));
    expect(shown).toBeLessThan(30);
    expect(text).toMatch(/Hvati lækkar Ea um 5 kJ\/mól/);
    expect(text).not.toMatch(/lækkar Ea um -/);
    unmount();
  });
});

describe('Stig 1, one pair of sliders', () => {
  it('moves the energy panel and the catalyst demo together', () => {
    const { container, unmount } = render(<Level1 onComplete={() => {}} onBack={() => {}} />);
    const ui = within(container);
    // Past the teaching page, if the level opens on one.
    const start = ui.queryByRole('button', { name: 'Byrja' });
    if (start) fireEvent.click(start);

    expect(ui.getAllByRole('slider', { name: /Hitastig/ })).toHaveLength(1);
    fireEvent.change(ui.getByRole('slider', { name: /Hitastig/ }), { target: { value: '420' } });
    fireEvent.change(ui.getByRole('slider', { name: /Virkjunarorka/ }), {
      target: { value: '60' },
    });
    const text = container.textContent ?? '';
    expect(text).toContain('Hitastigið (420 K) og Ea án hvata (60 kJ/mól)');
    expect(text).toContain('Ea = 60 kJ/mól');
    unmount();
  });
});

/**
 * The energy panel's inset (mobile-pass decision 80 (b)). At real scale the curve at Ea is
 * between a twenty-fifth and 10⁻¹⁶ of the peak, so the shading above Ea cannot be seen; the
 * inset draws the tail with its height magnified by a power of ten, and says so.
 */
describe('MaxwellBoltzmann, the magnified tail', () => {
  const SETTINGS: [number, number][] = [];
  for (let temperature = 250; temperature <= 500; temperature += 50) {
    for (let ea = 20; ea <= 80; ea += 10) SETTINGS.push([temperature, ea]);
  }

  const numbers = (d: string) => d.replace(/[MLZ]/g, ' ').trim().split(/\s+/).map(Number);

  it.each(SETTINGS)('at %i K and Ea = %i the tail fills the inset and stays inside', (T, ea) => {
    const { container, unmount } = render(
      <MaxwellBoltzmann temperature={T} activationEnergy={ea} />
    );
    const inset = container.querySelector('[data-tail-inset]')!;
    expect(inset).not.toBeNull();
    const frame = inset.querySelector('rect')!;
    const top = Number(frame.getAttribute('y'));
    const left = Number(frame.getAttribute('x'));
    const bottom = top + Number(frame.getAttribute('height'));
    const right = left + Number(frame.getAttribute('width'));
    const curve = numbers(inset.querySelector('path[fill="none"]')!.getAttribute('d')!);
    const ys = curve.filter((_, i) => i % 2 === 1);
    const xs = curve.filter((_, i) => i % 2 === 0);
    for (const y of ys) {
      expect(y).toBeGreaterThanOrEqual(top);
      expect(y).toBeLessThanOrEqual(bottom + 1e-6);
    }
    expect(Math.min(...xs)).toBeCloseTo(left, 6);
    expect(Math.max(...xs)).toBeCloseTo(right, 6);
    // Tall enough to see: one more power of ten would not fit, so the curve at Ea stands at
    // more than a tenth of the largest height the frame allows.
    expect(bottom - ys[0]).toBeGreaterThan(0.092 * (bottom - top));
    // The frame's left edge is the Ea line, and the frame is inside the drawing.
    const eaLine = Array.from(container.querySelectorAll('svg line')).find(
      (l) => l.getAttribute('stroke') === '#dc2626'
    )!;
    expect(left).toBeCloseTo(Number(eaLine.getAttribute('x1')), 6);
    expect(right).toBeLessThanOrEqual(320);
    unmount();
  });

  it('says on screen that the inset is magnified, by the power it is drawn at', () => {
    const { container, unmount } = render(
      <MaxwellBoltzmann temperature={350} activationEnergy={40} />
    );
    const power = Number(container.querySelector('[data-tail-inset]')!.getAttribute('data-power'));
    expect(power).toBeGreaterThanOrEqual(4);
    const label = `10${[...String(power)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')}`;
    expect(container.querySelector('[data-tail-inset] text')!.textContent).toBe(`× ${label}`);
    const note = container.querySelector('[data-tail-note]')!.textContent ?? '';
    expect(note).toContain(`Hæð hans er stækkuð ${label}-falt`);
    expect(note).toContain(`frá Ea að Ea + ${INSET_SPAN} kJ/mól`);
    expect(container.querySelector('svg')!.getAttribute('aria-label')).toContain(
      `stækkaða ${label}-falt`
    );
    unmount();
  });

  it('needs less magnification when it is hotter or the barrier is lower', () => {
    const power = (T: number, ea: number) => {
      const { container, unmount } = render(
        <MaxwellBoltzmann temperature={T} activationEnergy={ea} />
      );
      const value = Number(
        container.querySelector('[data-tail-inset]')!.getAttribute('data-power')
      );
      unmount();
      return value;
    };
    expect(power(500, 40)).toBeLessThan(power(300, 40));
    expect(power(350, 20)).toBeLessThan(power(350, 80));
    // The two ends of Stig 1's sliders: ten times, and 10¹⁵ or more.
    expect(power(500, 20)).toBe(1);
    expect(power(250, 80)).toBeGreaterThanOrEqual(15);
  });

  it('draws the inset from the same curve as the plot, times the power it names', () => {
    // No second calculation: the inset's height at Ea, divided by the magnification, is the
    // main curve's own height at Ea. Ea = 30 falls on one of the main curve's samples, which
    // are 0,6 kJ/mól apart.
    const { container, unmount } = render(
      <MaxwellBoltzmann temperature={500} activationEnergy={30} />
    );
    const svg = container.querySelector('svg')!;
    const inset = svg.querySelector('[data-tail-inset]')!;
    const frame = inset.querySelector('rect')!;
    const insetBottom = Number(frame.getAttribute('y')) + Number(frame.getAttribute('height'));
    const insetAtEa =
      insetBottom - numbers(inset.querySelector('path[fill="none"]')!.getAttribute('d')!)[1];
    const power = Number(inset.getAttribute('data-power'));

    const eaX = Number(frame.getAttribute('x'));
    const main = numbers(
      Array.from(svg.querySelectorAll('path[fill="none"]'))
        .find((path) => !inset.contains(path))!
        .getAttribute('d')!
    );
    const baseline = Math.max(...main.filter((_, i) => i % 2 === 1));
    // The main curve's height at its sample on Ea.
    let nearest = 0;
    for (let i = 0; i < main.length; i += 2) {
      if (Math.abs(main[i] - eaX) < Math.abs(main[nearest] - eaX)) nearest = i;
    }
    const mainAtEa = baseline - main[nearest + 1];
    expect(main[nearest]).toBeCloseTo(eaX, 6);
    expect(power).toBeGreaterThanOrEqual(1);
    expect(insetAtEa / Math.pow(10, power)).toBeCloseTo(mainAtEa, 6);
    unmount();
  });
});

describe('ConcentrationTimeGraph', () => {
  it('gives each slider an accessible name', () => {
    const { container, unmount } = render(<ConcentrationTimeGraph />);
    const ui = within(container);
    for (const name of [/\[A\]₀/, /k \(hraðafasti\)/]) {
      expect(ui.getByRole('slider', { name })).toBeTruthy();
    }
    unmount();
  });
});
