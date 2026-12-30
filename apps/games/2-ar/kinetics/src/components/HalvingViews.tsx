/**
 * The glasses of Nærmynd: hydrogen peroxide, or a made-up substance, with as many particles as
 * the engine says are left. Every particle has a fixed place and a fixed turn to react, so a time
 * always draws the same picture and going from one time to the next shows which ones went.
 */

import { useEffect } from 'react';

import { Ball, Beaker, SmallMolecule, Unknown } from '@shared/components';
import { useKept } from '@shared/hooks';
import { formatDecimal } from '@shared/utils';

import { PREDICTION } from '../data/naermynd-steps';
import { PARTICLES, firstOrderAt } from '../engine/naermynd';

/**
 * Where the particles are, as shares of the liquid's width and depth, in the order they last:
 * the first is the last to react. Chosen so that the first 16, 8, 4 and 2 are each spread
 * through the glass.
 */
const PLACES = [
  { x: 0.251, y: 0.994, turn: 294 },
  { x: 0.994, y: 0.032, turn: 203 },
  { x: 0.023, y: 0.356, turn: 160 },
  { x: 0.967, y: 0.499, turn: 205 },
  { x: 0.73, y: 0.309, turn: 273 },
  { x: 0.343, y: 0.345, turn: 74 },
  { x: 0.498, y: 0.715, turn: 338 },
  { x: 0.169, y: 0.697, turn: 69 },
  { x: 0.336, y: 0.609, turn: 326 },
  { x: 0.204, y: 0.211, turn: 46 },
  { x: 0.482, y: 0.192, turn: 97 },
  { x: 0.094, y: 0.878, turn: 71 },
  { x: 0.722, y: 0.021, turn: 331 },
  { x: 0.709, y: 0.829, turn: 104 },
  { x: 0.492, y: 0.516, turn: 83 },
  { x: 0.975, y: 0.797, turn: 143 },
  { x: 0.349, y: 0.833, turn: 23 },
  { x: 0.044, y: 0.564, turn: 85 },
  { x: 0.971, y: 0.995, turn: 283 },
  { x: 0.996, y: 0.275, turn: 176 },
  { x: 0.377, y: 0.035, turn: 275 },
  { x: 0.524, y: 0.945, turn: 200 },
  { x: 0.863, y: 0.152, turn: 160 },
  { x: 0.004, y: 0.142, turn: 197 },
  { x: 0.83, y: 0.691, turn: 87 },
  { x: 0.797, y: 0.999, turn: 293 },
  { x: 0.791, y: 0.492, turn: 252 },
  { x: 0.569, y: 0.353, turn: 165 },
  { x: 0.548, y: 0.002, turn: 39 },
  { x: 0.653, y: 0.639, turn: 248 },
  { x: 0.195, y: 0.477, turn: 116 },
  { x: 0.15, y: 0.029, turn: 146 },
];

/** What the particles are: hydrogen peroxide, or the second glass's made-up substance. */
export type Substance = 'h2o2' | 'hugsad';

interface GlassProps {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Particles left, of `PARTICLES`; `null` leaves the glass to be asked about. */
  count: number | null;
  substance: Substance;
}

/** One glass, in its caller's SVG. */
function Glass({ x, y, width, height, count, substance }: GlassProps) {
  const level = y + height * 0.285;
  const size = width / 120;
  // The room for the particles' middles, inside the walls and under the surface.
  const left = x + 12 * size;
  const across = width - 24 * size;
  const top = level + 13 * size;
  const down = y + height - 13 * size - top;
  return (
    <Beaker x={x} y={y} width={width} height={height} level={level} marks>
      {count === null ? (
        <Unknown x={x + width / 2} y={level + (y + height - level) / 2} size={width * 0.5} />
      ) : (
        PLACES.map((p, i) => {
          const at = { x: left + p.x * across, y: top + p.y * down };
          return (
            <g
              key={i}
              data-particle={i < count ? 'left' : 'gone'}
              className="transition-opacity duration-700"
              opacity={i < count ? 1 : 0}
            >
              {substance === 'h2o2' ? (
                <SmallMolecule name="H2O2" x={at.x} y={at.y} turn={p.turn} scale={0.86 * size} />
              ) : (
                <Ball x={at.x} y={at.y} r={6 * size} color="#d97706" />
              )}
            </g>
          );
        })
      )}
    </Beaker>
  );
}

