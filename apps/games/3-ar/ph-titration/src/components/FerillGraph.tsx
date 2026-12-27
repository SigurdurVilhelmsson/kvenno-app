import { useRef, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';

import { formatDecimal } from '@shared/utils';

import { POINT_UNPLACED, pointName } from '../data/ferill';
import { CURVE } from '../utils/curve-colours';
import {
  curvePH,
  PH_MAX,
  PH_STEP,
  SKETCH_VOLUMES,
  snapPH,
  VOLUME_MAX,
  type CurveId,
  type Sketch,
} from '../utils/ferill';
import { V_EQ } from '../utils/naermynd';

/**
 * The graph of Teiknaðu ferilinn, in Nærmynd's look: the student's sketch on it, the real
 * curve once it is out, and the place a question is about.
 *
 * While the sketch is open each of its six points is a slider. A tap on the graph sets the
 * point of the nearest line, a point can be dragged, and the arrow keys move the one in
 * focus. Only the points stop a finger from scrolling the page.
 */

const W = 400;
const PAD = { left: 44, right: 16, top: 12, bottom: 42 };
const X0 = PAD.left;
const X1 = W - PAD.right;
const r1 = (n: number) => Math.round(n * 10) / 10;
const x = (volume: number) => X0 + ((X1 - X0) * volume) / VOLUME_MAX;

const COLOUR: Record<CurveId, string> = { ediksyra: CURVE, saltsyra: '#0e7490' };
const NAME: Record<CurveId, string> = { ediksyra: 'ediksýra', saltsyra: 'saltsýra' };
const SKETCH = '#c2410c';
/** Words on the graph keep clear of a line that runs behind them. */
const HALO = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4 } as const;

/** The volumes a curve is drawn through: closer together where it jumps. */
const DRAWN: number[] = (() => {
  const volumes: number[] = [];
  for (let i = 0; i <= VOLUME_MAX * 4; i++) volumes.push(i / 4);
  for (let i = -20; i <= 20; i++) volumes.push(V_EQ + i / 20);
  return [...new Set(volumes)].sort((a, b) => a - b);
})();

/** The pH at a marked place as it is read off a graph, to one decimal. */
const read = (curve: CurveId, volume: number) => formatDecimal(curvePH(curve, volume), 1);

/** Where the pH of a marked place is written, so that it stands clear of the curve. */
function labelAt(volume: number): { dx: number; dy: number; anchor: 'start' | 'end' } {
  if (volume < V_EQ) return { dx: 10, dy: volume === 0 ? 14 : 18, anchor: 'start' };
  if (volume === V_EQ) return { dx: -11, dy: 4, anchor: 'end' };
  return { dx: 7, dy: 20, anchor: 'start' };
}

interface FerillGraphProps {
  /** Height of the drawing where its width is 400. */
  height?: number;
  sketch?: Sketch;
  /** Given while the sketch is open: a point is placed or moved. */
  onPlace?: (index: number, pH: number) => void;
  /** The curves drawn. The last one is the one in question, the others stand back. */
  curves?: readonly CurveId[];
  /** mL of NaOH at the place a question is about, on the last curve. */
  mark?: number;
}

