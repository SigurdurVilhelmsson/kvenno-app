import { useId, type CSSProperties, type ReactNode } from 'react';

import {
  GLASS_LINE,
  WATER,
  ball,
  glare,
  glass,
  lighter,
  liquid,
  shadow,
  surface,
  token,
} from './shade';

/**
 * The shared pieces of a shaded drawing (docs/drawing-style.md). Each is a part of the caller's
 * own SVG, in the caller's own coordinates: the game keeps its viewBox, its label for a screen
 * reader and its numbers, and these say only what glass, liquid and particles look like.
 */

/** The soft shadow of something standing on the bench. */
export function Shadow({ x, y, width }: { x: number; y: number; width: number }) {
  return <ellipse cx={x} cy={y} rx={width / 2} ry={Math.max(2, width * 0.055)} fill={shadow()} />;
}

export interface VesselProps {
  /** The glass as a path, open at the mouth. */
  outline: string;
  /** The widest inside of the glass, which the light on the glass and the liquid runs across. */
  body: { x: number; width: number };
  /** The mouth, drawn as the rim's ellipse. Left out where a stopper or a fitting covers it. */
  mouth?: { x: number; y: number; rx: number; ry?: number };
  /** Where the liquid's surface stands, and half its width there. Nothing is drawn when empty. */
  level?: { y: number; x: number; rx: number; ry?: number } | null;
  /** How far down the liquid is drawn; past the bottom of the glass is fine, the glass cuts it. */
  bottom: number;
  /** The liquid's colour; water when left out. */
  color?: string;
  /** What the liquid holds: particles, a solid on the bottom, a strip of metal. */
  children?: ReactNode;
  /** The streak of light on the glass. */
  glareAt?: { x: number; y: number; height: number; width?: number };
  /** The thickness of the glass's line. */
  line?: number;
}

/** Any glass: its body, the liquid in it, what the liquid holds, and the light on its front. */
export function Vessel({
  outline,
  body,
  mouth,
  level,
  bottom,
  color = WATER,
  children,
  glareAt,
  line = 1.5,
}: VesselProps) {
  const clip = useId();
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <path d={`${outline} Z`} />
        </clipPath>
      </defs>
      <path d={`${outline} Z`} fill={glass()} />
      {level && (
        <g data-liquid>
          <rect
            x={body.x}
            y={level.y}
            width={body.width}
            height={Math.max(0, bottom - level.y)}
            fill={liquid(color)}
            opacity={0.92}
            clipPath={`url(#${clip})`}
          />
          <ellipse
            cx={level.x}
            cy={level.y}
            rx={level.rx}
            ry={level.ry ?? Math.max(1.5, level.rx * 0.1)}
            fill={surface(color)}
            stroke={color}
            strokeWidth={line * 0.6}
          />
        </g>
      )}
      {children}
      {glareAt && (
        <rect
          x={glareAt.x}
          y={glareAt.y}
          width={glareAt.width ?? 4}
          height={Math.max(0, glareAt.height)}
          rx={(glareAt.width ?? 4) / 2}
          fill={glare()}
        />
      )}
      <path
        d={outline}
        fill="none"
        stroke={GLASS_LINE}
        strokeWidth={line}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {mouth && (
        <ellipse
          cx={mouth.x}
          cy={mouth.y}
          rx={mouth.rx}
          ry={mouth.ry ?? Math.max(1.5, mouth.rx * 0.08)}
          fill="none"
          stroke={GLASS_LINE}
          strokeWidth={line * 0.85}
        />
      )}
    </g>
  );
}

export interface BeakerProps {
  /** The left wall, the rim and the size of the glass itself; the lip reaches a little outside. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Where the liquid's surface stands, in the drawing's own coordinates. Empty when left out. */
  level?: number | null;
  color?: string;
  /** The white measuring lines at the right wall. */
  marks?: boolean;
  /** The shadow it stands on; off inside a drawing that has a bench of its own. */
  standing?: boolean;
  line?: number;
  children?: ReactNode;
}

