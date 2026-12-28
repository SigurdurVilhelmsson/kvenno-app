import { useId } from 'react';

import { STABLE } from '@shared/data/nuclides';
import type { Nuclide } from '@shared/engine/nuclei';

/**
 * The chart of nuclei: protons across and neutrons up, as in the course's book (Brown, Figure
 * 21.2). The Icelandic book has its axes the other way round (m68851). Stable nuclei are dots,
 * and the line shows where a nucleus has as many neutrons as protons.
 */

const W = 400;
const PAD = { left: 53, right: 14, top: 12, bottom: 40 };
const r1 = (n: number) => Math.round(n * 10) / 10;

export const STABLE_COLOR = '#57534e';
const LINE = '#a8a29e';
export const MARK_COLOR = '#c2410c';
export const ALFA_COLOR = '#b45309';
export const BETA_COLOR = '#1d4ed8';
export const JAEIND_COLOR = '#be185d';
/** Words on the chart keep clear of what runs behind them. */
const HALO = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4 } as const;

export interface KortMark {
  at: Nuclide;
  /** A filled dot for a stable nucleus, a ring for one that is not. */
  filled?: boolean;
  text?: string;
  /** Where the text stands. To the right when left out. */
  side?: 'left' | 'right' | 'above' | 'below';
  /** Moves the text up or down, where two marks stand close together. */
  dy?: number;
}

export interface KortArrow {
  from: Nuclide;
  to: Nuclide;
  color: string;
  text?: string;
  /** Moves the text from the middle of the arrow. */
  dx?: number;
  dy?: number;
}

export interface KortRegion {
  /** Its middle. */
  z: number;
  n: number;
  /** One line under another. */
  lines: readonly string[];
  color: string;
}

export interface KjarnaKortProps {
  protons: readonly [number, number];
  neutrons: readonly [number, number];
  /** Lines of the grid, and the numbers beside them. */
  stepZ: number;
  stepN: number;
  height?: number;
  /** The stable nuclei that are drawn. Every one in view when left out. */
  dots?: readonly Nuclide[];
  /** Their size, where they are too few to make a belt. */
  dotSize?: number;
  marks?: readonly KortMark[];
  arrows?: readonly KortArrow[];
  regions?: readonly KortRegion[];
  /** All that it shows, in words. */
  label: string;
}

const ALL_STABLE: readonly Nuclide[] = Object.entries(STABLE).flatMap(([z, masses]) =>
  masses.map((a) => ({ z: Number(z), a }))
);

const steps = ([from, to]: readonly [number, number], step: number) => {
  const first = Math.ceil(from / step) * step;
  return Array.from({ length: Math.floor((to - first) / step) + 1 }, (_, i) => first + i * step);
};

