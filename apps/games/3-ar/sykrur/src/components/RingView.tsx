import type { ReactNode } from 'react';

import { REACH, type Corner, type Drawing, type Point } from '../engine/haworth';

/**
 * Rings lying flat, as the course's book draws a sugar in its ring form: the near edge thick, the
 * groups straight up and down, the hydrogens left out. One ring, or two with the bond between them.
 */
export interface RingViewProps {
  drawing: Drawing;
  /** What the drawing shows, for a screen reader. */
  label: string;
  /** 1 fits two rings on a phone. One ring alone is drawn larger. */
  scale?: number;
  /** The carbons numbered inside the ring, or the two at the ends of the bond alone. */
  numbered?: boolean | 'ends';
  /** The group on this carbon stands on a yellow ground: the new OH. */
  lit?: number;
  /** Makes a button of each carbon, those in the ring and the one that hangs on it. */
  onTap?: (carbon: number) => void;
  /** The carbons that can be pressed. Left out: all of them. */
  tappable?: readonly number[];
  /** What a press on a carbon does, for a screen reader. */
  tapLabel?: (carbon: number) => string;
  marked?: ReadonlySet<number>;
  /** The answer, once it may be shown. */
  starred?: ReadonlySet<number>;
  /** Carbons whose groups have not been set. */
  unset?: ReadonlySet<number>;
}

const FONT = 14;
/** Half the width of a group's letters, near enough to keep them inside the drawing. */
const HALF_WIDTH: Record<string, number> = { OH: 11, 'CH₂OH': 25, 'CH₂': 14, O: 7 };
const halfWidth = (text: string) => HALF_WIDTH[text] ?? 12;
const TEXT_GAP = 8;
/** The long group, and half of its first letter: that is where the bond meets it. */
const LONG = 'CH₂OH';
const LETTER = 6;

/** An edge of the ring: thick at the reader's side, tapering on its way there. */
function Edge({ from, to }: { from: Corner & Point; to: Corner & Point }) {
  const width = (corner: Corner) => (corner.near ? 3.2 : 1.2);
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const across = { x: -(to.y - from.y) / length, y: (to.x - from.x) / length };
  const [a, b] = [width(from), width(to)];
  return (
    <polygon
      points={[
        [from.x + across.x * a, from.y + across.y * a],
        [to.x + across.x * b, to.y + across.y * b],
        [to.x - across.x * b, to.y - across.y * b],
        [from.x - across.x * a, from.y - across.y * a],
      ]
        .map((point) => point.join())
        .join(' ')}
      className="fill-warm-700"
    />
  );
}

