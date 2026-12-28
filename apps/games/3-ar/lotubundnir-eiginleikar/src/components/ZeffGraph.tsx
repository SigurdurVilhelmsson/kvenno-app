import { useRef, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';

import { elementAt } from '@shared/data/periodic-table';
import { formatDecimal } from '@shared/utils';

import { LETTER, LINE_NAME, LINE_VALUE, PLOT_STEP, type LineId } from '../data/linurit';
import { GRAPH_Z } from '../engine/kjarnhledsla';

/**
 * Virk kjarnhleðsla from liþíum to argon. The elements stand on the horizontal axis.
 *
 * While points are open each is a slider on its own element's dashed line: a tap on the graph
 * sets the nearest one, a point can be dragged, and the arrow keys move the one in focus. Only
 * the points stop a finger from scrolling the page. The value of a point is written beside it.
 */

const W = 400;
const PAD = { left: 40, right: 24, top: 12, bottom: 42 };
const X0 = PAD.left;
const X1 = W - PAD.right;
const r1 = (n: number) => Math.round(n * 10) / 10;
const FIRST = GRAPH_Z[0];
const LAST = GRAPH_Z[GRAPH_Z.length - 1];
const x = (z: number) => X0 + 10 + ((X1 - X0 - 20) * (z - FIRST)) / (LAST - FIRST);

export const LINE_COLOR: Record<LineId, string> = {
  simple: '#7c3aed',
  slater: '#0e7490',
  valence: '#a16207',
  first: '#be185d',
};
const POINT = '#c2410c';
/** Words on the graph keep clear of a line that runs behind them. */
const HALO = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4 } as const;

export type Points = Readonly<Record<number, number>>;

export interface DrawnLine {
  id: LineId;
  /** The elements it is drawn over. All of them when left out. */
  over?: readonly number[];
}

interface ZeffGraphProps {
  lines: readonly DrawnLine[];
  /** Letters at the end of the lines, or their names in a key under the graph. */
  names?: 'letters' | 'key';
  /** The top of the scale. */
  max?: number;
  height?: number;
  /** The student's points, and the elements that have one. */
  points?: Points;
  open?: readonly number[];
  /** Given while points can be moved. */
  onPlace?: (z: number, value: number) => void;
  /** For a graph with nothing to place: all that it shows, in words. */
  label: string;
}

