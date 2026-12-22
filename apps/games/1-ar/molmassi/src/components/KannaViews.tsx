import type { ReactNode } from 'react';

import { BalanceView } from '@shared/components';

import type { CountRow } from '../data/kanna';

/**
 * What Kanna puts on the shared balance, drawn in the balance's own
 * coordinates: the pan's top is y = 44 and it runs from x = 18 to x = 122.
 */

const STEEL = '#78716c';
const STEEL_LIGHT = '#a8a29e';

/** A coordinate to a tenth of a unit, which is all an SVG path needs. */
const tenth = (value: number): number => Math.round(value * 10) / 10;

const hexagon = (cx: number, cy: number, r: number): string =>
  Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i;
    return `${tenth(cx + r * Math.cos(angle))},${tenth(cy + r * Math.sin(angle))}`;
  }).join(' ');

/** Ten screws lying on the pan, in two rows of five. */
export function PanScrews() {
  return (
    <g fill={STEEL}>
      {Array.from({ length: 10 }, (_, i) => {
        const x = 36 + (i % 5) * 14;
        const y = i < 5 ? 38 : 31;
        return (
          <g key={i}>
            <rect x={x} y={y} width="2.5" height="5.5" rx="0.6" />
            <rect x={x + 2.5} y={y + 2} width="8.5" height="1.5" />
          </g>
        );
      })}
    </g>
  );
}

/** Ten nuts on the pan, in two rows of five. */
export function PanNuts() {
  return (
    <g>
      {Array.from({ length: 10 }, (_, i) => {
        const cx = 42 + (i % 5) * 14;
        const cy = i < 5 ? 39.5 : 31;
        return (
          <g key={i}>
            <polygon points={hexagon(cx, cy, 4.2)} fill={STEEL_LIGHT} stroke={STEEL} />
            <circle cx={cx} cy={cy} r="1.6" fill="#fafaf9" stroke={STEEL} strokeWidth="0.6" />
          </g>
        );
      })}
    </g>
  );
}

/** Where the marks of a heap sit: the same for screws and nuts, so two heaps compare. */
const HEAP_MARKS: [number, number][] = [
  [48, 38],
  [60, 31],
  [70, 24],
  [82, 31],
  [93, 38],
  [58, 40],
  [72, 36],
  [84, 40],
  [66, 30],
  [77, 28],
];

/** A heap of several hundred: too many to count by eye, which is the point. */
export function PanHeap({ of, size = 1 }: { of: 'screws' | 'nuts'; size?: number }) {
  // A smaller heap is the same shape drawn lower, standing on the pan.
  const transform =
    size === 1 ? undefined : `translate(${70 * (1 - size)} ${44 * (1 - size)}) scale(${size})`;
  return (
    <g transform={transform}>
      <path d="M30 44 q40 -46 80 0 z" fill="#d6d3d1" stroke={STEEL} strokeWidth="1" />
      {HEAP_MARKS.map(([x, y], i) =>
        of === 'screws' ? (
          <g key={i} fill={STEEL} transform={`rotate(${(i * 47) % 180} ${x} ${y})`}>
            <rect x={x - 4} y={y - 0.75} width="8" height="1.5" />
            <rect x={x - 5.5} y={y - 2} width="2" height="4" rx="0.5" />
          </g>
        ) : (
          <polygon
            key={i}
            points={hexagon(x, y, 2.6)}
            fill={STEEL_LIGHT}
            stroke={STEEL}
            strokeWidth="0.7"
          />
        )
      )}
    </g>
  );
}

/** A pile of a solid in a weighing boat, in the solid's own colour. */
export function PanPile({ fill, stroke = STEEL_LIGHT }: { fill: string; stroke?: string }) {
  return (
    <>
      <path d="M56 40 q14 -16 28 0 z" fill={fill} stroke={stroke} strokeWidth="1" />
      <path
        d="M46 36 l6 8 h36 l6 -8"
        fill="none"
        stroke="#64748b"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </>
  );
}

/** The elements Kanna weighs, as they look in a boat. */
export const ELEMENT_PILE: Record<string, ReactNode> = {
  C: <PanPile fill="#292524" stroke="#1c1917" />,
  Mg: <PanPile fill="#d6d3d1" />,
  Cu: <PanPile fill="#c2703d" stroke="#9a3412" />,
  Al: <PanPile fill="#e2e8f0" stroke="#94a3b8" />,
};

export interface OnBalanceProps {
  /** What is on the balance: "10 skrúfur", "Kolefni". */
  caption: string;
  /** The display, without its unit. */
  shown: string;
  load: ReactNode;
}

/** One balance with what is on it named above. */
export function OnBalance({ caption, shown, load }: OnBalanceProps) {
  return <BalanceView caption={caption} shown={shown} load={load} size="w-32 phone:w-28" />;
}

/** Two balances side by side, for a comparison. */
export function Pair({ children }: { children: ReactNode }) {
  return <div className="flex items-start justify-center gap-4 phone:gap-1">{children}</div>;
}

/** What two samples hold, once the prediction is in: moles and atoms, side by side. */
export function CountTable({ rows }: { rows: CountRow[] }) {
  return (
    <table className="w-full border-collapse text-left text-sm phone:text-xs" data-count-table>
      <thead>
        <tr className="border-b-2 border-warm-300 text-warm-700">
          <th scope="col" className="py-1.5 pr-2 font-semibold">
            Sýni
          </th>
          <th scope="col" className="px-2 py-1.5 font-semibold">
            Fjöldi móla
          </th>
          <th scope="col" className="py-1.5 pl-2 font-semibold">
            Fjöldi atóma
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.sample} className="border-b border-warm-200 text-warm-900">
            <th scope="row" className="py-1.5 pr-2 font-semibold">
              {row.sample}
            </th>
            <td className="px-2 py-1.5 tabular-nums">{row.moles}</td>
            <td className="py-1.5 pl-2 tabular-nums">{row.atoms}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
