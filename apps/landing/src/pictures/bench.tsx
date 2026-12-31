import type { ReactNode } from 'react';

import { Ball, Stick, glare, matte, metal, paper } from '@kvenno/shared/components';

/**
 * What the tiles' pictures have in common (docs/drawing-style.md). Every picture is drawn on the
 * same 240 by 160 sheet, and whatever stands, stands on `BENCH`, so a row of tiles is one bench.
 */

export const WIDTH = 240;
export const HEIGHT = 160;
/** The line that glasses and tools stand on. */
export const BENCH = 134;

export const INK = '#2e2823';

/** The colours a tile's picture takes from the year it belongs to. */
export interface Ground {
  /** Behind the picture. */
  wall: string;
  /** The bench it stands on, or the same as the wall for a picture where nothing stands. */
  bench: string;
}

/** The ground of the picture, and the picture. The words beside it say what it shows. */
export function Sheet({
  ground,
  standing = true,
  width = WIDTH,
  className = '',
  children,
}: {
  ground: Ground;
  standing?: boolean;
  width?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox={`0 0 ${width} ${HEIGHT}`}
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
      className={`block ${className}`}
    >
      <rect width={width} height={HEIGHT} fill={ground.wall} />
      {standing && <rect y={BENCH - 9} width={width} height={HEIGHT} fill={ground.bench} />}
      {children}
    </svg>
  );
}

/** A word or a sign in a drawing. */
export function Text({
  x,
  y,
  size,
  children,
  anchor = 'middle',
  weight = 700,
  fill = INK,
}: {
  x: number;
  y: number;
  size: number;
  children: ReactNode;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  fill?: string;
}) {
  return (
    <text x={x} y={y} fontSize={size} textAnchor={anchor} fontWeight={weight} fill={fill}>
      {children}
    </text>
  );
}

/** The laboratory balance, the middle of its foot at (x, BENCH), with what it weighs on top. */
export function Balance({
  x,
  shown,
  children,
}: {
  x: number;
  shown: string;
  children?: ReactNode;
}) {
  const top = BENCH - 46;
  return (
    <g>
      {children}
      <rect
        x={x - 58}
        y={top - 7}
        width={116}
        height={8}
        rx={3.5}
        fill={metal('#b4bcc2', 'across')}
      />
      <rect x={x - 66} y={top + 1} width={132} height={45} rx={7} fill={matte('#4b5156')} />
      <rect x={x - 44} y={top + 9} width={88} height={28} rx={3} fill="#e4f3c6" stroke="#2b3033" />
      <rect x={x - 41} y={top + 10.5} width={82} height={7} rx={2} fill={glare()} opacity={0.5} />
      <text
        x={x}
        y={top + 29.5}
        textAnchor="middle"
        fontSize={18}
        fontWeight={700}
        fontFamily="ui-monospace, monospace"
        fill="#1c1917"
      >
        {shown}
      </text>
    </g>
  );
}

export interface Atom {
  x: number;
  y: number;
  r: number;
  color: string;
  text?: string;
  textColor?: string;
}

/** A ball-and-stick model: the sticks first, then the balls in the order given. */
export function Model({
  atoms,
  bonds,
  stick = 7,
}: {
  atoms: Atom[];
  bonds: [number, number][];
  stick?: number;
}) {
  return (
    <g>
      {bonds.map(([a, b]) => (
        <Stick
          key={`${a}-${b}`}
          x1={atoms[a].x}
          y1={atoms[a].y}
          x2={atoms[b].x}
          y2={atoms[b].y}
          color="#a8a29e"
          width={stick}
        />
      ))}
      {atoms.map((atom, i) => (
        <Ball key={i} {...atom} textSize={atom.text ? atom.r * 1.15 : undefined} />
      ))}
    </g>
  );
}

/** An arrow in the plane of the page, from one point to another. */
export function Arrow({
  from,
  to,
  color = INK,
  width = 3.4,
  head = 9,
}: {
  from: [number, number];
  to: [number, number];
  color?: string;
  width?: number;
  head?: number;
}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const ux = (to[0] - from[0]) / length;
  const uy = (to[1] - from[1]) / length;
  const neck: [number, number] = [to[0] - ux * head, to[1] - uy * head];
  const half = head * 0.62;
  return (
    <g fill={color}>
      <path
        d={`M${from[0]} ${from[1]} L${neck[0]} ${neck[1]}`}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
      <path
        d={`M${to[0]} ${to[1]} L${neck[0] - uy * half} ${neck[1] + ux * half} L${neck[0] + uy * half} ${neck[1] - ux * half} Z`}
      />
    </g>
  );
}

/** Three problem cards fanned out, each with a sign of its own: a course's mixed review. */
export function Cards({ faces }: { faces: readonly [string, string, string] }) {
  const w = 72;
  const h = 98;
  return (
    <g>
      {faces.map((face, n) => (
        <g
          key={face}
          transform={`translate(${62 + n * 58} ${n === 1 ? 76 : 83}) rotate(${(n - 1) * 11})`}
        >
          <rect
            x={-w / 2 + 3}
            y={-h / 2 + 4}
            width={w}
            height={h}
            rx={7}
            fill={INK}
            opacity={0.14}
          />
          <rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            rx={7}
            fill={paper('#ffffff')}
            stroke="#cbd5d9"
          />
          <Text x={n === 0 ? -8 : 0} y={4} size={24}>
            {face}
          </Text>
          {[24, 34].map((y) => (
            <path
              key={y}
              d={`M-22 ${y} H${y === 24 ? 22 : 8}`}
              stroke="#c3ccd1"
              strokeWidth={3}
              strokeLinecap="round"
            />
          ))}
        </g>
      ))}
    </g>
  );
}
