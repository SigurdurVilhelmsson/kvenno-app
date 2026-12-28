import type { Shape } from '../data/forms-practice';
import { describe } from '../data/forms-practice';
import { groupLabel, type DoubleBond, type OnCarbon, type RingForm } from '../utils/spatial';

/**
 * A double bond with its four groups, or a ring seen from the side with what stands above and
 * below it, as the class's booklet draws them. A picture only: where the groups are pressed,
 * `PriorityPicker` draws the same double bond with buttons.
 */

const INK = 'stroke-warm-600';
const FONT = 14;

/** About how wide a formula is written, for the picture's own width. */
const widthOf = (label: string) =>
  [...label].reduce((sum, char) => sum + (/[A-Z]/.test(char) ? 11.5 : 7), 0);

function BondPicture({ bond, marked }: { bond: DoubleBond; marked?: MarkedGroups }) {
  const labels = {
    left: bond.left.map((group) => groupLabel(group, 'left')),
    right: bond.right.map((group) => groupLabel(group)),
  };
  // The letter that bonds stands at the end of its line, so the rest of the group reaches out
  // past it. Each side takes the room its own groups need.
  const reach = (side: 'left' | 'right') => Math.max(...labels[side].map(widthOf)) - 5;
  const half = 16;
  const out = 21;
  const cx = half + out + reach('left');
  const width = cx + half + out + reach('right');
  const height = 84;
  const cy = height / 2;
  const rise = 26;
  const side = (at: 'left' | 'right') => {
    const sign = at === 'left' ? -1 : 1;
    const carbon = cx + sign * half;
    return labels[at].map((label, index) => {
      const y = index === 0 ? cy - rise : cy + rise;
      const x = carbon + sign * out;
      const on = marked?.[at] === index;
      return (
        <g key={`${at}-${index}`}>
          <line
            x1={carbon + sign * 8}
            y1={cy + (index === 0 ? -8 : 8)}
            x2={x - sign * 3}
            y2={y + (index === 0 ? 9 : -9)}
            className={INK}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <text
            x={x - sign * 5}
            y={y}
            dominantBaseline="central"
            textAnchor={at === 'left' ? 'end' : 'start'}
            fontSize={FONT}
            className={on ? 'fill-teal-700 font-bold' : 'fill-warm-900 font-semibold'}
            textDecoration={on ? 'underline' : undefined}
          >
            {label}
          </text>
        </g>
      );
    });
  };
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className="mx-auto block h-auto max-w-full"
    >
      {side('left')}
      {side('right')}
      {[-3, 3].map((dy) => (
        <line
          key={dy}
          x1={cx - half + 8}
          x2={cx + half - 8}
          y1={cy + dy}
          y2={cy + dy}
          className={INK}
          strokeWidth={2}
        />
      ))}
      {[-half, half].map((dx) => (
        <text
          key={dx}
          x={cx + dx}
          y={cy}
          dominantBaseline="central"
          textAnchor="middle"
          fontSize={FONT}
          className="fill-warm-900 font-semibold"
        >
          C
        </text>
      ))}
    </svg>
  );
}

/** The angle of carbon 1, so that every ring has a level edge towards the reader. */
const FIRST_ANGLE: Record<RingForm['size'], number> = { 4: 45, 5: 54, 6: 60 };

