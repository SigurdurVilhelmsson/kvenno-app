import { ball, liquid, metal } from '@shared/components';

import { GOAL, LIMIT, RODS } from '../data/kedja';
import { CURVE, FUEL, POINT, ROD } from './colors';

const W = 400;
const H = 188;
const X0 = 178;
const X1 = W - 8;
const Y0 = 150;
const Y1 = 22;
/** Steps the graph has room for: the last of them once there are more. */
const SHOWN = 12;

const r1 = (n: number) => Math.round(n * 10) / 10;

/** The core of a small reactor with its rods, and its power step by step. */
export function AflGraf({
  rods,
  powers,
  label,
}: {
  rods: number;
  powers: readonly number[];
  label: string;
}) {
  const first = Math.max(0, powers.length - SHOWN);
  const shown = powers.slice(first);
  const x = (i: number) => r1(X0 + 8 + ((X1 - X0 - 16) * i) / (SHOWN - 1));
  const y = (power: number) =>
    r1(Y0 - ((Y0 - Y1) * Math.min(power, LIMIT * 1.06)) / (LIMIT * 1.06));
  const now = shown.length - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={label}>
      <g aria-hidden="true">
        <rect x={10} y={58} width={122} height={118} rx={12} fill={metal('#94a3ad')} />
        <rect x={16} y={66} width={110} height={104} rx={8} fill={liquid('#7cc4e8')} />
        {Array.from({ length: RODS + 1 }, (_, i) => (
          <rect key={i} x={23 + i * 22} y={94} width={8} height={68} rx={2} fill={metal(FUEL)} />
        ))}
        {Array.from({ length: RODS }, (_, i) => {
          const inside = i < rods;
          return (
            <rect
              key={i}
              x={34.5 + i * 22}
              y={inside ? 72 : 6}
              width={7}
              height={88}
              rx={2}
              fill={metal(ROD)}
              data-rod={inside ? 'inni' : 'uti'}
            />
          );
        })}
      </g>
      <g aria-hidden="true" fontSize={13} fill="#57534e">
        <text x={X0 - 34} y={12} fill="#44403c">
          Afl (MW)
        </text>
        {[0, 100, GOAL, 300, 400, LIMIT].map((tick) => (
          <g key={tick}>
            <line
              x1={X0}
              x2={X1}
              y1={y(tick)}
              y2={y(tick)}
              stroke={tick === LIMIT ? '#dc2626' : tick === GOAL ? POINT : '#e7e5e4'}
              strokeWidth={tick === LIMIT || tick === GOAL ? 1.8 : 1}
              strokeDasharray={tick === GOAL ? '5 4' : undefined}
            />
            <text x={X0 - 6} y={y(tick) + 4} textAnchor="end">
              {tick}
            </text>
          </g>
        ))}
        <path d={`M${X0} ${Y1} V${Y0} H${X1}`} fill="none" stroke="#78716c" />
        <text x={(X0 + X1) / 2} y={H - 5} textAnchor="middle" fill="#44403c">
          Skref
        </text>
        {shown.map((_, i) =>
          (first + i) % 2 === 0 ? (
            <text key={i} x={x(i)} y={Y0 + 17} textAnchor="middle">
              {first + i}
            </text>
          ) : null
        )}
        <polyline
          points={shown.map((power, i) => `${x(i)},${y(power)}`).join(' ')}
          fill="none"
          stroke={CURVE}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <circle cx={x(now)} cy={y(shown[now])} r={6} fill={ball(CURVE)} stroke="#fff" />
      </g>
    </svg>
  );
}
