import { concentrationAt, halfLife, type Order } from '../engine/rate-laws';

export const ORDERS: readonly Order[] = [0, 1, 2];

/**
 * The three colours tell three lines apart and mean nothing else, so none of them is the green or
 * the red of a verdict.
 */
export const ORDER_COLOR: Record<Order, string> = { 0: '#7c3aed', 1: '#0f766e', 2: '#c2410c' };

/** The axes stand still, so a curve moves when a slider does. */
export const GRAPH = { maxA: 2, maxT: 60 } as const;

const WIDTH = 340;
const HEIGHT = 240;
const LEFT = 48;
const RIGHT = 328;
const TOP = 12;
const BOTTOM = 196;

const x = (t: number) => LEFT + (t / GRAPH.maxT) * (RIGHT - LEFT);
const y = (A: number) => BOTTOM - (A / GRAPH.maxA) * (BOTTOM - TOP);

/** The curve at every half second, so that zero order turns where it runs out. */
const curve = (A0: number, k: number, order: Order) =>
  Array.from({ length: 2 * GRAPH.maxT + 1 }, (_, i) => i / 2)
    .map(
      (t, i) =>
        `${i === 0 ? 'M' : 'L'}${x(t).toFixed(1)} ${y(concentrationAt(t, A0, k, order)).toFixed(1)}`
    )
    .join(' ');

/** When a half and a quarter are left: the first half-life, and the next one after it. */
export function halvings(A0: number, k: number, order: Order): { t: number; A: number }[] {
  const first = halfLife(A0, k, order);
  return [
    { t: first, A: A0 / 2 },
    { t: first + halfLife(A0 / 2, k, order), A: A0 / 4 },
  ];
}

export interface ConcentrationTimeGraphProps {
  /** Initial concentration [A]₀ in M. */
  A0: number;
  /** The rate constant, the same number at every order. */
  k: number;
  /** The order the student has chosen. */
  order: Order;
}

/**
 * [A] against time at the three orders, from the same [A]₀ and the same number for k. All three
 * curves are drawn, the chosen one bold with a point where a half and a quarter are left; the
 * distances between the points on the time axis are the half-lives the text beside it gives.
 */
export function ConcentrationTimeGraph({ A0, k, order }: ConcentrationTimeGraphProps) {
  const points = halvings(A0, k, order).filter(({ t }) => t <= GRAPH.maxT);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="block h-auto w-full rounded-lg bg-warm-50"
      role="img"
      aria-label={`Graf af styrk á móti tíma við 0., 1. og 2. stig. Ferillinn fyrir ${order}. stig er feitur.`}
    >
      {[0, 0.5, 1, 1.5, 2].map((A) => (
        <g key={A}>
          <line x1={LEFT} y1={y(A)} x2={RIGHT} y2={y(A)} stroke="#e8e4df" />
          <text x={LEFT - 6} y={y(A) + 4} textAnchor="end" fontSize="13" className="fill-warm-600">
            {String(A).replace('.', ',')}
          </text>
        </g>
      ))}
      {[0, 10, 20, 30, 40, 50, 60].map((t) => (
        <g key={t}>
          <line x1={x(t)} y1={BOTTOM} x2={x(t)} y2={BOTTOM + 5} stroke="#7a7168" />
          <text
            x={x(t)}
            y={BOTTOM + 18}
            textAnchor="middle"
            fontSize="13"
            className="fill-warm-600"
          >
            {t}
          </text>
        </g>
      ))}
      <line x1={LEFT} y1={TOP} x2={LEFT} y2={BOTTOM} stroke="#7a7168" strokeWidth="2" />
      <line x1={LEFT} y1={BOTTOM} x2={RIGHT} y2={BOTTOM} stroke="#7a7168" strokeWidth="2" />
      <text
        x={12}
        y={(TOP + BOTTOM) / 2}
        textAnchor="middle"
        fontSize="13"
        transform={`rotate(-90, 12, ${(TOP + BOTTOM) / 2})`}
        className="fill-warm-700"
      >
        [A] (M)
      </text>
      <text
        x={(LEFT + RIGHT) / 2}
        y={HEIGHT - 6}
        textAnchor="middle"
        fontSize="13"
        className="fill-warm-700"
      >
        Tími (s)
      </text>

      {/* The chosen curve last, so that it lies on top */}
      {[...ORDERS]
        .sort((a, b) => Number(a === order) - Number(b === order))
        .map((own) => (
          <path
            key={own}
            data-order={own}
            d={curve(A0, k, own)}
            fill="none"
            stroke={ORDER_COLOR[own]}
            strokeWidth={own === order ? 3.5 : 1.5}
            strokeLinejoin="round"
          />
        ))}
      {points.map(({ t, A }) => (
        <g key={A} data-halving={t}>
          <line
            x1={x(t)}
            y1={y(A)}
            x2={x(t)}
            y2={BOTTOM}
            stroke="#44403c"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <circle cx={x(t)} cy={y(A)} r="5" fill="#44403c" stroke="#ffffff" strokeWidth="2" />
        </g>
      ))}
    </svg>
  );
}