/** A beaker with its pouring lip at the upper left. */
export function Beaker({
  x,
  y,
  width,
  height,
  level = null,
  color,
  marks = false,
  standing = true,
  line = 1.5,
  children,
}: BeakerProps) {
  const r = x + width;
  const b = y + height;
  const cx = x + width / 2;
  const k = Math.min(9, width * 0.075, height * 0.12);
  const lip = Math.min(9, width * 0.075);
  const outline = `M${x - lip} ${y - 1} C${x - lip / 3} ${y} ${x} ${y + lip * 0.6} ${x} ${y + lip * 1.4} V${b - k} Q${x} ${b} ${x + k} ${b} H${r - k} Q${r} ${b} ${r} ${b - k} V${y + lip * 0.6} Q${r} ${y} ${r + lip * 0.45} ${y - 1}`;
  const ry = Math.min(6, width * 0.05);
  return (
    <g>
      {standing && <Shadow x={cx + width * 0.04} y={b + 0.5} width={width * 1.22} />}
      <Vessel
        outline={outline}
        body={{ x, width }}
        mouth={{ x: cx, y, rx: width / 2 + lip * 0.35, ry }}
        level={
          level === null
            ? null
            : { y: level, x: cx, rx: width / 2 - line, ry: Math.min(6.5, width * 0.054) }
        }
        bottom={b}
        color={color}
        glareAt={{
          x: x + width * 0.055,
          y: y + height * 0.12,
          height: height * 0.72,
          width: Math.max(1.6, width * 0.04),
        }}
        line={line}
      >
        {children}
        {marks &&
          [0.2, 0.32, 0.44, 0.56, 0.68].map((share, i) => (
            <path
              key={share}
              d={`M${r - line - width * (i % 2 === 0 ? 0.11 : 0.07)} ${b - height * share} H${r - line}`}
              stroke="#ffffff"
              strokeWidth={line}
              strokeLinecap="round"
              opacity={0.9}
            />
          ))}
      </Vessel>
    </g>
  );
}

export interface TubeProps {
  /** The left wall, the rim, and the size of the tube with its round foot. */
  x: number;
  y: number;
  width: number;
  height: number;
  level?: number | null;
  color?: string;
  line?: number;
  children?: ReactNode;
}

/** A test tube. */
export function Tube({
  x,
  y,
  width,
  height,
  level = null,
  color,
  line = 1.4,
  children,
}: TubeProps) {
  const r = x + width;
  const cx = x + width / 2;
  const round = width / 2;
  const foot = y + height - round;
  const outline = `M${x - width * 0.09} ${y} Q${x} ${y} ${x} ${y + width * 0.12} V${foot} A${round} ${round} 0 0 0 ${r} ${foot} V${y + width * 0.12} Q${r} ${y} ${r + width * 0.09} ${y}`;
  return (
    <Vessel
      outline={outline}
      body={{ x, width }}
      mouth={{ x: cx, y, rx: width / 2 + width * 0.09, ry: width * 0.1 }}
      level={
        level === null ? null : { y: level, x: cx, rx: width / 2 - line / 2, ry: width * 0.09 }
      }
      bottom={y + height}
      color={color}
      glareAt={{
        x: x + width * 0.14,
        y: y + height * 0.12,
        height: height * 0.62,
        width: Math.max(1.2, width * 0.09),
      }}
      line={line}
    >
      {children}
    </Vessel>
  );
}

export interface FlaskShape {
  /** The middle of the flask, its rim, and the size of the whole of it. */
  cx: number;
  y: number;
  width: number;
  height: number;
  /** The width of the neck, a third of the foot's when left out. */
  neck?: number;
  /** How much of the height is neck. */
  neckShare?: number;
}

/** Half the inside of a conical flask at a height of the drawing: where a particle still fits. */
export function flaskHalf({ y, width, height, neck, neckShare = 0.3 }: FlaskShape, at: number) {
  const narrow = (neck ?? width * 0.32) / 2;
  const shoulder = y + height * neckShare;
  if (at <= shoulder) return narrow;
  const share = Math.min(1, (at - shoulder) / (height * (1 - neckShare)));
  return narrow + (width / 2 - narrow) * share;
}

export interface ConicalFlaskProps extends FlaskShape {
  level?: number | null;
  color?: string;
  standing?: boolean;
  line?: number;
  children?: ReactNode;
}

