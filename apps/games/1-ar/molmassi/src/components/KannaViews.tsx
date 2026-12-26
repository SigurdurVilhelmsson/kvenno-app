import type { ReactNode } from 'react';

import { Ball, BalanceView, GLASS_LINE, darker, lighter, matte, metal } from '@shared/components';

import type { CountRow } from '../data/kanna';

/**
 * What Kanna puts on the shared balance, drawn in the balance's own
 * coordinates: the pan's top is y = 44 and it runs from x = 18 to x = 122.
 */

const STEEL = '#8b949b';
const BRASS = '#c9a24f';
const EDGE = { screws: darker(STEEL, 0.45), nuts: darker(BRASS, 0.45) };

/** A coordinate to a tenth of a unit, which is all an SVG path needs. */
const tenth = (value: number): number => Math.round(value * 10) / 10;

/** A hexagon, turned by so many degrees. The corners are moved, so the light stays where it is. */
const hexagon = (cx: number, cy: number, r: number, turn = 0): string =>
  Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i + (turn * Math.PI) / 180;
    return `${tenth(cx + r * Math.cos(angle))},${tenth(cy + r * Math.sin(angle))}`;
  }).join(' ');

/** Ten screws lying on the pan, in two rows of five. */
export function PanScrews() {
  return (
    <g stroke={EDGE.screws} strokeWidth="0.4">
      {Array.from({ length: 10 }, (_, i) => {
        const x = 36 + (i % 5) * 14;
        const y = i < 5 ? 38 : 31;
        return (
          <g key={i}>
            <path
              d={`M${x + 2.5} ${y + 1.7} H${x + 10} L${x + 11.6} ${y + 2.75} L${x + 10} ${y + 3.8} H${x + 2.5} Z`}
              fill={metal(STEEL, 'across')}
            />
            <rect x={x} y={y} width="2.7" height="5.5" rx="0.7" fill={metal(STEEL, 'across')} />
          </g>
        );
      })}
    </g>
  );
}

/** One nut seen from above. */
function Nut({ x, y, r, turn = 0 }: { x: number; y: number; r: number; turn?: number }) {
  return (
    <>
      <polygon
        points={hexagon(x, y, r, turn)}
        fill={matte(BRASS)}
        stroke={EDGE.nuts}
        strokeWidth="0.5"
      />
      <circle cx={x} cy={y} r={r * 0.42} fill={darker(BRASS, 0.55)} />
    </>
  );
}

/** Ten nuts on the pan, in two rows of five. */
export function PanNuts() {
  return (
    <g>
      {Array.from({ length: 10 }, (_, i) => (
        <Nut key={i} x={42 + (i % 5) * 14} y={i < 5 ? 39.5 : 31} r={4.4} />
      ))}
    </g>
  );
}

/** How high the heap stands over the pan at a place across it. */
const heapTop = (x: number): number => 44 - 23.5 * (1 - ((x - 70) / 40) ** 2);

/**
 * Where the pieces of a heap lie, from the back row to the front: the same for screws and nuts,
 * so two heaps compare. Each row is a little lower and wider than the one behind it.
 */
const HEAP: { x: number; y: number; turn: number }[] = Array.from({ length: 6 }, (_, row) => {
  const inset = 15 - row * 2.6;
  const count = 6 + row;
  return Array.from({ length: count }, (_, i) => {
    const x = 30 + inset + ((80 - 2 * inset) * (i + (row % 2 ? 0.2 : 0.5))) / count + 1;
    const y = heapTop(x) + 2.6 + row * ((41.5 - heapTop(x)) / 6);
    return { x: tenth(x), y: tenth(Math.min(y, 41.5)), turn: (i * 47 + row * 71) % 180 };
  });
}).flat();

/** A screw as two strokes, lying any way round. */
function LooseScrew({ x, y, turn }: { x: number; y: number; turn: number }) {
  const cos = Math.cos((turn * Math.PI) / 180);
  const sin = Math.sin((turn * Math.PI) / 180);
  const at = (along: number, across: number) =>
    `${tenth(x + along * cos - across * sin)} ${tenth(y + along * sin + across * cos)}`;
  return (
    <g strokeLinecap="round">
      <path d={`M${at(-4, 0)} L${at(5, 0)}`} stroke={EDGE.screws} strokeWidth="2.5" />
      <path d={`M${at(-4, -2)} L${at(-4, 2)}`} stroke={EDGE.screws} strokeWidth="3" />
      <path d={`M${at(-4, 0)} L${at(5, 0)}`} stroke={lighter(STEEL, 0.35)} strokeWidth="1.5" />
      <path d={`M${at(-4, -2)} L${at(-4, 2)}`} stroke={lighter(STEEL, 0.5)} strokeWidth="1.9" />
    </g>
  );
}

/** A heap of several hundred: too many to count by eye, which is the point. */
export function PanHeap({ of, size = 1 }: { of: 'screws' | 'nuts'; size?: number }) {
  // A smaller heap is the same shape drawn lower, standing on the pan.
  const transform =
    size === 1 ? undefined : `translate(${70 * (1 - size)} ${44 * (1 - size)}) scale(${size})`;
  return (
    <g transform={transform}>
      <path
        d="M30 44 q40 -46 80 0 z"
        fill={darker(of === 'screws' ? STEEL : BRASS, 0.5)}
        stroke={EDGE[of]}
        strokeWidth="1"
      />
      {HEAP.map(({ x, y, turn }, i) =>
        of === 'screws' ? (
          <LooseScrew key={i} x={x} y={y} turn={turn} />
        ) : (
          <Nut key={i} x={x} y={y} r={3.5} turn={turn} />
        )
      )}
    </g>
  );
}

/** A pile of a solid in a weighing boat, in the solid's own colour. */
export function PanPile({ color }: { color: string }) {
  return (
    <>
      <path
        d="M54 41 q6 -4 9 -12 q7 -7 14 0 q3 8 9 12 z"
        fill={matte(color)}
        stroke={darker(color, 0.35)}
        strokeWidth="0.6"
      />
      {GRAINS.map(([x, y]) => (
        <Ball key={`${x}-${y}`} x={x} y={y} r={1.3} color={color} />
      ))}
      <path
        d="M46 36 l6 8 h36 l6 -8 q-24 6 -48 0 z"
        fill={metal('#cfd8dd', 'across')}
        stroke={GLASS_LINE}
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </>
  );
}

/** Grains on the slope of a pile. */
const GRAINS: [number, number][] = [
  [66, 28.5],
  [73, 27.5],
  [70, 31],
  [63.5, 33],
  [76.5, 32.5],
  [68, 35],
  [74, 36],
  [61, 37.5],
  [80, 37.5],
];

/** The elements Kanna weighs, as they look in a boat. */
export const ELEMENT_PILE: Record<string, ReactNode> = {
  C: <PanPile color="#3b3733" />,
  Mg: <PanPile color="#bdb8b2" />,
  Cu: <PanPile color="#c2703d" />,
  Al: <PanPile color="#cdd6de" />,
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
  return (
    <BalanceView
      caption={caption}
      shown={shown}
      load={load}
      size="w-32 phone:w-28 [@media(max-width:639.98px)_and_(max-height:600px)]:w-24"
    />
  );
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
