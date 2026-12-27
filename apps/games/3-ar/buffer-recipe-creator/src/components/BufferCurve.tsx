import { formatDecimal } from '@shared/utils';

import {
  V_CAPACITY_ACID,
  V_CAPACITY_BASE,
  V_MAX,
  pHAfter,
  type Glass,
  type Reagent,
} from '../engine/naermynd';

/**
 * pH against the reagent added, for both glasses, drawn as far as the volume
 * added so far. Both curves come from `pHAfter`, the function the meters read.
 */

const COLOR: Record<Glass, string> = { buffer: '#7c3aed', water: '#0284c7' };

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * The drawing's own size, near the size it is shown at, so its writing stays readable:
 * `low` is the one that stands beside the table on a laptop, where the first drawing was
 * shrunk until its numbers were 7 px tall.
 */
const SIZE = {
  tall: { W: 320, H: 224, labels: [0, 2, 4, 6, 8, 10, 12, 14] },
  low: { W: 300, H: 152, labels: [0, 4, 8, 12] },
};
const PAD = { left: 30, right: 10, top: 22, bottom: 38 };
const FONT = 12;

function scales(size: { W: number; H: number }) {
  return {
    x: (v: number) => PAD.left + (v / V_MAX) * (size.W - PAD.left - PAD.right),
    y: (pH: number) => PAD.top + ((14 - pH) / 14) * (size.H - PAD.top - PAD.bottom),
  };
}

type Scales = ReturnType<typeof scales>;

function path({ x, y }: Scales, glass: Glass, reagent: Reagent, upTo: number): string {
  const points: string[] = [];
  const n = 70;
  for (let i = 0; i <= n; i++) {
    const v = (upTo * i) / n;
    points.push(`${r1(x(v))},${r1(y(pHAfter(glass, reagent, v)))}`);
  }
  return `M ${points.join(' L ')}`;
}

export function BufferCurve({
  reagent,
  volume,
  low = false,
}: {
  reagent: Reagent;
  volume: number;
  /** The lower drawing, for the laptop layout. */
  low?: boolean;
}) {
  const size = low ? SIZE.low : SIZE.tall;
  const { W, H } = size;
  const at = scales(size);
  const { x, y } = at;
  const capacity = reagent === 'HCl' ? V_CAPACITY_ACID : V_CAPACITY_BASE;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto"
      role="img"
      aria-label={`pH beggja glasa á móti ${reagent === 'HCl' ? 'saltsýru' : 'natríumhýdroxíði'} sem bætt hefur verið við, upp að ${formatDecimal(volume, 2)} mL.`}
      data-live
    >
      {/* Axes and grid. */}
      {[0, 2, 4, 6, 8, 10, 12, 14].map((p) => (
        <g key={p}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(p)} y2={y(p)} stroke="#e7e5e4" />
          {size.labels.includes(p) && (
            <text x={PAD.left - 6} y={y(p) + 4} fontSize={FONT} textAnchor="end" fill="#57534e">
              {p}
            </text>
          )}
        </g>
      ))}
      {[0, 1, 2, 3].map((v) => (
        <text
          key={v}
          x={x(v)}
          y={H - PAD.bottom + 15}
          fontSize={FONT}
          textAnchor="middle"
          fill="#57534e"
        >
          {v}
        </text>
      ))}
      <text
        x={(PAD.left + W - PAD.right) / 2}
        y={H - 5}
        fontSize={FONT}
        textAnchor="middle"
        fill="#57534e"
      >
        Rúmmál {reagent === 'HCl' ? 'saltsýru' : 'natríumhýdroxíðs'} (mL)
      </text>
      <text x={PAD.left - 6} y={12} fontSize={FONT} textAnchor="end" fill="#57534e">
        pH
      </text>

      {/* Where the buffer's base (or acid) runs out. */}
      <line
        x1={x(capacity)}
        x2={x(capacity)}
        y1={PAD.top}
        y2={H - PAD.bottom}
        stroke="#78716c"
        strokeDasharray="4 3"
      />

      {(['water', 'buffer'] as const).map((g) => (
        <g key={g}>
          {volume > 0 && (
            <path
              d={path(at, g, reagent, volume)}
              fill="none"
              stroke={COLOR[g]}
              strokeWidth={2.5}
            />
          )}
          <circle cx={x(volume)} cy={y(pHAfter(g, reagent, volume))} r={4} fill={COLOR[g]} />
        </g>
      ))}
    </svg>
  );
}

/** What the two colours and the dashed line are. */
export function BufferCurveKey() {
  return (
    <ul className="flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-xs text-warm-700">
      {(['buffer', 'water'] as const).map((g) => (
        <li key={g} className="flex items-center gap-1">
          <svg width="16" height="8" aria-hidden="true">
            <line x1="0" x2="16" y1="4" y2="4" stroke={COLOR[g]} strokeWidth="2.5" />
          </svg>
          {g === 'buffer' ? 'Stuðpúði' : 'Hreint vatn'}
        </li>
      ))}
      <li className="flex items-center gap-1">
        <svg width="4" height="14" aria-hidden="true">
          <line x1="2" x2="2" y1="0" y2="14" stroke="#78716c" strokeDasharray="4 3" />
        </svg>
        hér er stuðpúðinn búinn
      </li>
    </ul>
  );
}

export const CURVE_COLOR = COLOR;
