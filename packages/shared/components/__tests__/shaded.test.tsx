import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import {
  Ball,
  Beaker,
  SmallMolecule,
  Stick,
  Tube,
  Unknown,
  ball,
  ballCss,
  darker,
  lighter,
  liquid,
  metal,
  mix,
  token,
} from '../Shaded';

afterEach(cleanup);

/** The id a paint points at. */
const target = (paint: string) => /^url\(#([^)]+)\)/.exec(paint)?.[1] ?? '';

describe('the paints of the shaded drawings (docs/drawing-style.md)', () => {
  it('keeps the flat colour behind the gradient, for a drawing whose gradient is missing', () => {
    expect(ball('#0d9488')).toBe('url(#kv-ball-0d9488) #0d9488');
    expect(liquid('#A9D8E7')).toBe('url(#kv-liquid-a9d8e7) #A9D8E7');
  });

  it('makes each gradient once per page, however many drawings ask for it', () => {
    for (let i = 0; i < 5; i++) ball('#123456');
    expect(document.querySelectorAll('#kv-ball-123456')).toHaveLength(1);
    expect(document.querySelectorAll('#kvenno-shades')).toHaveLength(1);
  });

  it('points every paint at a gradient that is on the page, out of sight and unannounced', () => {
    for (const paint of [ball('#ff0000'), token('#ff0000'), metal('#8a9299', 'across')]) {
      expect(document.getElementById(target(paint)), paint).not.toBeNull();
    }
    const holder = document.getElementById('kvenno-shades')!;
    expect(holder.getAttribute('aria-hidden')).toBe('true');
    expect(holder.getAttribute('width')).toBe('0');
    // A browser paints nothing with a gradient inside `display: none`.
    expect(holder.style.display).not.toBe('none');
  });

  it('leaves alone what is not a hex colour', () => {
    expect(ball('currentColor')).toBe('currentColor');
    expect(token('none')).toBe('none');
    expect(ballCss('transparent')).toBe('transparent');
    expect(mix('rgb(1, 2, 3)', '#ffffff', 0.5)).toBe('rgb(1, 2, 3)');
  });

  it('mixes towards light and dark', () => {
    expect(lighter('#000000', 0.5)).toBe('#808080');
    expect(lighter('#0f0', 1)).toBe('#ffffff');
    expect(darker('#ffffff', 1)).toBe('#16242e');
  });
});

describe('the shared pieces', () => {
  it('draws the liquid only where there is some', () => {
    const { container } = render(
      <svg>
        <Beaker x={10} y={10} width={80} height={90} />
        <Beaker x={110} y={10} width={80} height={90} level={50} />
        <Tube x={210} y={10} width={20} height={90} level={50} />
      </svg>
    );
    expect(container.querySelectorAll('[data-liquid]')).toHaveLength(2);
  });

  it('draws a molecule with an atom for every atom in its formula', () => {
    const atoms = { H2O2: 4, CO2: 3, NH3: 4, CH4: 5, H2: 2 } as const;
    for (const [name, count] of Object.entries(atoms)) {
      const { container, unmount } = render(
        <svg>
          <SmallMolecule name={name as keyof typeof atoms} />
        </svg>
      );
      expect(container.querySelectorAll('circle'), name).toHaveLength(count);
      unmount();
    }
  });

  it('counts a stick as one line, its light being a path', () => {
    const { container } = render(
      <svg>
        <Stick x1={0} y1={0} x2={30} y2={0} color="#4b5563" width={4} />
      </svg>
    );
    expect(container.querySelectorAll('line')).toHaveLength(1);
    expect(container.querySelectorAll('[data-shine]')).toHaveLength(1);
  });

  it('lights a ball that carries a symbol more weakly', () => {
    const { container } = render(
      <svg>
        <Ball r={10} color="#dc2626" />
        <Ball r={10} color="#dc2626" text="+" textColor="#ffffff" />
        <Unknown x={50} y={50} size={30} />
      </svg>
    );
    const [plain, signed] = container.querySelectorAll('circle');
    expect(plain.getAttribute('fill')).toContain('kv-ball-');
    expect(signed.getAttribute('fill')).toContain('kv-token-');
    expect(container.querySelector('[data-unknown]')?.textContent).toBe('?');
  });
});
