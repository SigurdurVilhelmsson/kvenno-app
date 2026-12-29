import { CURVE as LINE_NUCLEI, pointOf } from '../data/ferillinn';
import type { NuclideId } from '../data/masses';
import { CURVE, INK, POINT } from './colors';

const W = 400;
const X0 = 38;
const X1 = W - 10;
const Y1 = 36;
const LAST_A = 240;
const HIGHEST = 1.5;

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A name or a letter at a point of the curve. */
export interface CurveMark {
  id: NuclideId;
  text: string;
  /** Where the text stands from the point, and which way it runs from there. */
  dx?: number;
  dy?: number;
  anchor?: 'start' | 'middle' | 'end';
}

interface BindingCurveProps {
  /** The line through every nucleus of the table. */
  line?: boolean;
  /** Nuclei the student has measured, as points. */
  measured?: readonly NuclideId[];
  /** The nucleus the slider stands on: a dashed line up from its mass number. */
  chosen?: NuclideId;
  marks?: readonly CurveMark[];
  /** The two ways up the curve, by name. */
  ways?: boolean;
  height?: number;
  label: string;
}

/** Binding energy per nucleon against mass number, in 10⁻¹² J, as in every table of the game. */
export function BindingCurve({
  line = false,
  measured = [],
  chosen,
  marks = [],
  ways = false,
  height = 230,
  label,
}: BindingCurveProps) {
  const y0 = height - 40;
  const x = (a: number) => r1(X0 + ((X1 - X0) * a) / LAST_A);
  const y = (energy: number) => r1(y0 - ((y0 - Y1) * energy) / HIGHEST);
  const at = (id: NuclideId) => {
    const { a, energy } = pointOf(id);
    return { x: x(a), y: y(energy) };
  };
  return (
    <svg
      viewBox={`0 0 ${W} ${height}`}
      className="block h-auto w-full"
      role="img"
      aria-label={label}
    >
      <g aria-hidden="true" fontSize={13} fill="#57534e">
        {[0, 0.5, 1, 1.5].map((tick) => (
          <g key={tick}>
            <line x1={X0} x2={X1} y1={y(tick)} y2={y(tick)} stroke="#e7e5e4" />
            <text x={X0 - 6} y={y(tick) + 4} textAnchor="end">
              {tick === 0 ? '0' : tick.toFixed(1).replace('.', ',')}
            </text>
          </g>
        ))}
        {[0, 50, 100, 150, 200].map((tick) => (
          <g key={tick}>
            <line x1={x(tick)} x2={x(tick)} y1={Y1} y2={y0} stroke="#e7e5e4" />
            <text x={x(tick)} y={y0 + 17} textAnchor="middle">
              {tick}
            </text>
          </g>
        ))}
        <path d={`M${X0} ${Y1} V${y0} H${X1}`} fill="none" stroke="#78716c" />
        <text x={(X0 + X1) / 2} y={height - 5} textAnchor="middle" fill="#44403c">
          Massatala
        </text>
        <text x={4} y={14} fill="#44403c">
          Bindiorka á hverja kjarnaeind (10⁻¹² J)
        </text>
        {chosen && (
          <line
            x1={at(chosen).x}
            x2={at(chosen).x}
            y1={Y1}
            y2={y0}
            stroke={POINT}
            strokeWidth={2}
            strokeDasharray="5 4"
          />
        )}
        {line && (
          <polyline
            points={LINE_NUCLEI.map((id) => `${at(id).x},${at(id).y}`).join(' ')}
            fill="none"
            stroke={CURVE}
            strokeWidth={3}
            strokeLinejoin="round"
          />
        )}
        {ways && (
          <g fontWeight={700} fill={POINT}>
            <Way from={{ x: x(16), y: y(0.42) }} to={{ x: x(44), y: y(1.18) }} />
            <text x={x(38)} y={y(0.62)}>
              Samruni
            </text>
            <Way from={{ x: x(232), y: y(1) }} to={{ x: x(140), y: y(1.2) }} />
            <text x={x(186)} y={y(0.88)} textAnchor="middle">
              Klofnun
            </text>
          </g>
        )}
        {measured.map((id) => (
          <circle
            key={id}
            cx={at(id).x}
            cy={at(id).y}
            r={5.5}
            fill={id === chosen ? POINT : CURVE}
            stroke="#fff"
            strokeWidth={1.5}
            data-point={id}
          />
        ))}
        {marks.map(({ id, text, dx = 0, dy = -10, anchor = 'middle' }) => (
          <g key={id}>
            <circle
              cx={at(id).x}
              cy={at(id).y}
              r={5.5}
              fill={POINT}
              stroke="#fff"
              strokeWidth={1.5}
            />
            <text
              x={at(id).x + dx}
              y={at(id).y + dy}
              textAnchor={anchor}
              fontSize={14}
              fontWeight={800}
              fill={INK}
              stroke="#fff"
              strokeWidth={4}
              strokeLinejoin="round"
              paintOrder="stroke"
            >
              {text}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

interface Point {
  x: number;
  y: number;
}

function Way({ from, to }: { from: Point; to: Point }) {
  const turn = Math.atan2(to.y - from.y, to.x - from.x);
  const wing = (by: number) =>
    `${r1(to.x - 11 * Math.cos(turn + by))} ${r1(to.y - 11 * Math.sin(turn + by))}`;
  return (
    <path
      d={`M${from.x} ${from.y} L${to.x} ${to.y} M${wing(0.5)} L${to.x} ${to.y} L${wing(-0.5)}`}
      fill="none"
      stroke={POINT}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
