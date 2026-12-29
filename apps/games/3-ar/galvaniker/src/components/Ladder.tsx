import { E, reads, volts } from '@shared/engine/potentials';

import { HALF, type HalfId } from '../engine/ker';

const W = 400;
const TOP = 26;
const BOTTOM = 26;

export interface Gap {
  from: HalfId;
  to: HalfId;
  /** What is written beside it. `null` is what the student is asked about. */
  text: string | null;
}

interface LadderProps {
  rungs: readonly HalfId[];
  gaps: readonly Gap[];
  /** Which rung has the zero. Without one the rungs carry no number. */
  zero?: HalfId;
  height?: number;
  label: string;
}

const NAME: Partial<Record<HalfId, string>> = { H2: 'vetni' };
const nameOf = (id: HalfId) => NAME[id] ?? HALF[id].name;

/**
 * Which column each gap is drawn in: gaps that only meet at a rung share one, so that they stand
 * on top of each other, and one that runs beside another takes the next.
 */
function lanesOf(gaps: readonly Gap[]): number[] {
  const span = ({ from, to }: Gap) =>
    [E(HALF[from].couple), E(HALF[to].couple)].sort((a, b) => a - b);
  const lanes: number[] = [];
  gaps.forEach((gap, i) => {
    const [low, high] = span(gap);
    let lane = 0;
    const taken = () =>
      gaps.slice(0, i).some((other, j) => {
        const [a, b] = span(other);
        return lanes[j] === lane && a < high && low < b;
      });
    while (taken()) lane += 1;
    lanes.push(lane);
  });
  return lanes;
}

/** The value of a rung when `zero` has the zero. */
export const seenFrom = (id: HalfId, zero: HalfId): number =>
  Math.round((E(HALF[id].couple) - E(HALF[zero].couple)) * 100) / 100;

/**
 * Half-cells as rungs of a ladder, each as high as its E°, and the gaps between them as a
 * voltmeter shows them. The rungs never move: only the numbers do, with the zero.
 */
export function Ladder({ rungs, gaps, zero, height = 230, label }: LadderProps) {
  const values = rungs.map((id) => E(HALF[id].couple));
  const low = Math.min(...values);
  const high = Math.max(...values);
  const y = (id: HalfId) =>
    height - BOTTOM - ((E(HALF[id].couple) - low) / (high - low)) * (height - TOP - BOTTOM);

  const lanes = lanesOf(gaps);

  return (
    <svg
      viewBox={`0 0 ${W} ${height}`}
      className="block h-auto w-full"
      role="img"
      aria-label={label}
    >
      <g aria-hidden="true">
        <line
          x1={96}
          x2={96}
          y1={y(rungs[0]) - 14}
          y2={height - 12}
          stroke="#d6d3d1"
          strokeWidth={6}
        />
        <line
          x1={196}
          x2={196}
          y1={y(rungs[0]) - 14}
          y2={height - 12}
          stroke="#d6d3d1"
          strokeWidth={6}
        />
        {rungs.map((id) => {
          const own = zero === id;
          return (
            <g key={id}>
              <line
                x1={92}
                x2={200}
                y1={y(id)}
                y2={y(id)}
                stroke={own ? '#c2410c' : '#78716c'}
                strokeWidth={6}
                strokeLinecap="round"
              />
              <text
                x={82}
                y={y(id) + 5}
                fontSize={16}
                fontWeight={600}
                textAnchor="end"
                fill="#1c1917"
              >
                {nameOf(id)}
              </text>
              {zero && (
                <text
                  x={212}
                  y={y(id) + 5}
                  fontSize={16}
                  fontWeight={own ? 800 : 600}
                  fill={own ? '#c2410c' : '#1c1917'}
                  data-rung={id}
                >
                  {volts(seenFrom(id, zero))}
                </text>
              )}
            </g>
          );
        })}
        {gaps.map(({ from, to, text }, i) => {
          const at = (zero ? 300 : 222) + lanes[i] * 72;
          const a = y(from) - 4;
          const b = y(to) + 4;
          const color = text === null ? '#c2410c' : '#57534e';
          return (
            <g key={`${from}-${to}`} stroke={color} fill="none" strokeWidth={2}>
              <path d={`M${at - 6} ${a} H${at} V${b} H${at - 6}`} />
              <text
                x={at + 6}
                y={(a + b) / 2 + 5}
                fontSize={16}
                fontWeight={700}
                fill={text === null ? color : '#44403c'}
                stroke="none"
              >
                {text ?? '?'}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** `1,10 V`: the gap between two rungs, whichever has the zero. */
export const gapText = (from: HalfId, to: HalfId): string =>
  reads(Math.abs(E(HALF[to].couple) - E(HALF[from].couple)));
