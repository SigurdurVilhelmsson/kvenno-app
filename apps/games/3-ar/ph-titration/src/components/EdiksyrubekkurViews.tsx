import {
  Beaker,
  ConicalFlask,
  GLASS_LINE,
  Vessel,
  lighter,
  matte,
  metal,
  type FlaskShape,
} from '@shared/components';
import { formatDecimal, useIsWide } from '@shared/utils';

import { CHART, LIQUID, STRIP, stopText } from '../data/ediksyrubekkur';
import { CURVE } from '../utils/curve-colours';
import { DECIMALS, type MeterReading } from '../utils/ediksyrubekkur';

// Drawing colours. The solutions keep their own: everything is colourless until the litvísir
// turns. No colour here marks an answer right or wrong.
const INK = '#1c1917';
const STAND = '#a3afb8';
const CASE = '#dbe3ea';
const GRID = '#e2e8f0';
const AXIS = '#475569';

// ------------------------------------------------------------- the titration

/** The búretta and the keiluflaska under it, at each act of the first titration. */
export type TitrationStage = 'empty' | 'filled' | 'sample' | 'pink';

interface TitrationViewProps {
  stage: TitrationStage;
  /** How much of the búretta's scale has run out, from 0 to 1. */
  drained: number;
  /** What the drawing shows, read out in its place. */
  label: string;
}

const BURETTE = { x: 55, width: 10, top: 6, bottom: 84 } as const;
const FLASK: FlaskShape = { cx: 60, y: 98, width: 62, height: 48, neck: 16 };

export function TitrationView({ stage, drained, label }: TitrationViewProps) {
  const scale = BURETTE.bottom - BURETTE.top;
  const level = BURETTE.top + scale * drained;
  const inFlask = stage === 'sample' || stage === 'pink';
  const right = BURETTE.x + BURETTE.width;
  const tube = `M${BURETTE.x} ${BURETTE.top} V${BURETTE.bottom + 4} L${BURETTE.x + 3} ${BURETTE.bottom + 12} H${BURETTE.x + 7} L${right} ${BURETTE.bottom + 4} V${BURETTE.top}`;
  return (
    <figure className="mx-auto w-28 phone:w-20" data-titration={stage}>
      <svg viewBox="0 0 120 150" className="h-auto w-full" role="img" aria-label={label}>
        <rect x={98.5} y={4} width={3.4} height={142} rx={1.5} fill={metal(STAND)} />
        <rect x={84} y={144} width={30} height={4.5} rx={1.5} fill={metal('#5b6872', 'across')} />
        <rect x={64} y={28.5} width={36} height={3} fill={metal(STAND, 'across')} />
        <rect x={97} y={26.5} width={6.4} height={7} rx={1.5} fill={matte('#39454e')} />
        <g data-burette-liquid={stage === 'empty' ? undefined : ''}>
          <Vessel
            outline={tube}
            body={{ x: BURETTE.x, width: BURETTE.width }}
            level={
              stage === 'empty' ? null : { y: level, x: 60, rx: BURETTE.width / 2 - 0.6, ry: 1 }
            }
            bottom={BURETTE.bottom + 12}
            color={LIQUID.clear}
            line={1.3}
          >
            {stage !== 'empty' && (
              <path
                d={`M${BURETTE.x} ${level} H${right}`}
                stroke="#3f7f96"
                strokeWidth={1}
                data-burette-level
              />
            )}
          </Vessel>
        </g>
        {[0, 1, 2, 3, 4, 5].map((mark) => {
          const y = BURETTE.top + (scale * mark) / 5;
          return (
            <line
              key={mark}
              x1={right}
              y1={y}
              x2={right + 4}
              y2={y}
              stroke={GLASS_LINE}
              strokeWidth={1}
            />
          );
        })}
        <rect
          x={50}
          y={BURETTE.bottom + 5}
          width={20}
          height={4}
          rx={2}
          fill={metal('#4b86a8', 'across')}
        />
        <g data-flask-liquid={inFlask ? (stage === 'pink' ? 'turned' : 'clear') : undefined}>
          <ConicalFlask
            {...FLASK}
            level={inFlask ? 128 : null}
            color={stage === 'pink' ? lighter(LIQUID.turned, 0.4) : LIQUID.clear}
          />
        </g>
      </svg>
    </figure>
  );
}

