import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { StillParticles } from '../ParticleBeaker/StillParticles';
import {
  Ball,
  Beaker,
  CardPicture,
  ConicalFlask,
  Crystal,
  GasBox,
  GlassMark,
  LightBulb,
  PouringPicture,
  Scattered,
  SmallMolecule,
  Stick,
  Thermometer,
  Tube,
  Unknown,
  ball,
  ballCss,
  darker,
  flaskHalf,
  haze,
  isMoleculeName,
  lighter,
  liquid,
  metal,
  mix,
  moleculeAtoms,
  moleculeBox,
  paper,
  scatter,
  shine,
  token,
  tokenCss,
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

  it('shades paper little and spreads a haze to nothing at its edge', () => {
    const stops = (paint: string) => [
      ...document.getElementById(target(paint))!.querySelectorAll('stop'),
    ];
    // Print on the paper is read against its middle colour, so the edges stay near it.
    expect(stops(paper('#fbe6b3')).map((stop) => stop.getAttribute('stop-color'))).toContain(
      '#fbe6b3'
    );
    const cloud = stops(haze('#2563eb'));
    expect(cloud.at(-1)?.getAttribute('stop-opacity')).toBe('0');
    // No flat colour behind it: a haze without its gradient would be a solid disc.
    expect(haze('#2563eb')).toMatch(/ none$/);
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

  it('says which molecules it can draw, with their atoms and their size', () => {
    expect(isMoleculeName('CH3COOH')).toBe(true);
    expect(isMoleculeName('C60')).toBe(false);
    expect([...moleculeAtoms('CH3COOH')].sort().join('')).toBe('CCHHHHOO');
    const box = moleculeBox('CH3COOH');
    const small = moleculeBox('H2');
    expect(box.width).toBeGreaterThan(small.width);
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

describe('a molecule that lies any way round', () => {
  it('moves its atoms and not its light, so every ball is still lit from the upper left', () => {
    const { container } = render(
      <svg>
        <SmallMolecule name="H2O" turn={90} />
      </svg>
    );
    for (const el of container.querySelectorAll('g')) {
      expect(el.getAttribute('transform') ?? '').not.toContain('rotate');
    }
    // Upright, both hydrogens are under the oxygen; a quarter turn puts them on its left.
    const [h1, h2, o] = [...container.querySelectorAll('circle')].map((c) =>
      Number(c.getAttribute('cx'))
    );
    expect(h1).toBeLessThan(o);
    expect(h2).toBeLessThan(o);
  });
});

describe('particles in a picture that stands still', () => {
  const box = { left: 0, right: 100, top: 0, bottom: 60 };

  it('lie in the same places every time, inside the room given', () => {
    const places = scatter(20, box, 3);
    expect(scatter(20, box, 3)).toEqual(places);
    expect(places).toHaveLength(20);
    for (const { x, y } of places) {
      expect(x >= box.left && x <= box.right && y >= box.top && y <= box.bottom).toBe(true);
    }
  });

  it('stay where they are when more come, so only the count changes', () => {
    expect(scatter(12, box, 3).slice(0, 5)).toEqual(scatter(5, box, 3));
  });

  it('keep to a room that is not a box: the slope of a conical flask', () => {
    const flask = { cx: 50, y: 0, width: 80, height: 100 };
    const inside = (x: number, y: number) => Math.abs(x - 50) <= flaskHalf(flask, y) - 4;
    const places = scatter(25, { left: 10, right: 90, top: 40, bottom: 95, inside }, 5);
    expect(places).toHaveLength(25);
    for (const { x, y } of places) expect(inside(x, y), `${x}, ${y}`).toBe(true);
  });

  it('are drawn once for each one counted, named by kind', () => {
    const room = () => box;
    const { container } = render(
      <svg>
        <Scattered
          groups={[
            { kind: 'Cu²⁺', count: 6, color: '#2563eb', r: 4 },
            { kind: 'SO₄²⁻', count: 9, color: '#f1efec', edge: '#94a3b8', r: 5 },
          ]}
          room={room}
        />
        <StillParticles groups={[{ kind: 'H3O', count: 3, flagged: true }]} room={room} />
      </svg>
    );
    expect(container.querySelectorAll('[data-particle="Cu²⁺"]')).toHaveLength(6);
    expect(container.querySelectorAll('[data-particle="SO₄²⁻"]')).toHaveLength(9);
    const flagged = container.querySelectorAll('[data-particle="H3O"]');
    expect(flagged).toHaveLength(3);
    expect(flagged[0].querySelector('[stroke-dasharray]')).not.toBeNull();
  });

  // Lausnir's part 2 goes from one pair of glasses to the next in place: thirty particles in a
  // full glass, then thirty in a half full one, which were drawn above the water.
  it('lays scattered particles out again when their room or colour changes, the count the same', () => {
    const glass = (top: number, color: string) => (
      <svg>
        <Scattered
          groups={[{ kind: 'eind', count: 12, color, r: 2 }]}
          room={() => ({ left: 0, right: 60, top, bottom: 100 })}
        />
      </svg>
    );
    const { container, rerender } = render(glass(10, '#1d4ed8'));
    const heights = () =>
      [...container.querySelectorAll('[data-particle] circle')].map((c) =>
        Number(c.getAttribute('cy'))
      );
    expect(Math.min(...heights())).toBeLessThan(60);
    const before = container.innerHTML;
    rerender(glass(60, '#1d4ed8'));
    expect(Math.min(...heights())).toBeGreaterThanOrEqual(58);
    rerender(glass(10, '#16a34a'));
    expect(container.innerHTML).not.toBe(before);
  });
});

describe('the frame of a picture on an introduction card', () => {
  it('says what it shows to a screen reader once, and its words are the page’s own', () => {
    const { container } = render(
      <CardPicture
        width={100}
        height={50}
        label="Tvö glös. Hvað er í hinu síðara er það sem spurt er um."
        columns={[
          { at: 25, name: 'Í byrjun', value: '32' },
          { at: 75, name: 'Eftir 6 klst.', value: '?', asked: true },
        ]}
        notes={[{ x: 50, y: 10, text: '+ vatn' }]}
        keys={[{ color: '#dc2626', name: 'H₂O₂' }]}
      >
        <Unknown x={75} y={25} size={20} />
      </CardPicture>
    );
    expect(container.querySelectorAll('[role="img"]')).toHaveLength(1);
    // The names stand under the drawing as text, and are not read a second time.
    expect(container.querySelector('figcaption')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('svg')?.textContent).toBe('?');
    expect(container.querySelector('figure')?.textContent).toContain('Eftir 6 klst.');
    expect(container.querySelector('[data-picture-key]')?.textContent).toBe('H₂O₂');
  });

  it('keeps a poured beaker shut until the prediction is in', () => {
    const picture = (revealed: boolean) => (
      <PouringPicture
        label="Tvær lausnir í eitt bikarglas."
        from={[
          { name: 'KI', particles: [{ kind: 'I⁻', count: 4, color: '#a855f7', r: 5 }] },
          { name: 'Pb(NO₃)₂', particles: [{ kind: 'Pb²⁺', count: 2, color: '#64748b', r: 5 }] },
        ]}
        into={{
          name: 'Saman',
          particles: [{ kind: 'K⁺', count: 4, color: '#22c55e', r: 5 }],
          solid: { count: 2, color: '#eab308' },
        }}
        solidAsked
        revealed={revealed}
        keys={[]}
      />
    );
    const { container, rerender } = render(picture(false));
    expect(container.querySelector('[data-unknown]')).not.toBeNull();
    expect(container.querySelector('[data-crystal]')).toBeNull();
    expect(container.querySelector('[data-particle="K⁺"]')).toBeNull();
    rerender(picture(true));
    expect(container.querySelector('[data-unknown]')).toBeNull();
    expect(container.querySelectorAll('[data-crystal]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-particle="K⁺"]')).toHaveLength(4);
  });
});

describe('the shared tools', () => {
  it('raises the thermometer’s column with the reading, and never past its scale', () => {
    const top = (share: number) => {
      const { container, unmount } = render(
        <svg>
          <Thermometer x={20} y={0} foot={100} width={8} share={share} />
        </svg>
      );
      const y = Number(container.querySelector('[data-column]')?.getAttribute('y'));
      unmount();
      return y;
    };
    expect(top(0.2)).toBeGreaterThan(top(0.8));
    expect(top(1.7)).toBe(top(1));
    expect(top(-1)).toBe(top(0));
  });

  it('ends the thermometer’s column where a drawing with its own scale says', () => {
    const { container } = render(
      <svg>
        <Thermometer x={20} y={0} foot={100} width={8} columnTop={37} />
      </svg>
    );
    expect(container.querySelector('[data-column]')?.getAttribute('y')).toBe('37');
  });

  it('draws a bulb nobody has seen as a question mark, not as an unlit bulb', () => {
    const { container } = render(
      <svg>
        <LightBulb x={20} y={20} r={10} light="unknown" />
        <LightBulb x={60} y={20} r={10} light="off" />
        <LightBulb x={100} y={20} r={10} light="bright" />
      </svg>
    );
    const [unknown, off, bright] = container.querySelectorAll('[data-bulb-drawn]');
    expect(unknown.querySelector('[data-unknown]')).not.toBeNull();
    expect(off.querySelector('[data-unknown]')).toBeNull();
    // Light round a lamp is the one thing that may shine (docs/drawing-style.md).
    expect(bright.innerHTML).toContain('kv-shine-');
    expect(off.innerHTML).not.toContain('kv-shine-');
  });

  it('tells a clouded glass from a clear one by more than its colour', () => {
    const { container } = render(
      <>
        <GlassMark state="empty" />
        <GlassMark state="clear" />
        <GlassMark state="cloudy" />
      </>
    );
    const grains = (state: string) =>
      container.querySelectorAll(`[data-glass="${state}"] circle`).length;
    expect([grains('empty'), grains('clear')]).toEqual([0, 0]);
    expect(grains('cloudy')).toBeGreaterThan(3);
    expect(container.querySelector('[data-glass="empty"] [stroke-dasharray]')).not.toBeNull();
  });

  it('draws a conical flask with and without liquid, a crystal and a box of gas', () => {
    const { container } = render(
      <svg>
        <ConicalFlask cx={50} y={0} width={80} height={100} />
        <ConicalFlask cx={150} y={0} width={80} height={100} level={60} />
        <Crystal x={250} y={50} size={20} color="#f5f5f4" />
        <GasBox x={300} y={0} width={80} height={60} />
      </svg>
    );
    expect(container.querySelectorAll('[data-liquid]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-crystal]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-box]')).toHaveLength(1);
  });

  it('gives a sign on a dot in HTML the same weaker light as one in a drawing', () => {
    expect(tokenCss('#dc2626')).toContain('radial-gradient');
    expect(tokenCss('#dc2626')).not.toBe(ballCss('#dc2626'));
    expect(shine('#fbbf24')).toContain('kv-shine-fbbf24');
  });
});
