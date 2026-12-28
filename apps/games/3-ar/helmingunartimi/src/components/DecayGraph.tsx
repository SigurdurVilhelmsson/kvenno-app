import { shareLeft } from '../engine/sundrun';
import { CURVE } from './colors';

const W = 400;
const X0 = 48;
const X1 = W - 14;
const Y1 = 12;

export interface GraphMark {
  time: number;
  color: string;
  /** Lines from the point to both axes. */
  guides?: boolean;
}

interface DecayGraphProps {
  /** What there is at the start, and the half-life in the unit of the time axis. */
  amount: number;
  half: number;
  end: number;
  timeTicks: readonly number[];
  amountTicks: readonly number[];
  timeName: string;
  amountName: string;
  marks?: readonly GraphMark[];
  height?: number;
  label: string;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** How much is left of a sample against time, with its points and the lines to read them by. */
export function DecayGraph({
  amount,
  half,
  end,
  timeTicks,
  amountTicks,
  timeName,
  amountName,
  marks = [],
  height = 220,
  label,
}: DecayGraphProps) {
  const y0 = height - 40;
  const x = (time: number) => r1(X0 + ((X1 - X0) * time) / end);
  const y = (left: number) => r1(y0 - ((y0 - Y1) * left) / amount);
  const at = (time: number) => y(amount * shareLeft(time, half));
  const curve = Array.from({ length: 81 }, (_, i) => (end * i) / 80);
  return (
    <svg
      viewBox={`0 0 ${W} ${height}`}
      className="block h-auto w-full"
      role="img"
      aria-label={label}
    >
      <g aria-hidden="true" fontSize={13} fill="#57534e">
        {amountTicks.map((tick) => (
          <g key={tick}>
            <line x1={X0} x2={X1} y1={y(tick)} y2={y(tick)} stroke="#e7e5e4" />
            <text x={X0 - 6} y={y(tick) + 4} textAnchor="end">
              {tick}
            </text>
          </g>
        ))}
        {timeTicks.map((tick) => (
          <g key={tick}>
            <line x1={x(tick)} x2={x(tick)} y1={Y1} y2={y0} stroke="#e7e5e4" />
            <text x={x(tick)} y={y0 + 17} textAnchor="middle">
              {tick}
            </text>
          </g>
        ))}
        <path d={`M${X0} ${Y1} V${y0} H${X1}`} fill="none" stroke="#78716c" />
        <text x={(X0 + X1) / 2} y={height - 5} textAnchor="middle" fill="#44403c">
          {timeName}
        </text>
        <text
          textAnchor="middle"
          fill="#44403c"
          transform={`translate(12 ${(y0 + Y1) / 2}) rotate(-90)`}
        >
          {amountName}
        </text>
        <polyline
          points={curve.map((time) => `${x(time)},${at(time)}`).join(' ')}
          fill="none"
          stroke={CURVE}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        {marks.map(({ time, color, guides }, i) => (
          <g key={i}>
            {guides && (
              <path
                d={`M${X0} ${at(time)} H${x(time)} V${y0}`}
                fill="none"
                stroke={color}
                strokeWidth={2}
                strokeDasharray="5 4"
              />
            )}
            <circle cx={x(time)} cy={at(time)} r={6} fill={color} stroke="#fff" strokeWidth={1.5} />
          </g>
        ))}
      </g>
    </svg>
  );
}