function RingPicture({ ring }: { ring: RingForm }) {
  const [rx, ry] = [44, 17];
  const [width, height] = [132, 92];
  const [cx, cy] = [width / 2 - 8, height / 2];
  // Every group ends clear of the ring, so its letters never stand on the far edge.
  const stand = ry + 11;
  const points = Array.from({ length: ring.size }, (_, index) => {
    const angle = ((FIRST_ANGLE[ring.size] + (360 / ring.size) * index) * Math.PI) / 180;
    return { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
  });
  const group = ({ at, group: name, up }: RingForm['groups'][number]) => {
    const { x, y } = points[at - 1];
    const end = cy + (up ? -stand : stand);
    return (
      <g key={`${at}-${up}`}>
        <line x1={x} y1={y} x2={x} y2={end} className={INK} strokeWidth={2} />
        <text
          x={x - 5}
          y={end + (up ? -8 : 9)}
          dominantBaseline="central"
          fontSize={FONT}
          className="fill-warm-900 font-semibold"
        >
          {groupLabel(name)}
        </text>
      </g>
    );
  };
  const isNear = ({ at }: RingForm['groups'][number]) => points[at - 1].y > cy;
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className="mx-auto block h-auto max-w-full"
    >
      {/* What is on the far carbons is drawn first, behind the near edge. */}
      {ring.groups.filter((each) => !isNear(each)).map(group)}
      {points.map((from, index) => {
        const to = points[(index + 1) % points.length];
        // The edge towards the reader is drawn heavier: the ring is seen from the side.
        const near = Math.min(from.y, to.y) > cy + ry * 0.5;
        return (
          <line
            key={index}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            className={INK}
            strokeWidth={near ? 5 : 2}
            strokeLinecap="round"
          />
        );
      })}
      {ring.groups.filter(isNear).map(group)}
    </svg>
  );
}

export interface MarkedGroups {
  left: 0 | 1 | null;
  right: 0 | 1 | null;
}

export function ShapeView({ shape, marked }: { shape: Shape; marked?: MarkedGroups }) {
  return (
    <span role="img" aria-label={describe(shape)} data-shape className="block">
      {shape.bond ? (
        <BondPicture bond={shape.bond} marked={marked} />
      ) : (
        <RingPicture ring={shape.ring} />
      )}
    </span>
  );
}

/**
 * The double bond of an E or Z item: each group is a button, and pressing one gives it priority
 * on its carbon.
 */
export function PriorityPicker({
  bond,
  picks,
  onPick,
  disabled,
}: {
  bond: DoubleBond;
  picks: MarkedGroups;
  onPick: (side: 'left' | 'right', index: 0 | 1) => void;
  disabled: boolean;
}) {
  const column = (side: 'left' | 'right', on: OnCarbon) => (
    <div
      role="radiogroup"
      aria-label={side === 'left' ? 'Forgangur á vinstra kolefninu' : 'Forgangur á hægra kolefninu'}
      className={`flex flex-col justify-between ${side === 'left' ? 'items-end' : 'items-start'}`}
    >
      {on.map((group, index) => {
        const chosen = picks[side] === index;
        return (
          <button
            key={index}
            type="button"
            role="radio"
            aria-checked={chosen}
            aria-label={`${groupLabel(group)}, ${index === 0 ? 'fyrir ofan' : 'fyrir neðan'}`}
            disabled={disabled}
            onClick={() => onPick(side, index as 0 | 1)}
            className={`min-h-11 min-w-14 whitespace-nowrap rounded-lg border-2 px-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${
              chosen
                ? 'border-kvenno-orange bg-orange-50 text-warm-900'
                : 'border-warm-200 bg-white text-warm-700 hover:border-warm-400 disabled:opacity-60'
            }`}
          >
            {groupLabel(group, side)}
          </button>
        );
      })}
    </div>
  );
  return (
    <div
      role="group"
      aria-label={describe({ bond })}
      data-priority-picker
      className="grid grid-cols-[1fr_6.5rem_1fr] rounded-xl border border-warm-200 bg-warm-50 px-1 py-2"
    >
      {column('left', bond.left)}
      <svg viewBox="0 0 104 112" width="104" height="112" aria-hidden="true" className="block">
        {[
          [28, 48, 3, 24],
          [28, 64, 3, 88],
          [76, 48, 101, 24],
          [76, 64, 101, 88],
          [44, 53, 60, 53],
          [44, 59, 60, 59],
        ].map(([x1, y1, x2, y2]) => (
          <line
            key={`${x1}-${y1}-${y2}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            className={INK}
            strokeWidth={2}
            strokeLinecap="round"
          />
        ))}
        {[35, 69].map((x) => (
          <text
            key={x}
            x={x}
            y={56}
            dominantBaseline="central"
            textAnchor="middle"
            fontSize={16}
            className="fill-warm-900 font-semibold"
          >
            C
          </text>
        ))}
      </svg>
      {column('right', bond.right)}
    </div>
  );
}
