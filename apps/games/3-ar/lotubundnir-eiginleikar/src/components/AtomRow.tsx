import { Ball } from '@shared/components';

/**
 * Atoms and ions side by side as balls, all to one scale and standing on one line, with what
 * each is called under it. A ball whose size is what the student is asked about is an orange
 * question mark until the answer is out.
 */

export interface RowBall {
  /** What stands under it. */
  name: string;
  /** Radius in pm. */
  pm: number;
  color: string;
  /** A second line under the name. */
  value?: string;
  /** Its size is the question: drawn as a question mark. */
  asked?: boolean;
}

export const ATOM_COLOR = {
  metal: '#a78bfa',
  nonmetal: '#2dd4bf',
  gas: '#cbd5e1',
} as const;

const W = 400;
const PAD = 8;

interface AtomRowProps {
  balls: readonly RowBall[];
  /** What the picture shows, in words, the open part as `það sem spurt er um`. */
  label: string;
  /** Pixels for each pm where the drawing is 400 wide. The largest that fits when left out. */
  scale?: number;
}

export function AtomRow({ balls, label, scale }: AtomRowProps) {
  const breadth = balls.reduce((sum, b) => sum + 2 * b.pm, 0);
  const largest = Math.max(...balls.map((b) => b.pm));
  const gap = 5;
  const fits = (W - 2 * PAD - gap * (balls.length - 1)) / breadth;
  const k = Math.min(scale ?? 0.4, fits);
  const spare = W - 2 * PAD - breadth * k;
  const space = spare / balls.length;
  const base = 6 + 2 * largest * k;
  const values = balls.some((b) => b.value !== undefined);
  const height = base + (values ? 38 : 20);
  let at = PAD;
  return (
    <svg
      viewBox={`0 0 ${W} ${height}`}
      className="block h-auto w-full"
      role="img"
      aria-label={label}
      data-atom-row
    >
      {balls.map((b) => {
        const r = b.pm * k;
        const x = at + space / 2 + r;
        at += space + 2 * r;
        return (
          <g key={b.name} data-ball={b.name} data-pm={b.asked ? undefined : b.pm}>
            {b.asked ? (
              <text
                x={x}
                y={base - 6}
                fontSize={34}
                fontWeight={800}
                textAnchor="middle"
                fill="#c2410c"
              >
                ?
              </text>
            ) : (
              <Ball x={x} y={base - r} r={r} color={b.color} />
            )}
            <text
              x={x}
              y={base + 15}
              fontSize={14}
              fontWeight={600}
              textAnchor="middle"
              fill="#44403c"
            >
              {b.name}
            </text>
            {b.value !== undefined && (
              <text
                x={x}
                y={base + 33}
                fontSize={15}
                fontWeight={700}
                textAnchor="middle"
                fill="#1c1917"
              >
                {b.value}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