// -------------------------------------------------------------- the pH meter

/** The bikarglas and the pH-mælir, at each act before the second titration. */
export type MeterStage = 'empty' | 'sample' | 'reading';

interface MeterViewProps {
  stage: MeterStage;
  /** What the meter shows once it stands in the solution. */
  shown: string;
  label: string;
}

export function MeterView({ stage, shown, label }: MeterViewProps) {
  const reads = stage === 'reading';
  return (
    <figure className="mx-auto w-44 phone:w-36" data-meter={stage}>
      <svg viewBox="0 0 150 96" className="h-auto w-full" role="img" aria-label={label}>
        <g data-solution={stage === 'empty' ? undefined : ''}>
          <Beaker
            x={20}
            y={24}
            width={60}
            height={66}
            level={stage === 'empty' ? null : 50}
            color={LIQUID.clear}
          >
            {reads && (
              <rect
                x={48}
                y={12}
                width={8}
                height={62}
                rx={3}
                fill={matte(CASE)}
                stroke="#7d8a94"
              />
            )}
          </Beaker>
        </g>
        {reads ? (
          <path
            d="M98 54 C82 66 62 30 52 12"
            fill="none"
            stroke="#39454e"
            strokeWidth={1.6}
            strokeLinecap="round"
            data-probe="in"
          />
        ) : (
          <g data-probe="out">
            <path
              d="M110 60 C110 70 116 72 120 76"
              fill="none"
              stroke="#39454e"
              strokeWidth={1.6}
            />
            <rect x={100} y={76} width={44} height={8} rx={3} fill={matte(CASE)} stroke="#7d8a94" />
          </g>
        )}
        <rect x={98} y={30} width={46} height={30} rx={4} fill={matte('#4d5963')} />
        <rect
          x={103}
          y={35}
          width={36}
          height={15}
          rx={2}
          fill={reads ? '#e3f0c0' : '#c9d3ae'}
          stroke="#2b343b"
        />
        {reads && (
          <text
            x={121}
            y={46.5}
            textAnchor="middle"
            fontSize={11}
            fontWeight={700}
            fill={INK}
            data-meter-shown
          >
            {shown}
          </text>
        )}
      </svg>
    </figure>
  );
}

// ------------------------------------------------------------------ the curve

interface CurveViewProps {
  /** The readings taken so far. */
  points: MeterReading[];
  /** A volume a line is drawn down the chart at, where a question reads the curve there. */
  mark?: number;
  label: string;
}

const PLOT = { left: 28, right: 290, top: 20, bottom: 132 } as const;
/** The size of the numbers and names on the axes: 10 px or more where the chart is drawn. */
const AXIS_TEXT = 11;
const plotX = (ml: number): number => PLOT.left + ((PLOT.right - PLOT.left) * ml) / CHART.maxMl;
const plotY = (pH: number): number => PLOT.bottom - ((PLOT.bottom - PLOT.top) * pH) / CHART.maxPH;
const steps = (max: number, step: number): number[] =>
  Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);