export function ZeffGraph({
  lines,
  names,
  max = 9,
  height = 250,
  points = {},
  open = [],
  onPlace,
  label,
}: ZeffGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  /** The point being dragged, and how far above it the pointer took hold. */
  const drag = useRef<{ z: number; offset: number } | null>(null);
  /** A press that began on a point is not also a tap on the graph. */
  const fromPoint = useRef(false);

  const y0 = height - PAD.bottom;
  const y1 = PAD.top;
  const y = (value: number) => y0 - ((y0 - y1) * value) / max;
  const snap = (value: number) =>
    Math.round(Math.max(0, Math.min(max, value)) / PLOT_STEP) * PLOT_STEP;

  const under = (event: { clientX: number; clientY: number }) => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return null;
    const px = ((event.clientX - box.left) * W) / box.width;
    const py = ((event.clientY - box.top) * height) / box.height;
    return { x: px, value: ((y0 - py) * max) / (y0 - y1) };
  };

  const tap = (event: MouseEvent) => {
    if (fromPoint.current) {
      fromPoint.current = false;
      return;
    }
    const at = under(event);
    if (!at || !onPlace) return;
    const nearest = open.reduce((a, b) => (Math.abs(x(b) - at.x) < Math.abs(x(a) - at.x) ? b : a));
    onPlace(nearest, snap(at.value));
  };

  const grab = (event: PointerEvent<SVGGElement>, z: number) => {
    const at = under(event);
    if (!at || !onPlace) return;
    fromPoint.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = { z, offset: z in points ? at.value - points[z] : 0 };
    if (!(z in points)) onPlace(z, snap(at.value));
  };
  const move = (event: PointerEvent<SVGGElement>) => {
    if (!drag.current) return;
    const at = under(event);
    if (at) onPlace?.(drag.current.z, snap(at.value - drag.current.offset));
  };
  const release = () => {
    drag.current = null;
  };

  const press = (event: KeyboardEvent<SVGGElement>, z: number) => {
    const steps: Record<string, number> = {
      ArrowUp: PLOT_STEP,
      ArrowRight: PLOT_STEP,
      ArrowDown: -PLOT_STEP,
      ArrowLeft: -PLOT_STEP,
      PageUp: 1,
      PageDown: -1,
    };
    const to =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? max
          : event.key in steps
            ? // The first press puts an unplaced point in the middle of its line.
              z in points
              ? points[z] + steps[event.key]
              : max / 2
            : null;
    if (to === null) return;
    event.preventDefault();
    onPlace?.(z, snap(to));
  };

  const ticks = Array.from({ length: Math.floor(max / (max > 10 ? 3 : 1)) + 1 }, (_, i) =>
    max > 10 ? i * 3 : i
  );

  return (
    <div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${height}`}
        className={`block h-auto w-full select-none ${onPlace ? 'cursor-pointer' : ''}`}
        {...(onPlace
          ? {
              role: 'group',
              'aria-label': label,
              onPointerDownCapture: () => {
                fromPoint.current = false;
              },
              onClick: tap,
            }
          : { role: 'img', 'aria-label': label })}
        data-zeff-graph
      >
        <g aria-hidden="true">
          {ticks.map((value) => (
            <g key={value}>
              <line x1={X0} x2={X1} y1={y(value)} y2={y(value)} stroke="#e7e5e4" />
              <text x={X0 - 6} y={y(value) + 4} fontSize={12} textAnchor="end" fill="#57534e">
                {value}
              </text>
            </g>
          ))}
          {GRAPH_Z.map((z) => (
            <text
              key={z}
              x={x(z)}
              y={y0 + 17}
              fontSize={12}
              fontWeight={open.includes(z) ? 700 : 400}
              textAnchor="middle"
              fill={open.includes(z) ? '#1c1917' : '#57534e'}
            >
              {elementAt(z).symbol}
            </text>
          ))}
          <line x1={X0} x2={X1} y1={y0} y2={y0} stroke="#78716c" />
          <line x1={X0} x2={X0} y1={y0} y2={y1} stroke="#78716c" />
          <text x={(X0 + X1) / 2} y={height - 5} fontSize={12} textAnchor="middle" fill="#44403c">
            Frumefni eftir sætistölu
          </text>
          <text
            x={11}
            y={(y0 + y1) / 2}
            fontSize={12}
            textAnchor="middle"
            fill="#44403c"
            transform={`rotate(-90 11 ${(y0 + y1) / 2})`}
          >
            Virk kjarnhleðsla
          </text>
          {onPlace &&
            open.map((z) => (
              <line
                key={z}
                x1={x(z)}
                x2={x(z)}
                y1={y1}
                y2={y0}
                stroke="#a8a29e"
                strokeDasharray="4 3"
              />
            ))}
        </g>

        {lines.map(({ id, over = GRAPH_Z }) => {
          const end = over[over.length - 1];
          return (
            <g key={id} aria-hidden="true" data-line={id}>
              {over.length > 1 && (
                <polyline
                  points={over.map((z) => `${r1(x(z))},${r1(y(LINE_VALUE[id](z)))}`).join(' ')}
                  fill="none"
                  stroke={LINE_COLOR[id]}
                  strokeWidth={2.2}
                />
              )}
              {over.map((z) => (
                <circle
                  key={z}
                  cx={r1(x(z))}
                  cy={r1(y(LINE_VALUE[id](z)))}
                  r={over.length > 1 ? 2.8 : 4.5}
                  fill={LINE_COLOR[id]}
                />
              ))}
              {names === 'letters' && (
                <text
                  x={x(LETTER_AT[id].z ?? end) + LETTER_AT[id].dx}
                  y={y(LINE_VALUE[id](LETTER_AT[id].z ?? end)) + LETTER_AT[id].dy}
                  fontSize={15}
                  fontWeight={800}
                  fill={LINE_COLOR[id]}
                  {...HALO}
                >
                  {LETTER[id]}
                </text>
              )}
            </g>
          );
        })}

        {!onPlace &&
          open
            .filter((z) => z in points)
            .map((z) => (
              <circle
                key={z}
                cx={x(z)}
                cy={y(points[z])}
                r={5}
                fill="none"
                stroke={POINT}
                strokeWidth={2.5}
                data-placed={z}
              />
            ))}

        {onPlace &&
          open.map((z) => {
            const value = z in points ? points[z] : null;
            return (
              <g
                key={z}
                role="slider"
                tabIndex={0}
                aria-orientation="vertical"
                aria-label={elementAt(z).symbol}
                aria-valuemin={0}
                aria-valuemax={max}
                aria-valuenow={value ?? 0}
                aria-valuetext={
                  value === null ? 'ekki komið á línuritið' : `+${formatDecimal(value, 1)}`
                }
                onPointerDown={(event) => grab(event, z)}
                onPointerMove={move}
                onPointerUp={release}
                onPointerCancel={release}
                onKeyDown={(event) => press(event, z)}
                className="group cursor-grab touch-none outline-none"
                transform={`translate(${r1(x(z))} ${r1(y(value ?? 0))})`}
                data-point={z}
              >
                <circle r={20} fill="transparent" />
                <circle
                  r={12}
                  fill="none"
                  stroke="#1c1917"
                  strokeWidth={2}
                  className="opacity-0 group-focus-visible:opacity-100"
                />
                <circle
                  r={7}
                  fill={value === null ? '#fff' : POINT}
                  stroke={POINT}
                  strokeWidth={2}
                  strokeDasharray={value === null ? '3 2' : undefined}
                />
                {value !== null && (
                  <text
                    x={0}
                    y={value > max * 0.88 ? 24 : -13}
                    fontSize={14}
                    fontWeight={700}
                    textAnchor="middle"
                    fill="#1c1917"
                    {...HALO}
                    aria-hidden="true"
                  >
                    {formatDecimal(value, 1)}
                  </text>
                )}
              </g>
            );
          })}
      </svg>
      {names === 'key' && (
        <ul className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-0.5 text-xs text-warm-700">
          {lines.map(({ id }) => (
            <li key={id} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                aria-hidden="true"
                className="h-0.5 w-5 rounded"
                style={{ backgroundColor: LINE_COLOR[id] }}
              />
              {LINE_NAME[id]}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Where a line's letter stands: after its end, or for A and C, which end on one spot, at
 * magnesíum, where they are furthest apart.
 */
const LETTER_AT: Record<LineId, { z?: number; dx: number; dy: number }> = {
  simple: { dx: 7, dy: 5 },
  first: { dx: 7, dy: 5 },
  valence: { z: 12, dx: -11, dy: -7 },
  slater: { z: 12, dx: 3, dy: 20 },
};
