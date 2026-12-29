// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import {
  ArrowLegend,
  MoleculeDrawing,
  MomentSum,
  SummedMolecule,
  scaleOf,
} from '../components/DipoleViews';
import { FLAT_CROSS, WATER_SITES } from '../data/kanna';
import {
  CO2,
  H2O,
  LONG_BOND,
  SHORT_BOND,
  SKAUTUN_ITEMS,
  answerOf,
  drawingLabel,
  NONPOLAR,
  sumLabel,
  type SkautunItem,
} from '../data/skautun';
import { bondMoments } from '../utils/dipoles';

/**
 * The drawings of Kanna and of Skautuð eða óskautuð?: a molecule as a textbook draws it, its
 * bond moments as arrows on the bonds, and the arrows laid end to end. The arrows are the answer
 * to a question, so a drawing has none unless it is asked for them.
 *
 * Queries are scoped to each container (vitest retries, and there is no RTL auto-cleanup).
 */

afterEach(cleanup);

const byId = (id: string) => SKAUTUN_ITEMS.find((m) => m.id === id) as SkautunItem;

const draw = (molecule: SkautunItem, arrows = false) =>
  render(
    <MoleculeDrawing molecule={molecule} label={drawingLabel(molecule, arrows)} arrows={arrows} />
  ).container;

const numbers = (value: string | null) => (value ?? '').split(/[ ,]+/).map(Number);

/** Length of an arrow: its shaft and head lie on one line, so tail to tip. */
function arrowLength(arrow: Element): number {
  const line = arrow.querySelector('line') as SVGLineElement;
  const [tipX, tipY] = numbers(arrow.querySelector('polygon')!.getAttribute('points'));
  return Math.hypot(tipX - Number(line.getAttribute('x1')), tipY - Number(line.getAttribute('y1')));
}

/** Where an arrow points: from its tail to its tip. */
function arrowDirection(arrow: Element): [number, number] {
  const line = arrow.querySelector('line') as SVGLineElement;
  const [tipX, tipY] = numbers(arrow.querySelector('polygon')!.getAttribute('points'));
  return [tipX - Number(line.getAttribute('x1')), tipY - Number(line.getAttribute('y1'))];
}

describe('a molecule', () => {
  it.each(SKAUTUN_ITEMS.map((m) => [m.formula, m] as const))(
    '%s is drawn with every atom, and no arrow',
    (_formula, molecule) => {
      const container = draw(molecule);
      const svg = container.querySelector('svg') as SVGSVGElement;
      expect(svg.getAttribute('role')).toBe('img');
      expect(svg.getAttribute('aria-label')).toBe(drawingLabel(molecule, false));
      const symbols = Array.from(svg.querySelectorAll('text')).map((t) => t.textContent);
      expect(symbols).toEqual([molecule.central, ...molecule.outer]);
      expect(svg.querySelectorAll('[data-bond]')).toHaveLength(molecule.outer.length);
      expect(svg.querySelector('[data-moment]')).toBeNull();
      // A box with a size: an empty or broken viewBox would draw nothing.
      const [, , width, height] = numbers(svg.getAttribute('viewBox'));
      expect(width).toBeGreaterThan(40);
      expect(height).toBeGreaterThan(20);
      expect(svg.getAttribute('viewBox')).not.toMatch(/NaN|Infinity/);
    }
  );

  it('sets no two atoms on one spot', () => {
    for (const molecule of [...SKAUTUN_ITEMS, CO2, H2O]) {
      const container = draw(molecule);
      const spots = Array.from(container.querySelectorAll('text')).map(
        (t) => `${t.getAttribute('x')},${t.getAttribute('y')}`
      );
      expect(new Set(spots).size).toBe(spots.length);
      cleanup();
    }
  });

  it('shows depth as a textbook does: a wedge toward the reader, dashes away', () => {
    const methane = draw(byId('ch4'));
    expect(methane.querySelectorAll('polygon[data-bond="front"]')).toHaveLength(1);
    const back = methane.querySelectorAll('line[data-bond="back"]');
    expect(back).toHaveLength(1);
    expect(back[0].getAttribute('stroke-dasharray')).toBeTruthy();
    expect(methane.querySelectorAll('[data-bond="plane"]')).toHaveLength(2);
    cleanup();
    // A flat molecule has neither.
    const flat = draw(byId('bf3'));
    expect(flat.querySelectorAll('[data-bond="plane"]')).toHaveLength(3);
    expect(flat.querySelector('[data-bond="front"], [data-bond="back"]')).toBeNull();
  });

  it("draws koldíoxíð's two double bonds as two lines each", () => {
    const container = draw(CO2);
    const doubles = container.querySelectorAll('[data-bond="double"]');
    expect(doubles).toHaveLength(2);
    for (const double of Array.from(doubles))
      expect(double.querySelectorAll('line')).toHaveLength(2);
    cleanup();
    // Water's are single.
    expect(draw(H2O).querySelector('[data-bond="double"]')).toBeNull();
  });

  it("draws the central atom's lone pairs as two dots each", () => {
    expect(draw(H2O).querySelectorAll('[data-lone-pair]')).toHaveLength(4);
    cleanup();
    expect(draw(byId('nh3')).querySelectorAll('[data-lone-pair]')).toHaveLength(2);
    cleanup();
    expect(draw(byId('ch4')).querySelector('[data-lone-pair]')).toBeNull();
  });

  it('refuses corners that do not match its atoms', () => {
    expect(() => render(<MoleculeDrawing molecule={H2O} sites={FLAT_CROSS} label="x" />)).toThrow(
      /corners for its atoms/
    );
  });

  it('marks an angle with its arc and its size', () => {
    const { container } = render(
      <MoleculeDrawing
        molecule={H2O}
        sites={WATER_SITES}
        angle={{ between: [0, 1], label: '104,5°' }}
        label="Vatn"
      />
    );
    expect(container.querySelectorAll('[data-angle-arc]')).toHaveLength(1);
    expect(container.textContent).toContain('104,5°');
  });

  it('lays a formula flat when it is given flat corners: no wedge and no dashes', () => {
    const { container } = render(
      <MoleculeDrawing molecule={byId('ch4')} sites={FLAT_CROSS} label="Metan á blaði" />
    );
    expect(container.querySelectorAll('[data-bond="plane"]')).toHaveLength(4);
    expect(container.querySelector('[data-bond="front"], [data-bond="back"]')).toBeNull();
  });
});