/** A conical flask, the vessel a titration is run in. */
export function ConicalFlask({
  level = null,
  color,
  standing = true,
  line = 1.5,
  children,
  ...shape
}: ConicalFlaskProps) {
  const { cx, y, width, height, neck, neckShare = 0.3 } = shape;
  const n = (neck ?? width * 0.32) / 2;
  const foot = width / 2;
  const b = y + height;
  const shoulder = y + height * neckShare;
  const k = Math.min(width * 0.09, height * 0.09);
  // The corner at the foot starts a little up the slope, so the glass is round there.
  const slope = (foot - n) / (b - shoulder);
  const rim = n * 0.22;
  const outline =
    `M${cx - n - rim} ${y} Q${cx - n} ${y} ${cx - n} ${y + rim * 1.6} V${shoulder} ` +
    `L${cx - foot + k * slope} ${b - k} Q${cx - foot} ${b} ${cx - foot + k} ${b} ` +
    `H${cx + foot - k} Q${cx + foot} ${b} ${cx + foot - k * slope} ${b - k} ` +
    `L${cx + n} ${shoulder} V${y + rim * 1.6} Q${cx + n} ${y} ${cx + n + rim} ${y}`;
  const half = level === null ? 0 : flaskHalf(shape, level);
  return (
    <g>
      {standing && <Shadow x={cx + width * 0.04} y={b + 0.5} width={width * 1.15} />}
      <Vessel
        outline={outline}
        body={{ x: cx - foot, width }}
        mouth={{ x: cx, y, rx: n + rim, ry: Math.max(1.4, n * 0.22) }}
        level={
          level === null
            ? null
            : { y: level, x: cx, rx: half - line / 2, ry: Math.max(1.5, half * 0.09) }
        }
        bottom={b}
        color={color}
        line={line}
      >
        {children}
        <path
          d={`M${cx - n * 0.55} ${shoulder + height * 0.05} L${cx - foot * 0.66} ${b - height * 0.13}`}
          stroke="#ffffff"
          strokeWidth={Math.max(1.4, width * 0.035)}
          strokeLinecap="round"
          opacity={0.6}
          fill="none"
        />
      </Vessel>
    </g>
  );
}

export interface BallProps {
  x?: number;
  y?: number;
  r: number;
  color: string;
  /** A symbol on the ball; the ball is then lit weakly enough to read it. */
  text?: string;
  textColor?: string;
  textSize?: number;
  /** An outline, for a pale ball on a pale ground. */
  stroke?: string;
  strokeWidth?: number;
}

/** A particle: an atom, an ion or a whole molecule drawn as one ball. */
export function Ball({
  x = 0,
  y = 0,
  r,
  color,
  text,
  textColor = '#1c1917',
  textSize,
  stroke,
  strokeWidth = 1,
}: BallProps) {
  return (
    <>
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={text ? token(color) : ball(color)}
        stroke={stroke}
        strokeWidth={stroke ? strokeWidth : undefined}
      />
      {text && (
        <text
          x={x}
          y={y + (textSize ?? r) * 0.36}
          textAnchor="middle"
          fontSize={textSize ?? r}
          fontWeight={700}
          fill={textColor}
        >
          {text}
        </text>
      )}
    </>
  );
}

export interface StickProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  /** Set on both the stick and its light, so a stick that draws itself in stays whole. */
  style?: CSSProperties;
  cap?: 'round' | 'butt';
}

/**
 * A stick between two balls: a bond of a ball-and-stick model, a rod. The line is the drawing's
 * own; the light along it is a path (`data-shine`), so a count of a molecule's lines still counts
 * its bonds.
 *
 * The light is only a little lighter than the stick and nearly half its width. As a thin pale
 * streak it cut the stick in two, and a fresh reader took a single bond for a double one
 * (clarity review, 2026-12-26).
 */
export function Stick({ x1, y1, x2, y2, color, width, style, cap = 'round' }: StickProps) {
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  // The light falls on the side of the stick that faces up, or left on one that stands up.
  let nx = -(y2 - y1) / length;
  let ny = (x2 - x1) / length;
  if (ny > 0.05 || (Math.abs(ny) <= 0.05 && nx > 0)) {
    nx = -nx;
    ny = -ny;
  }
  const off = width * 0.22;
  return (
    <>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={width}
        strokeLinecap={cap}
        style={style}
      />
      <path
        data-shine
        d={`M${x1 + nx * off} ${y1 + ny * off} L${x2 + nx * off} ${y2 + ny * off}`}
        fill="none"
        stroke={lighter(color, 0.22)}
        strokeWidth={width * 0.45}
        strokeLinecap={cap}
        style={style}
        pointerEvents="none"
      />
    </>
  );
}

/** Where a picture stops because the answer is still to come. */
export function Unknown({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <text
      x={x}
      y={y + size * 0.36}
      textAnchor="middle"
      fontSize={size}
      fontWeight={800}
      fill="#d9500f"
      data-unknown
    >
      ?
    </text>
  );
}