export function KjarnaKort({
  protons,
  neutrons,
  stepZ,
  stepN,
  height = 270,
  dots,
  dotSize,
  marks = [],
  arrows = [],
  regions = [],
  label,
}: KjarnaKortProps) {
  const id = useId().replace(/:/g, '');
  const x0 = PAD.left;
  const x1 = W - PAD.right;
  const y0 = height - PAD.bottom;
  const y1 = PAD.top;
  // Half a place is left free at each end, so a nucleus at the edge is drawn whole.
  const perZ = (x1 - x0) / (protons[1] - protons[0] + 1);
  const perN = (y0 - y1) / (neutrons[1] - neutrons[0] + 1);
  const x = (z: number) => r1(x0 + (z - protons[0] + 0.5) * perZ);
  const y = (n: number) => r1(y0 - (n - neutrons[0] + 0.5) * perN);
  const at = ({ z, a }: Nuclide) => ({ x: x(z), y: y(a - z) });

  const r = dotSize ?? Math.min(9, Math.max(1.5, Math.min(perZ, perN) * 0.42));
  const markR = Math.max(5, r + 1.5);
  /** Where one arrow ends and the next begins, with no mark there. */
  const STOP = 2.4;
  const inView = ({ z, a }: Nuclide) =>
    z >= protons[0] && z <= protons[1] && a - z >= neutrons[0] && a - z <= neutrons[1];
  const drawn = (dots ?? ALL_STABLE).filter(inView);

  // The line of equal counts, cut to what is in view.
  const low = Math.max(protons[0] - 0.5, neutrons[0] - 0.5);
  const high = Math.min(protons[1] + 0.5, neutrons[1] + 0.5);
  // A dot of a mark hides the arrow's end, so each arrow is drawn between the edges of the two.
  const ends = ({ from, to }: KortArrow) => {
    const [a, b] = [at(from), at(to)];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const marked = (one: Nuclide) =>
      marks.some(({ at: mark }) => mark.z === one.z && mark.a === one.a);
    const start = marked(from) ? markR + 1 : STOP;
    const stop = marked(to) ? markR + 1 : STOP + 0.6;
    const [ux, uy] = [(b.x - a.x) / length, (b.y - a.y) / length];
    return {
      x1: r1(a.x + ux * start),
      y1: r1(a.y + uy * start),
      x2: r1(b.x - ux * stop),
      y2: r1(b.y - uy * stop),
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      rest: marked(from) ? null : a,
    };
  };
  const colors = [...new Set(arrows.map(({ color }) => color))];

  return (
    <svg
      viewBox={`0 0 ${W} ${height}`}
      className="mx-auto block h-auto w-full max-w-lg"
      role="img"
      aria-label={label}
      data-kort
    >
      <g aria-hidden="true">
        <defs>
          {colors.map((color) => (
            <marker
              key={color}
              id={`${id}-${color.slice(1)}`}
              viewBox="0 0 10 10"
              refX={9}
              refY={5}
              markerWidth={8}
              markerHeight={8}
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path d="M0 0 L10 5 L0 10 Z" fill={color} />
            </marker>
          ))}
        </defs>
        {steps(protons, stepZ).map((z) => (
          <g key={z}>
            <path d={`M${x(z)} ${y0} V${y1}`} stroke="#f0eeec" />
            <text x={x(z)} y={y0 + 16} fontSize={13} textAnchor="middle" fill="#57534e">
              {z}
            </text>
          </g>
        ))}
        {steps(neutrons, stepN).map((n) => (
          <g key={n}>
            <path d={`M${x0} ${y(n)} H${x1}`} stroke="#f0eeec" />
            <text x={x0 - 6} y={y(n) + 4.5} fontSize={13} textAnchor="end" fill="#57534e">
              {n}
            </text>
          </g>
        ))}
        <path d={`M${x0} ${y1} V${y0} H${x1}`} fill="none" stroke="#78716c" strokeWidth={1.5} />
        {high > low && (
          <path
            d={`M${x(low)} ${y(low)} L${x(high)} ${y(high)}`}
            stroke={LINE}
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />
        )}
        <path
          d={drawn
            .map((one) => {
              const p = at(one);
              return `M${r1(p.x - r)} ${p.y}a${r1(r)} ${r1(r)} 0 1 0 ${r1(2 * r)} 0a${r1(r)} ${r1(r)} 0 1 0 ${r1(-2 * r)} 0`;
            })
            .join('')}
          fill={STABLE_COLOR}
          data-stable={drawn.length}
        />
        {regions.map(({ z, n, lines, color }) => (
          <text
            key={lines.join(' ')}
            x={x(z)}
            y={y(n)}
            fontSize={14}
            fontWeight={700}
            textAnchor="middle"
            fill={color}
            {...HALO}
          >
            {lines.map((line, i) => (
              <tspan key={line} x={x(z)} dy={i === 0 ? 0 : 17}>
                {line}
              </tspan>
            ))}
          </text>
        ))}
        {arrows.map((arrow) => {
          const { mid, rest, ...line } = ends(arrow);
          return (
            <g key={`${arrow.from.z}-${arrow.from.a}-${arrow.to.z}-${arrow.to.a}`}>
              <line
                {...line}
                stroke={arrow.color}
                strokeWidth={2.2}
                markerEnd={`url(#${id}-${arrow.color.slice(1)})`}
              />
              {rest && <circle cx={rest.x} cy={rest.y} r={STOP} fill={arrow.color} />}
              {arrow.text && (
                <text
                  x={r1(mid.x + (arrow.dx ?? 0))}
                  y={r1(mid.y + (arrow.dy ?? 0) + 5)}
                  fontSize={16}
                  fontWeight={700}
                  textAnchor="middle"
                  fill={arrow.color}
                  {...HALO}
                >
                  {arrow.text}
                </text>
              )}
            </g>
          );
        })}
        {marks.map(({ at: one, filled, text, side = 'right', dy = 0 }) => {
          const p = at(one);
          const place = {
            right: { x: p.x + markR + 5, y: p.y + 5, textAnchor: 'start' },
            left: { x: p.x - markR - 5, y: p.y + 5, textAnchor: 'end' },
            above: { x: p.x, y: p.y - markR - 5, textAnchor: 'middle' },
            below: { x: p.x, y: p.y + markR + 15, textAnchor: 'middle' },
          }[side] as { x: number; y: number; textAnchor: 'start' | 'end' | 'middle' };
          return (
            <g key={`${one.z}-${one.a}`} data-mark>
              <circle
                cx={p.x}
                cy={p.y}
                r={markR}
                fill={filled ? MARK_COLOR : '#fff'}
                stroke={MARK_COLOR}
                strokeWidth={2.5}
              />
              {text && (
                <text {...place} dy={dy} fontSize={15} fontWeight={700} fill={MARK_COLOR} {...HALO}>
                  {text}
                </text>
              )}
            </g>
          );
        })}
        <text x={(x0 + x1) / 2} y={height - 5} fontSize={14} textAnchor="middle" fill="#44403c">
          Fjöldi róteinda
        </text>
        <text
          transform={`translate(13 ${(y0 + y1) / 2}) rotate(-90)`}
          fontSize={14}
          textAnchor="middle"
          fill="#44403c"
        >
          Fjöldi nifteinda
        </text>
      </g>
    </svg>
  );
}

/** The whole belt, from hydrogen to beyond the heaviest stable nucleus. */
export const WHOLE = { protons: [0, 100], neutrons: [0, 150], stepZ: 20, stepN: 20 } as const;