describe('the bond moments on the bonds', () => {
  it('are drawn only when asked for, one for each polar bond', () => {
    for (const molecule of [...SKAUTUN_ITEMS, CO2, H2O]) {
      expect(draw(molecule, false).querySelector('[data-moment]')).toBeNull();
      cleanup();
      const polarBonds = bondMoments(molecule).filter((m) => m.toward !== null).length;
      expect(polarBonds).toBe(molecule.outer.length);
      expect(draw(molecule, true).querySelectorAll('[data-moment]')).toHaveLength(polarBonds);
      cleanup();
    }
  });

  it('tell a screen reader what they show', () => {
    const svg = draw(byId('h2s'), true).querySelector('svg') as SVGSVGElement;
    expect(svg.getAttribute('aria-label')).toBe(drawingLabel(byId('h2s'), true));
    expect(svg.getAttribute('aria-label')).toContain('tvískautsvægi tengisins vísar að S');
  });

  it('point at the more electronegative atom: outward to F, inward to S', () => {
    // BF₃: each arrow runs from the boron toward its fluorine, so it points away from the centre
    // (the centre is the origin of the drawing).
    const outward = draw(byId('bf3'), true);
    for (const arrow of Array.from(outward.querySelectorAll('[data-moment]'))) {
      const line = arrow.querySelector('line') as SVGLineElement;
      const tail = Math.hypot(Number(line.getAttribute('x1')), Number(line.getAttribute('y1')));
      const [tipX, tipY] = numbers(arrow.querySelector('polygon')!.getAttribute('points'));
      expect(Math.hypot(tipX, tipY)).toBeGreaterThan(tail);
    }
    cleanup();
    // H₂S: sulfur in the middle pulls harder, so each arrow points in.
    const inward = draw(byId('h2s'), true);
    for (const arrow of Array.from(inward.querySelectorAll('[data-moment]'))) {
      const line = arrow.querySelector('line') as SVGLineElement;
      const tail = Math.hypot(Number(line.getAttribute('x1')), Number(line.getAttribute('y1')));
      const [tipX, tipY] = numbers(arrow.querySelector('polygon')!.getAttribute('points'));
      expect(Math.hypot(tipX, tipY)).toBeLessThan(tail);
    }
  });

  it('are longer where the difference is larger, within one drawing', () => {
    // Klórmetan: C–Cl 0,5 against C–H 0,4, both in the page for the first two bonds.
    const container = draw(byId('ch3cl'), true);
    const arrows = Array.from(container.querySelectorAll('[data-moment]'));
    const moments = bondMoments(byId('ch3cl'));
    expect(moments[0].size).toBeGreaterThan(moments[1].size);
    expect(arrowLength(arrows[0])).toBeGreaterThan(arrowLength(arrows[1]));
  });

  it("keep the book's short and long arrow on one scale", () => {
    const shared = scaleOf(SHORT_BOND, LONG_BOND);
    const length = (molecule: SkautunItem) => {
      const { container } = render(
        <MoleculeDrawing molecule={molecule} label="x" arrows scale={shared} />
      );
      const size = arrowLength(container.querySelector('[data-moment]') as Element);
      cleanup();
      return size;
    };
    // C–H 0,4 and B–F 2,0: five times as long.
    expect(length(LONG_BOND as SkautunItem) / length(SHORT_BOND as SkautunItem)).toBeCloseTo(5, 1);
  });

  it('have no scale to divide by when no bond is polar', () => {
    const h2 = { ...SHORT_BOND, central: 'H', outer: ['H'], ends: ['H', 'H'] as [string, string] };
    expect(scaleOf(h2)).toBe(0);
    const { container } = render(<MoleculeDrawing molecule={h2} label="H₂" arrows />);
    expect(container.querySelector('[data-moment]')).toBeNull();
    expect(container.querySelector('svg')?.getAttribute('viewBox')).not.toMatch(/NaN/);
  });
});