export function FerillGraph({
  height = 250,
  sketch,
  onPlace,
  curves = [],
  mark,
}: FerillGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  /** The point being dragged, and how far above it the pointer took hold. */
  const drag = useRef<{ index: number; offset: number } | null>(null);
  /** A press that began on a point is not also a tap on the graph. Cleared as each press
   *  begins: a finger that drags a point is followed by no click to clear it. */
  const fromPoint = useRef(false);

  const y0 = height - PAD.bottom;
  const y1 = PAD.top;
  const y = (pH: number) => y0 - ((y0 - y1) * pH) / PH_MAX;
  const main = curves[curves.length - 1];

  const placed = (sketch ?? []).flatMap((pH, i) =>
    pH === null ? [] : [{ i, volume: SKETCH_VOLUMES[i], pH }]
  );

  /** The volume and pH under a pointer. */
  const under = (event: { clientX: number; clientY: number }) => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return null;
    const px = ((event.clientX - box.left) * W) / box.width;
    const py = ((event.clientY - box.top) * height) / box.height;
    return {
      volume: ((px - X0) * VOLUME_MAX) / (X1 - X0),
      pH: ((y0 - py) * PH_MAX) / (y0 - y1),
    };
  };

  const tap = (event: MouseEvent) => {
    if (fromPoint.current) {
      fromPoint.current = false;
      return;
    }
    const at = under(event);
    if (!at || !onPlace) return;
    let nearest = 0;
    SKETCH_VOLUMES.forEach((volume, i) => {
      if (Math.abs(volume - at.volume) < Math.abs(SKETCH_VOLUMES[nearest] - at.volume)) nearest = i;
    });
    onPlace(nearest, at.pH);
  };

  const grab = (event: PointerEvent<SVGGElement>, index: number) => {
    const at = under(event);
    if (!at || !onPlace) return;
    fromPoint.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const now = sketch?.[index] ?? null;
    drag.current = { index, offset: now === null ? 0 : at.pH - now };
    if (now === null) onPlace(index, at.pH);
  };

  const move = (event: PointerEvent<SVGGElement>) => {
    if (!drag.current) return;
    const at = under(event);
    if (at) onPlace?.(drag.current.index, at.pH - drag.current.offset);
  };

  const release = () => {
    drag.current = null;
  };

  const press = (event: KeyboardEvent<SVGGElement>, index: number) => {
    const now = sketch?.[index] ?? null;
    const steps: Record<string, number> = {
      ArrowUp: PH_STEP,
      ArrowRight: PH_STEP,
      ArrowDown: -PH_STEP,
      ArrowLeft: -PH_STEP,
      PageUp: 2,
      PageDown: -2,
    };
    const to =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? PH_MAX
          : event.key in steps
            ? // The first press puts an unplaced point in the middle of its line.
              now === null
              ? PH_MAX / 2
              : now + steps[event.key]
            : null;
    if (to === null) return;
    event.preventDefault();
    onPlace?.(index, snapPH(to));
  };

  const described = main
    ? mark !== undefined
      ? `Títrunarferill, ${NAME[main]}: ${pointName(mark)} er ${read(main, mark)}`
      : `Títrunarferill, ${NAME[main]}: ${SKETCH_VOLUMES.map(
          (volume) => `${pointName(volume)} er ${formatDecimal(curvePH(main, volume), 2)}`
        ).join(', ')}`
    : '';

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${height}`}
      className={`block h-auto w-full select-none ${onPlace ? 'cursor-pointer' : ''}`}
      {...(onPlace
        ? {
            role: 'group',
            'aria-label': 'Skissan þín',
            onPointerDownCapture: () => {
              fromPoint.current = false;
            },
            onClick: tap,
          }
        : { role: 'img', 'aria-label': described })}
      data-ferill-graph
    >
      {/* Grid and axes, as Nærmynd draws them. */}
      {[0, 2, 4, 6, 8, 10, 12, 14].map((pH) => (
        <g key={pH} aria-hidden="true">
          <line x1={X0} x2={X1} y1={y(pH)} y2={y(pH)} stroke="#e7e5e4" />
          <text x={X0 - 11} y={y(pH) + 4} fontSize={12} textAnchor="end" fill="#57534e">
            {pH}
          </text>
        </g>
      ))}
      {SKETCH_VOLUMES.map((volume) => (
        <g key={volume} aria-hidden="true">
          <line
            x1={x(volume)}
            x2={x(volume)}
            y1={onPlace ? y1 : y0}
            y2={y0 + 4}
            stroke={onPlace ? '#a8a29e' : '#78716c'}
            strokeDasharray={onPlace ? '4 3' : undefined}
          />
          <text x={x(volume)} y={y0 + 20} fontSize={12} textAnchor="middle" fill="#57534e">
            {volume}
          </text>
        </g>
      ))}
      <g aria-hidden="true">
        <line x1={X0} x2={X1} y1={y0} y2={y0} stroke="#78716c" />
        <line x1={X0} x2={X0} y1={y0} y2={y1} stroke="#78716c" />
        <text x={(X0 + X1) / 2} y={height - 5} fontSize={12} textAnchor="middle" fill="#44403c">
          NaOH (mL)
        </text>
        <text
          x={12}
          y={(y0 + y1) / 2}
          fontSize={12}
          textAnchor="middle"
          fill="#44403c"
          transform={`rotate(-90 12 ${(y0 + y1) / 2})`}
        >
          pH
        </text>
      </g>

      {curves.map((curve) => (
        <path
          key={curve}
          d={`M ${DRAWN.map((volume) => `${r1(x(volume))} ${r1(y(curvePH(curve, volume)))}`).join(' L ')}`}
          fill="none"
          stroke={COLOUR[curve]}
          strokeWidth={2.5}
          opacity={curve === main && !onPlace ? 1 : 0.4}
          data-curve={curve}
        />
      ))}
      {/* Two curves are told apart by name as well as by colour. */}
      {curves.length > 1 &&
        curves.map((curve) => (
          <text
            key={curve}
            x={x(12)}
            y={y(curvePH(curve, 12)) + (curve === 'ediksyra' ? -9 : 17)}
            fontSize={12}
            textAnchor="middle"
            fill={COLOUR[curve]}
            {...HALO}
            aria-hidden="true"
          >
            {NAME[curve]}
          </text>
        ))}
      {curves.length === 1 && onPlace && (
        <text
          x={x(12)}
          y={y(curvePH(curves[0], 12)) - 9}
          fontSize={12}
          textAnchor="middle"
          fill={COLOUR[curves[0]]}
          {...HALO}
          aria-hidden="true"
        >
          {NAME[curves[0]]}
        </text>
      )}

      {placed.length > 1 && (
        <polyline
          points={placed.map(({ volume, pH }) => `${r1(x(volume))},${r1(y(pH))}`).join(' ')}
          fill="none"
          stroke={SKETCH}
          strokeWidth={2}
          strokeDasharray={onPlace ? undefined : '6 4'}
          opacity={mark === undefined ? 1 : 0.6}
          data-sketch-line
        />
      )}
      {!onPlace &&
        mark === undefined &&
        placed.map(({ i, volume, pH }) => (
          <circle key={i} cx={x(volume)} cy={y(pH)} r={4} fill={SKETCH} />
        ))}

      {/* What the dashed line is, on every graph that has the real curve beside it. */}
      {!onPlace && placed.length > 1 && (
        <g aria-hidden="true" data-sketch-key>
          <line
            x1={X0 + 8}
            x2={X0 + 32}
            y1={y(13)}
            y2={y(13)}
            stroke={SKETCH}
            strokeWidth={2}
            strokeDasharray="6 4"
          />
          <text x={X0 + 38} y={y(13) + 4} fontSize={12} fill={SKETCH} {...HALO}>
            skissan þín
          </text>
        </g>
      )}

      {onPlace &&
        SKETCH_VOLUMES.map((volume, i) => {
          const pH = sketch?.[i] ?? null;
          return (
            <g
              key={volume}
              role="slider"
              tabIndex={0}
              aria-orientation="vertical"
              aria-label={pointName(volume)}
              aria-valuemin={0}
              aria-valuemax={PH_MAX}
              aria-valuenow={pH ?? 0}
              aria-valuetext={pH === null ? POINT_UNPLACED : `pH ${formatDecimal(pH)}`}
              onPointerDown={(event) => grab(event, i)}
              onPointerMove={move}
              onPointerUp={release}
              onPointerCancel={release}
              onKeyDown={(event) => press(event, i)}
              className="group cursor-grab touch-none outline-none"
              transform={`translate(${r1(x(volume))} ${r1(y(pH ?? 0))})`}
              data-point={volume}
            >
              <circle r={24} fill="transparent" />
              <circle
                r={13}
                fill="none"
                stroke="#1c1917"
                strokeWidth={2}
                className="opacity-0 group-focus-visible:opacity-100"
              />
              <circle
                r={8}
                fill={pH === null ? '#fff' : SKETCH}
                stroke={SKETCH}
                strokeWidth={2}
                strokeDasharray={pH === null ? '3 2' : undefined}
              />
            </g>
          );
        })}

      {main && mark !== undefined && (
        <g aria-hidden="true" data-mark={mark}>
          <line
            x1={x(mark)}
            x2={x(mark)}
            y1={y(curvePH(main, mark))}
            y2={y0}
            stroke="#1c1917"
            strokeDasharray="4 3"
          />
          <circle
            cx={x(mark)}
            cy={y(curvePH(main, mark))}
            r={6}
            fill="#fff"
            stroke="#1c1917"
            strokeWidth={3}
          />
          <text
            x={x(mark) + labelAt(mark).dx}
            y={y(curvePH(main, mark)) + labelAt(mark).dy}
            fontSize={14}
            fontWeight={700}
            textAnchor={labelAt(mark).anchor}
            fill="#1c1917"
            {...HALO}
          >
            pH {read(main, mark)}
          </text>
        </g>
      )}
    </svg>
  );
}