/** A glass of the scenes, with its name above it. */
export function SceneGlass({
  count,
  substance,
  name,
  label,
}: {
  count: number;
  substance: Substance;
  name: string;
  label: string;
}) {
  return (
    <svg viewBox="0 0 160 150" className="block h-auto w-full" role="img" aria-label={label}>
      <text x={80} y={12} textAnchor="middle" fontSize={11} fontWeight={700} fill="#134e4a">
        {name}
      </text>
      <Glass x={18} y={24} width={124} height={120} count={count} substance={substance} />
    </svg>
  );
}

const M = (c: number) => `${formatDecimal(c, 3)} M`;
const h = (t: number) => `${formatDecimal(t, 1)} klst.`;

/** Where the three glasses of the opening card stand, and the middle of each as a share. */
const CARD = { width: 480, height: 184, glass: { y: 23, width: 120, height: 153 } };
const MIDDLES = [88, 240, 392];

/**
 * The opening card's picture: hydrogen peroxide at the start, after one half-life and after two.
 * The third glass is a question mark until the prediction is in. It then opens on what the glass
 * before it holds, and what reacts in the next six hours goes from it.
 */
export function HalvingPicture({ revealed }: { revealed: boolean }) {
  const states = PREDICTION.times.map((t) => ({ t, ...firstOrderAt(t) }));
  const last = states.length - 1;
  const [ran, setRan] = useKept('HalvingPicture.ran', false);
  useEffect(() => {
    if (!revealed) return;
    const id = window.setTimeout(() => setRan(true), 350);
    return () => window.clearTimeout(id);
  }, [revealed, setRan]);

  const when = (t: number) => (t === 0 ? 'Í byrjun' : `Eftir ${h(t)}`);
  const known = (i: number) => i < last || revealed;
  const label = states
    .map((s, i) =>
      known(i)
        ? `${when(s.t)}: ${s.count} af ${PARTICLES} eindum, ${M(s.concentration)}.`
        : `${when(s.t)}: það sem spurt er um.`
    )
    .join(' ');

  return (
    <figure data-halving>
      <svg
        viewBox={`0 0 ${CARD.width} ${CARD.height}`}
        className="block h-auto w-full"
        role="img"
        aria-label={label}
      >
        {states.map((s, i) => (
          <Glass
            key={s.t}
            x={MIDDLES[i] - CARD.glass.width / 2}
            y={CARD.glass.y}
            width={CARD.glass.width}
            height={CARD.glass.height}
            substance="h2o2"
            count={!known(i) ? null : i === last && !ran ? states[i - 1].count : s.count}
          />
        ))}
      </svg>
      <figcaption
        aria-hidden="true"
        className="relative mt-1 h-13 text-center text-sm text-warm-700 phone:h-11 phone:text-xs"
      >
        <span className="absolute inset-x-3 top-[5px] h-0.5 rounded bg-warm-300" />
        {states.map((s, i) => (
          <span
            key={s.t}
            className="absolute top-0 -translate-x-1/2 whitespace-nowrap"
            style={{ left: `${(MIDDLES[i] / CARD.width) * 100}%` }}
          >
            <span
              className={`mx-auto mb-0.5 block h-3 w-3 rounded-full ${
                known(i) ? 'bg-warm-600' : 'bg-kvenno-orange'
              }`}
            />
            <span className="block leading-tight">{when(s.t)}</span>
            <span
              className={`block font-bold leading-tight ${
                known(i) ? 'text-warm-900' : 'text-kvenno-orange-700'
              }`}
            >
              {known(i) ? M(s.concentration) : '?'}
            </span>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