describe('the arrows laid end to end', () => {
  const sum = (molecule: SkautunItem) =>
    render(<MomentSum molecule={molecule} label={sumLabel(molecule)} />).container;

  it.each(SKAUTUN_ITEMS.filter((m) => m.outer.length > 1).map((m) => [m.formula, m] as const))(
    '%s: close on themselves when óskautuð, and leave a sum when skautuð',
    (_formula, molecule) => {
      const svg = sum(molecule).querySelector('svg') as SVGSVGElement;
      const polar = answerOf(molecule) !== NONPOLAR;
      expect(svg.getAttribute('data-sum')).toBe(polar ? 'arrow' : 'zero');
      expect(svg.getAttribute('aria-label')).toBe(sumLabel(molecule));
      // One arrow for each bond, and one more for the sum where there is one.
      const arrows = svg.querySelectorAll('polygon');
      expect(arrows).toHaveLength(molecule.outer.length + (polar ? 1 : 0));
      expect(svg.getAttribute('viewBox')).not.toMatch(/NaN|Infinity/);
    }
  );

  it('draw nothing for one bond: there is nothing to add', () => {
    expect(sum(byId('hf')).querySelector('svg')).toBeNull();
  });

  it("point the sum at the molecule's negative end", () => {
    // Klórmetan is drawn with its chlorine up, and the sum points up (y grows down the screen).
    const chloro = sum(byId('ch3cl'));
    const groups = Array.from(chloro.querySelectorAll('svg > g'));
    const [x, y] = arrowDirection(groups[groups.length - 1]);
    expect(y).toBeLessThan(0);
    expect(Math.abs(x)).toBeLessThan(Math.abs(y) / 10);
    cleanup();
    // Water's oxygen is at the top of its drawing, and its sum points up too.
    const water = sum(H2O);
    const waterGroups = Array.from(water.querySelectorAll('svg > g'));
    expect(arrowDirection(waterGroups[waterGroups.length - 1])[1]).toBeLessThan(0);
  });

  it('step two opposite arrows aside, so koldíoxíð shows both', () => {
    const container = sum(CO2);
    const lines = Array.from(container.querySelectorAll('line'));
    expect(lines).toHaveLength(2);
    // Not on top of each other: the two shafts differ in y (the molecule lies along x).
    expect(lines[0].getAttribute('y1')).not.toBe(lines[1].getAttribute('y1'));
    expect(container.querySelector('svg')?.getAttribute('data-sum')).toBe('zero');
  });
});

describe('a molecule with its sum and what the sum says', () => {
  it('names the molecule and its verdict in words, not by colour', () => {
    const { container } = render(
      <>
        <SummedMolecule molecule={CO2} />
        <SummedMolecule molecule={H2O} />
      </>
    );
    const co2 = container.querySelector('[data-summed="co2"]') as HTMLElement;
    const h2o = container.querySelector('[data-summed="h2o"]') as HTMLElement;
    expect(co2.textContent).toContain('Summan er núll: óskautuð.');
    expect(h2o.textContent).toContain('Summan vísar að O: skautuð.');
    expect(co2.querySelectorAll('[data-moment]')).toHaveLength(2);
    expect(co2.querySelector('[data-sum="zero"]')).not.toBeNull();
    expect(h2o.querySelector('[data-sum="arrow"]')).not.toBeNull();
  });

  it('has a legend that names each arrow, the sum only where one is drawn', () => {
    const both = render(<ArrowLegend sum />).container;
    expect(both.textContent).toContain('tvískautsvægi tengis');
    expect(both.textContent).toContain('summa');
    cleanup();
    const one = render(<ArrowLegend sum={false} />).container;
    expect(one.textContent).toContain('tvískautsvægi tengis');
    expect(one.textContent).not.toContain('summa');
  });
});