export function RingView({
  drawing,
  label,
  scale = 1,
  numbered = false,
  lit,
  onTap,
  tappable,
  tapLabel = (carbon) => `Kolefni ${carbon}`,
  marked,
  starred,
  unset,
}: RingViewProps) {
  const at = <P extends Point>(point: P): P => ({
    ...point,
    x: point.x * scale,
    y: point.y * scale,
  });
  const rings = drawing.rings.map(({ corners, groups }) => {
    const outermost = Math.max(...corners.map(({ x }) => x));
    return {
      corners: corners.map(at),
      groups: groups.map((group) => {
        const from = at(group.from);
        const sign = group.up ? -1 : 1;
        const to = { x: from.x, y: from.y + sign * REACH * Math.min(scale, 1.25) };
        // A long group that hangs down at the right would cover the near edge: at the outermost
        // corner it is moved out of the ring, and at the one before it a little further in.
        const hangs = !group.up && group.group === LONG;
        const aside = !hangs ? 0 : group.from.x === outermost ? halfWidth(LONG) - LETTER : -LETTER;
        return { ...group, from, to, text: { x: to.x + aside, y: to.y + sign * TEXT_GAP } };
      }),
    };
  });
  const link = drawing.link && {
    to: drawing.link.to,
    points: drawing.link.points.map(at),
    oxygen: at(drawing.link.oxygen),
    methylene: drawing.link.methylene && at(drawing.link.methylene),
  };

  // The drawing is as large as what stands in it, with room for a press at its edge.
  const pad = onTap ? 22 : 8;
  const boxes = rings.flatMap(({ corners, groups }) => [
    ...corners.map(({ x, y }) => ({ x, y, w: pad, h: pad })),
    ...groups.map(({ text, group }) => ({ ...text, w: halfWidth(group) + 2, h: FONT / 2 + 2 })),
  ]);
  if (link?.methylene) boxes.push({ ...link.methylene, w: 28, h: 9 });
  const left = Math.min(...boxes.map(({ x, w }) => x - w));
  const right = Math.max(...boxes.map(({ x, w }) => x + w));
  const top = Math.min(...boxes.map(({ y, h }) => y - h));
  const bottom = Math.max(...boxes.map(({ y, h }) => y + h));
  const width = right - left;
  const height = bottom - top;

  const letters = (text: string, { x, y }: Point, ground?: string) => (
    <g>
      <rect
        x={x - halfWidth(text) - 1}
        y={y - FONT / 2 - 1}
        width={halfWidth(text) * 2 + 2}
        height={FONT + 2}
        rx={4}
        className={ground ?? 'fill-white'}
      />
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={FONT}
        fontWeight={700}
        className="fill-warm-900"
      >
        {text}
      </text>
    </g>
  );

  const look = (carbon: number) =>
    starred?.has(carbon)
      ? 'border-teal-700 bg-teal-700 text-white'
      : marked?.has(carbon)
        ? 'border-kvenno-orange bg-orange-50 text-warm-900'
        : unset?.has(carbon)
          ? 'border-dashed border-warm-500 bg-white text-warm-700'
          : 'border-warm-400 bg-white text-warm-700';

  /** A carbon that can be pressed or carries a mark. */
  const spot = (carbon: number, { x, y }: Point, face: ReactNode, wide = false) => {
    const pressed = onTap && (tappable?.includes(carbon) ?? true);
    if (!pressed && !starred?.has(carbon) && !unset?.has(carbon)) return null;
    const place = { left: x - left, top: y - top, transform: 'translate(-50%, -50%)' };
    const mark = (
      <span
        className={`flex h-6 items-center justify-center rounded-full border-2 text-sm font-bold leading-none ${
          wide ? 'whitespace-nowrap px-1.5' : 'w-6'
        } ${look(carbon)}`}
      >
        {face}
      </span>
    );
    return pressed ? (
      <button
        key={carbon}
        type="button"
        data-carbon={carbon}
        aria-pressed={marked ? marked.has(carbon) : undefined}
        aria-label={tapLabel(carbon)}
        onClick={() => onTap(carbon)}
        className="absolute flex h-11 min-w-11 items-center justify-center rounded-full"
        style={place}
      >
        {mark}
      </button>
    ) : (
      <span key={carbon} aria-hidden="true" className="absolute" style={place}>
        {mark}
      </span>
    );
  };

  return (
    <div
      role={onTap ? 'group' : 'img'}
      aria-label={label}
      data-ring
      className="relative mx-auto"
      style={{ width, height }}
    >
      <svg
        viewBox={`${left} ${top} ${width} ${height}`}
        width={width}
        height={height}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        {rings.map(({ corners, groups }, ring) => {
          const shown = (carbon: number) =>
            numbered === 'ends' ? carbon === (ring === 0 ? corners[0].number : link?.to) : numbered;
          const middle = {
            x: corners.reduce((sum, { x }) => sum + x, 0) / corners.length,
            y: corners.reduce((sum, { y }) => sum + y, 0) / corners.length,
          };
          return (
            <g key={ring}>
              <polygon
                points={corners.map(({ x, y }) => `${x},${y}`).join(' ')}
                className="fill-warm-100"
              />
              {corners.map((corner, index) => (
                <Edge key={index} from={corner} to={corners[(index + 1) % corners.length]} />
              ))}
              {groups.map(({ carbon, group, from, to, text }) => (
                <g key={`${carbon}${group}`}>
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    className="stroke-warm-700"
                    strokeWidth={2}
                  />
                  {letters(
                    group,
                    text,
                    lit === carbon && group === 'OH' ? 'fill-yellow-200' : undefined
                  )}
                </g>
              ))}
              {corners.map((corner) =>
                corner.number === null ? (
                  <g key="O">{letters('O', corner)}</g>
                ) : (
                  shown(corner.number) && (
                    <text
                      key={corner.number}
                      x={corner.x + (middle.x - corner.x) * 0.2}
                      y={corner.y + (middle.y - corner.y) * 0.42}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={11}
                      fontWeight={600}
                      className="fill-warm-600"
                    >
                      {corner.number}
                    </text>
                  )
                )
              )}
            </g>
          );
        })}
        {link && (
          <g data-link>
            <polyline
              points={link.points.map(({ x, y }) => `${x},${y}`).join(' ')}
              fill="none"
              className="stroke-kvenno-orange"
              strokeWidth={3}
              strokeLinejoin="round"
            />
            {letters('O', link.oxygen)}
            {link.methylene && letters('CH₂', link.methylene)}
            {link.methylene && numbered && (
              <text
                x={link.methylene.x + 20}
                y={link.methylene.y}
                dominantBaseline="central"
                fontSize={11}
                fontWeight={600}
                className="fill-warm-600"
              >
                {link.to}
              </text>
            )}
          </g>
        )}
      </svg>
      {rings.length === 1 && [
        ...rings[0].corners.map((corner) =>
          corner.number === null
            ? null
            : spot(
                corner.number,
                corner,
                starred?.has(corner.number) ? '*' : unset?.has(corner.number) ? '?' : corner.number
              )
        ),
        ...rings[0].groups
          .filter(({ group }) => group === 'CH₂OH')
          .map(({ carbon, text }) => {
            // The end of the chain, or carbon 1 of a ketose.
            const last = rings[0].corners[rings[0].corners.length - 2].number!;
            return spot(carbon === last ? last + 1 : carbon - 1, text, 'CH₂OH', true);
          }),
      ]}
    </div>
  );
}