/** The group's títrunarferill as far as it has been measured, on axes that do not move. */
export function CurveView({ points, mark, label }: CurveViewProps) {
  const path = points.map((point) => `${plotX(point.ml)},${plotY(point.pH)}`).join(' ');
  return (
    <figure
      className="mx-auto w-full max-w-[18rem] phone:max-w-[17rem] lg:mx-0 lg:w-72 lg:shrink-0"
      data-curve={points.length}
    >
      <svg viewBox="0 0 300 164" className="h-auto w-full" role="img" aria-label={label}>
        {steps(CHART.maxPH, CHART.yStep).map((pH) => (
          <g key={pH}>
            <line
              x1={PLOT.left}
              y1={plotY(pH)}
              x2={PLOT.right}
              y2={plotY(pH)}
              stroke={GRID}
              strokeWidth={1}
            />
            <text
              x={PLOT.left - 4}
              y={plotY(pH) + 4}
              textAnchor="end"
              fontSize={AXIS_TEXT}
              fill={AXIS}
            >
              {pH}
            </text>
          </g>
        ))}
        {steps(CHART.maxMl, CHART.xStep).map((ml) => (
          <g key={ml}>
            <line
              x1={plotX(ml)}
              y1={PLOT.bottom}
              x2={plotX(ml)}
              y2={PLOT.bottom + 3}
              stroke={AXIS}
              strokeWidth={1}
            />
            <text
              x={plotX(ml)}
              y={PLOT.bottom + 14}
              textAnchor="middle"
              fontSize={AXIS_TEXT}
              fill={AXIS}
            >
              {ml}
            </text>
          </g>
        ))}
        <path
          d={`M${PLOT.left} ${PLOT.top} V${PLOT.bottom} H${PLOT.right}`}
          fill="none"
          stroke={AXIS}
          strokeWidth={1.2}
        />
        <text
          x={PLOT.left + 2}
          y={10}
          textAnchor="end"
          fontSize={AXIS_TEXT}
          fontWeight={700}
          fill={INK}
        >
          {CHART.yLabel}
        </text>
        <text
          x={PLOT.right}
          y={PLOT.bottom + 28}
          textAnchor="end"
          fontSize={AXIS_TEXT}
          fontWeight={700}
          fill={INK}
        >
          {CHART.xLabel}
        </text>
        {mark !== undefined && (
          <line
            x1={plotX(mark)}
            y1={PLOT.top}
            x2={plotX(mark)}
            y2={PLOT.bottom}
            stroke={AXIS}
            strokeWidth={1}
            strokeDasharray="4 3"
            data-curve-mark
          />
        )}
        <polyline points={path} fill="none" stroke={CURVE} strokeWidth={1.8} />
        {points.map((point) => (
          <circle
            key={point.ml}
            cx={plotX(point.ml)}
            cy={plotY(point.pH)}
            r={2.2}
            fill={CURVE}
            data-curve-point
          />
        ))}
      </svg>
    </figure>
  );
}

// ---------------------------------------------------------------- the strip

interface ReadingStripProps {
  /** A few rows of the group's table, in order. */
  rows: readonly MeterReading[];
}

const CELL = 'border border-warm-200 px-1.5 py-0.5 text-right';
const HEAD = 'text-left font-semibold text-warm-700';

/**
 * The rows of the group's table around the place the question reads off the curve. Under the
 * curve on a phone, one reading to a column. Beside the curve on a laptop, one reading to a
 * row, as in the group's own table, so the verdict under the drawing stays on screen.
 */
export function ReadingStrip({ rows }: ReadingStripProps) {
  const wide = useIsWide();
  if (wide) {
    return (
      <table className="shrink-0 border-collapse text-sm tabular-nums" data-reading-strip="rows">
        <caption className="mb-1 text-xs font-bold uppercase tracking-wide text-warm-600">
          {STRIP.caption}
        </caption>
        <thead>
          <tr>
            <th scope="col" className={`pb-0.5 pr-3 ${HEAD}`}>
              {STRIP.ml}
            </th>
            <th scope="col" className={`pb-0.5 ${HEAD}`}>
              {STRIP.pH}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.ml}>
              <td className={CELL}>{stopText(row.ml)}</td>
              <td className={CELL}>{formatDecimal(row.pH, DECIMALS.pH)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  return (
    <table
      className="mx-auto mt-2 border-collapse text-sm tabular-nums phone:mt-1 phone:text-xs"
      data-reading-strip="columns"
    >
      <caption className="mb-1 text-xs font-bold uppercase tracking-wide text-warm-600">
        {STRIP.caption}
      </caption>
      <tbody>
        <tr>
          <th scope="row" className={`pr-2 ${HEAD}`}>
            {STRIP.ml}
          </th>
          {rows.map((row) => (
            <td key={row.ml} className={CELL}>
              {stopText(row.ml)}
            </td>
          ))}
        </tr>
        <tr>
          <th scope="row" className={`pr-2 ${HEAD}`}>
            {STRIP.pH}
          </th>
          {rows.map((row) => (
            <td key={row.ml} className={CELL}>
              {formatDecimal(row.pH, DECIMALS.pH)}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}
