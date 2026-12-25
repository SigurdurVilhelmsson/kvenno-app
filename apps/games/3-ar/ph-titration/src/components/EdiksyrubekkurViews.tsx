import { useId } from 'react';

import { formatDecimal, useIsWide } from '@shared/utils';

import { CHART, LIQUID, STRIP, stopText } from '../data/ediksyrubekkur';
import { DECIMALS, type MeterReading } from '../utils/ediksyrubekkur';

// Drawing colours. The solutions keep their own: everything is colourless until the litvísir
// turns. No colour here marks an answer right or wrong.
const GLASS = '#64748b';
const INK = '#1c1917';
const STAND = '#cbd5e1';
const CASE = '#e2e8f0';
const CURVE = '#4338ca';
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
const FLASK_OUTLINE = 'M52 100 V112 L30 140 Q28 146 34 146 H86 Q92 146 90 140 L68 112 V100';

export function TitrationView({ stage, drained, label }: TitrationViewProps) {
  const clip = useId();
  const scale = BURETTE.bottom - BURETTE.top;
  const level = BURETTE.top + scale * drained;
  const inFlask = stage === 'sample' || stage === 'pink';
  return (
    <figure className="mx-auto w-28 phone:w-20" data-titration={stage}>
      <svg viewBox="0 0 120 150" className="h-auto w-full" role="img" aria-label={label}>
        <defs>
          <clipPath id={clip}>
            <path d={`${FLASK_OUTLINE} Z`} />
          </clipPath>
        </defs>
        <line x1={100} y1={4} x2={100} y2={146} stroke={STAND} strokeWidth={3} />
        <line x1={88} y1={146} x2={112} y2={146} stroke={STAND} strokeWidth={3} />
        <line x1={64} y1={30} x2={100} y2={30} stroke={STAND} strokeWidth={3} />
        {stage !== 'empty' && (
          <rect
            x={BURETTE.x}
            y={level}
            width={BURETTE.width}
            height={BURETTE.bottom - level + 6}
            fill={LIQUID.clear}
            data-burette-liquid
          />
        )}
        <path
          d={`M${BURETTE.x} ${BURETTE.top} V${BURETTE.bottom + 4} L${BURETTE.x + 3} ${BURETTE.bottom + 12} H${BURETTE.x + 7} L${BURETTE.x + 10} ${BURETTE.bottom + 4} V${BURETTE.top}`}
          fill="none"
          stroke={GLASS}
          strokeWidth={1.4}
        />
        {[0, 1, 2, 3, 4, 5].map((mark) => {
          const y = BURETTE.top + (scale * mark) / 5;
          return (
            <line
              key={mark}
              x1={BURETTE.x + BURETTE.width}
              y1={y}
              x2={BURETTE.x + BURETTE.width + 4}
              y2={y}
              stroke={GLASS}
              strokeWidth={1}
            />
          );
        })}
        {stage !== 'empty' && (
          <line
            x1={BURETTE.x}
            y1={level}
            x2={BURETTE.x + BURETTE.width}
            y2={level}
            stroke={INK}
            strokeWidth={1}
            data-burette-level
          />
        )}
        <rect x={50} y={BURETTE.bottom + 5} width={20} height={4} rx={1} fill={GLASS} />
        {inFlask && (
          <rect
            x={26}
            y={128}
            width={70}
            height={20}
            fill={stage === 'pink' ? LIQUID.turned : LIQUID.clear}
            fillOpacity={stage === 'pink' ? 0.45 : 1}
            clipPath={`url(#${clip})`}
            data-flask-liquid={stage === 'pink' ? 'turned' : 'clear'}
          />
        )}
        <path d={FLASK_OUTLINE} fill="none" stroke={GLASS} strokeWidth={1.6} />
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
        {stage !== 'empty' && (
          <rect x={21} y={50} width={58} height={39} fill={LIQUID.clear} data-solution />
        )}
        <path d="M20 24 V90 H80 V24" fill="none" stroke={GLASS} strokeWidth={1.8} />
        <line x1={14} y1={24} x2={20} y2={24} stroke={GLASS} strokeWidth={1.8} />
        {stage !== 'empty' && (
          <line x1={20} y1={50} x2={80} y2={50} stroke={GLASS} strokeWidth={0.8} />
        )}
        <rect x={98} y={30} width={46} height={30} rx={4} fill={CASE} stroke={GLASS} />
        <rect x={103} y={35} width={36} height={14} rx={2} fill="#ffffff" stroke={GLASS} />
        {reads && (
          <text
            x={121}
            y={46}
            textAnchor="middle"
            fontSize={11}
            fontWeight={700}
            fill={INK}
            data-meter-shown
          >
            {shown}
          </text>
        )}
        {reads ? (
          <g data-probe="in">
            <path d="M98 54 C82 66 62 30 52 12" fill="none" stroke={GLASS} strokeWidth={1.2} />
            <rect x={48} y={12} width={8} height={62} rx={3} fill={CASE} stroke={GLASS} />
          </g>
        ) : (
          <g data-probe="out">
            <path d="M110 60 C110 70 116 72 120 76" fill="none" stroke={GLASS} strokeWidth={1.2} />
            <rect x={100} y={76} width={44} height={8} rx={3} fill={CASE} stroke={GLASS} />
          </g>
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

const PLOT = { left: 26, right: 292, top: 12, bottom: 136 } as const;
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
            <text x={PLOT.left - 4} y={plotY(pH) + 3} textAnchor="end" fontSize={8} fill={AXIS}>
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
            <text x={plotX(ml)} y={PLOT.bottom + 12} textAnchor="middle" fontSize={8} fill={AXIS}>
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
        <text x={PLOT.left - 4} y={8} textAnchor="end" fontSize={9} fontWeight={700} fill={INK}>
          {CHART.yLabel}
        </text>
        <text
          x={PLOT.right}
          y={PLOT.bottom + 24}
          textAnchor="end"
          fontSize={9}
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
        <polyline points={path} fill="none" stroke={CURVE} strokeWidth={1.4} />
        {points.map((point) => (
          <circle
            key={point.ml}
            cx={plotX(point.ml)}
            cy={plotY(point.pH)}
            r={1.8}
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
