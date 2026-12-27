import type { ShiftDirection } from '../types';
import type { QuotientStory } from '../utils/quotient';

/**
 * Where Q and K stand after the stress, on one axis from smaller to larger.
 *
 * The one the stress left alone stands in the middle and the other has moved away from it, always
 * by the same distance: the picture says which is larger and not by how much, and the line under
 * it says so. The dotted arrow is the stress, the solid one the shift that follows, from Q to K.
 * That arrow points the way the equilibrium shifts, since a shift to the right makes Q larger.
 */

const WIDTH = 320;
const HEIGHT = 112;
const MIDDLE = WIDTH / 2;
const APART = 100;
const AXIS = 62;

/** K as Jafnvægisfastinn draws it, a dashed dark line. */
const K_COLOR = '#44403c';
const Q_COLOR = '#4338ca';
const GREY = '#78716c';

function Arrow({
  from,
  to,
  y,
  color,
  dotted = false,
}: {
  from: number;
  to: number;
  y: number;
  color: string;
  dotted?: boolean;
}) {
  const way = Math.sign(to - from);
  return (
    <g>
      <line
        x1={from}
        x2={to - way * 7}
        y1={y}
        y2={y}
        stroke={color}
        strokeWidth={dotted ? 1.75 : 2.5}
        strokeDasharray={dotted ? '2 3.5' : undefined}
      />
      <polygon
        points={`${to},${y} ${to - way * 8},${y - 4.5} ${to - way * 8},${y + 4.5}`}
        fill={color}
      />
    </g>
  );
}

export function QKAxis({
  story,
  direction,
  numbers,
}: {
  story: QuotientStory;
  direction: ShiftDirection;
  /** The two values as printed, where the game has them. */
  numbers: { q: string; k: string } | null;
}) {
  // Q lies under K before a shift to the right, and over it before one to the left.
  const side = direction === 'right' ? -1 : direction === 'left' ? 1 : 0;
  const qAt = MIDDLE + (story.moved === 'K' ? 0 : side * APART);
  const kAt = MIDDLE - (story.moved === 'K' ? side * APART : 0);
  const movedTo = story.moved === 'K' ? kAt : qAt;
  // Two long numbers would meet between the marks, so the outer one then starts at the edge.
  const long = (numbers?.q.length ?? 0) + (numbers?.k.length ?? 0) > 14;
  const place = (at: number) =>
    long && at < MIDDLE
      ? { x: 4, textAnchor: 'start' as const }
      : long && at > MIDDLE
        ? { x: WIDTH - 4, textAnchor: 'end' as const }
        : { x: at, textAnchor: 'middle' as const };
  const shiftWord = direction === 'right' ? 'hliðrun til hægri' : 'hliðrun til vinstri';
  const label =
    direction === 'none'
      ? 'Ás frá minna til stærra. Q og K standa á sama stað: engin hliðrun verður.'
      : `Ás frá minna til stærra. ${story.relation}: álagið færði ${story.moved}. Ör frá Q að K sýnir ${shiftWord}.`;

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="mx-auto block h-auto w-full max-w-md"
      role="img"
      aria-label={label}
      data-qk-axis={story.relation}
    >
      <line x1={8} x2={WIDTH - 8} y1={AXIS} y2={AXIS} stroke="#a8a29e" strokeWidth={1.5} />
      <text x={8} y={AXIS + 15} fontSize={11} fill={GREY}>
        minna
      </text>
      <text x={WIDTH - 8} y={AXIS + 15} fontSize={11} textAnchor="end" fill={GREY}>
        stærra
      </text>

      <line
        x1={kAt}
        x2={kAt}
        y1={AXIS - 14}
        y2={AXIS + 14}
        stroke={K_COLOR}
        strokeWidth={2.5}
        strokeDasharray="5 3"
      />
      <circle cx={qAt} cy={AXIS} r={6.5} fill={Q_COLOR} />

      {direction === 'none' ? (
        <text
          x={MIDDLE}
          y={AXIS - 21}
          fontSize={13}
          fontWeight={700}
          textAnchor="middle"
          fill={K_COLOR}
        >
          Q = K{numbers ? ` = ${numbers.k}` : ''}
        </text>
      ) : (
        <>
          <text {...place(qAt)} y={AXIS - 21} fontSize={13} fontWeight={700} fill={Q_COLOR}>
            Q{numbers ? ` = ${numbers.q}` : ''}
          </text>
          <text {...place(kAt)} y={AXIS - 21} fontSize={13} fontWeight={700} fill={K_COLOR}>
            K{numbers ? ` = ${numbers.k}` : ''}
          </text>
          <Arrow from={MIDDLE} to={movedTo} y={22} color={GREY} dotted />
          <text
            x={(MIDDLE + movedTo) / 2}
            y={13}
            fontSize={11.5}
            textAnchor="middle"
            fill="#57534e"
          >
            álagið breytir {story.moved}
          </text>
          <Arrow from={qAt} to={kAt} y={AXIS + 25} color={Q_COLOR} />
          <text
            x={(qAt + kAt) / 2}
            y={AXIS + 42}
            fontSize={12}
            fontWeight={600}
            textAnchor="middle"
            fill={Q_COLOR}
          >
            {shiftWord}
          </text>
        </>
      )}
    </svg>
  );
}
