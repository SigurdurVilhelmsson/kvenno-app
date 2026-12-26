import type { CSSProperties } from 'react';

import { Stick, Unknown } from './Glassware';
import { GLASS_LINE, ball, darker, glare, glass, lighter, matte, metal, shine } from './shade';

/**
 * The shaded things that more than one game draws beside its glasses (docs/drawing-style.md): fire,
 * the burner, the tongs, a balloon, a crystal, a layer of solid, a closed box of gas, a light bulb, a
 * thermometer. Each is a part of the caller's own SVG, in the caller's own coordinates.
 */

/** The colours of a flame, from its edge to its core. */
const FLAMES = {
  /** Burning gas with air enough. */
  gas: ['#3b82f6', '#7cc4f8', '#dff3ff'],
  /** Burning wood, wax or hydrogen seen in a warm room. */
  warm: ['#f97316', '#fbbf24', '#fff4cc'],
} as const;

export interface FlameProps {
  /** The middle of its foot. */
  x: number;
  y: number;
  height: number;
  kind?: keyof typeof FLAMES;
}

/** A flame, standing on (x, y). */
export function Flame({ x, y, height, kind = 'warm' }: FlameProps) {
  const drop = (h: number, w: number) =>
    `M${x} ${y - h} C${x + w * 0.5} ${y - h * 0.66} ${x + w} ${y - h * 0.4} ${x + w * 0.62} ${y - h * 0.1} ` +
    `Q${x} ${y + h * 0.06} ${x - w * 0.62} ${y - h * 0.1} C${x - w} ${y - h * 0.4} ${x - w * 0.5} ${y - h * 0.66} ${x} ${y - h} Z`;
  const [edge, body, core] = FLAMES[kind];
  return (
    <g data-flame>
      <path d={drop(height, height * 0.34)} fill={edge} opacity={0.55} />
      <path d={drop(height * 0.78, height * 0.25)} fill={body} opacity={0.85} />
      <path d={drop(height * 0.46, height * 0.14)} fill={core} />
    </g>
  );
}

/** A gas burner, its foot's middle at (x, y), with its flame when it is lit. */
export function Burner({ x, y, height, lit = true }: Omit<FlameProps, 'kind'> & { lit?: boolean }) {
  const tube = height * 0.5;
  const foot = height * 0.09;
  return (
    <g>
      {lit && <Flame x={x} y={y - foot - tube} height={height * 0.44} kind="gas" />}
      <rect
        x={x - height * 0.055}
        y={y - foot - tube}
        width={height * 0.11}
        height={tube}
        fill={metal('#94a3ad')}
      />
      <rect
        x={x - height * 0.08}
        y={y - foot - tube * 0.34}
        width={height * 0.16}
        height={tube * 0.18}
        rx={height * 0.015}
        fill={metal('#c08a3e')}
      />
      <rect
        x={x - height * 0.25}
        y={y - foot}
        width={height * 0.5}
        height={foot}
        rx={foot * 0.35}
        fill={matte('#4b5a64')}
      />
    </g>
  );
}

/** Tongs from their tip at (x, y) out to the hand at (toX, toY). */
export function Tongs({ x, y, toX, toY }: { x: number; y: number; toX: number; toY: number }) {
  return (
    <g>
      <Stick x1={x} y1={y + 3} x2={toX} y2={toY + 6} color="#6b7a84" width={2.6} />
      <Stick x1={x} y1={y} x2={toX} y2={toY - 6} color="#7f8f99" width={2.6} />
    </g>
  );
}

export interface BalloonProps {
  /** The middle of the balloon where it is tied or pulled over a mouth. */
  x: number;
  y: number;
  /** Its radius when blown up. */
  r: number;
  color: string;
  /** Half the width of what its neck is pulled over, and how far down the neck reaches. */
  neck?: { half: number; height: number };
}

/** A blown-up balloon standing on its neck. The rubber is thin, so its edge is lighter than a ball's. */
export function Balloon({ x, y, r, color, neck }: BalloonProps) {
  const half = neck?.half ?? r * 0.12;
  const drop = neck?.height ?? r * 0.14;
  return (
    <g data-balloon-drawn>
      <path
        d={`M${x - half} ${y} L${x - half * 0.66} ${y - drop - r * 0.06} H${x + half * 0.66} L${x + half} ${y} Z`}
        fill={darker(color, 0.12)}
        stroke={darker(color, 0.3)}
        strokeWidth={1}
        strokeLinejoin="round"
      />
      <circle
        cx={x}
        cy={y - drop - r}
        r={r}
        fill={ball(color)}
        stroke={darker(color, 0.25)}
        strokeWidth={1}
      />
      <ellipse
        cx={x - r * 0.4}
        cy={y - drop - r * 1.46}
        rx={r * 0.2}
        ry={r * 0.11}
        transform={`rotate(-42 ${x - r * 0.4} ${y - drop - r * 1.46})`}
        fill={lighter(color, 0.92)}
        opacity={0.9}
      />
    </g>
  );
}

export interface CrystalProps {
  /** The middle of its front. */
  x: number;
  y: number;
  /** The front's width, and its height when it is not a cube. */
  size: number;
  height?: number;
  color: string;
}

/** A crystal, a grain of a solid, a cube of ice: a block seen from a little above. */
export function Crystal({ x, y, size, height = size, color }: CrystalProps) {
  const left = x - size / 2;
  const top = y - height / 2;
  const back = size * 0.26;
  const edge = darker(color, 0.42);
  return (
    <g stroke={edge} strokeWidth={Math.max(0.5, size * 0.05)} strokeLinejoin="round" data-crystal>
      <path
        d={`M${left} ${top} l${back} ${-back * 0.7} h${size} l${-back} ${back * 0.7} Z`}
        fill={lighter(color, 0.6)}
      />
      <path
        d={`M${left + size} ${top} l${back} ${-back * 0.7} v${height} l${-back} ${back * 0.7} Z`}
        fill={darker(color, 0.24)}
      />
      <rect x={left} y={top} width={size} height={height} fill={matte(color)} />
    </g>
  );
}

export interface GasBoxProps {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Set on the glass, so a box that is squeezed together moves whole. */
  style?: CSSProperties;
}

/** A closed glass container seen from the side, for the particles of a gas. */
export function GasBox({ x, y, width, height, style }: GasBoxProps) {
  const rx = Math.min(10, height * 0.07);
  return (
    <>
      <rect x={x} y={y} width={width} height={height} rx={rx} fill="#fbfdfe" style={style} />
      <rect x={x} y={y} width={width} height={height} rx={rx} fill={glass()} style={style} />
      <rect
        x={x + 6}
        y={y + height * 0.1}
        width={4}
        height={height * 0.8}
        rx={2}
        fill={glare()}
        style={style}
      />
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={rx}
        fill="none"
        stroke={GLASS_LINE}
        strokeWidth={2.2}
        style={style}
        data-box
      />
    </>
  );
}

export interface SedimentProps {
  /** The left end of the layer, its foot and its size. */
  x: number;
  foot: number;
  width: number;
  height: number;
  color: string;
}

/** A solid that has settled: an uneven layer, with a few grains still on their way down. */
export function Sediment({ x, foot, width, height, color }: SedimentProps) {
  const right = x + width;
  const corner = Math.min(4, height * 0.4);
  const at = (share: number) => x + width * share;
  const up = (share: number) => foot - height * share;
  const edge = darker(color, 0.3);
  return (
    <g data-sediment>
      <path
        d={
          `M${x} ${up(0.72)} Q${at(0.12)} ${up(1.02)} ${at(0.28)} ${up(0.88)} ` +
          `T${at(0.55)} ${up(0.94)} T${at(0.82)} ${up(0.8)} T${right} ${up(0.76)} ` +
          `V${foot - corner} Q${right} ${foot} ${right - corner} ${foot} ` +
          `H${x + corner} Q${x} ${foot} ${x} ${foot - corner} Z`
        }
        fill={matte(color)}
        stroke={edge}
        strokeWidth={0.7}
      />
      {[
        [0.16, 1.7],
        [0.38, 1.45],
        [0.61, 1.8],
        [0.84, 1.4],
        [0.3, 2.3],
        [0.7, 2.5],
      ].map(([across, high]) => (
        <circle
          key={across}
          cx={at(across)}
          cy={up(high)}
          r={Math.max(0.9, width * 0.018)}
          fill={ball(color)}
          stroke={edge}
          strokeWidth={0.4}
        />
      ))}
    </g>
  );
}

export type BulbLight = 'bright' | 'dim' | 'off' | 'unknown';

export interface LightBulbProps {
  /** The middle of its globe, and the globe's radius. */
  x: number;
  y: number;
  r: number;
  /** `unknown` before anyone has seen it: a dashed globe with a question mark, never an unlit bulb. */
  light: BulbLight;
}

/** How far down from the middle of the globe the wires meet the bulb's base. */
export const BULB_BASE = 1.3;

/** A small bulb on its screw base, with the light it gives. */
export function LightBulb({ x, y, r, light }: LightBulbProps) {
  const lit = light === 'bright' || light === 'dim';
  return (
    <g data-bulb-drawn={light}>
      {light === 'bright' && <circle cx={x} cy={y} r={r * 2} fill={shine('#fbbf24')} />}
      {light === 'dim' && (
        <circle cx={x} cy={y} r={r * 1.4} fill={shine('#fcd34d')} opacity={0.5} />
      )}
      <rect
        x={x - r * 0.42}
        y={y + r * 0.8}
        width={r * 0.84}
        height={r * 0.78}
        rx={r * 0.12}
        fill={metal('#94a1a9')}
      />
      {[1.08, 1.3].map((at) => (
        <path
          key={at}
          d={`M${x - r * 0.42} ${y + r * at} H${x + r * 0.42}`}
          stroke="#5f6d75"
          strokeWidth={r * 0.07}
        />
      ))}
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={light === 'bright' ? '#ffe57a' : light === 'dim' ? '#fff3cf' : '#f1f4f6'}
      />
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={glass()}
        stroke={light === 'unknown' ? '#8a8178' : GLASS_LINE}
        strokeWidth={Math.max(1, r * 0.1)}
        strokeDasharray={light === 'unknown' ? `${r * 0.24} ${r * 0.2}` : undefined}
      />
      {light === 'unknown' ? (
        <Unknown x={x} y={y} size={r * 1.3} />
      ) : (
        <path
          d={
            `M${x - r * 0.26} ${y + r * 0.86} L${x - r * 0.34} ${y - r * 0.06} ` +
            `l${r * 0.17} ${-r * 0.22} l${r * 0.17} ${r * 0.22} l${r * 0.17} ${-r * 0.22} ` +
            `l${r * 0.17} ${r * 0.22} L${x + r * 0.26} ${y + r * 0.86}`
          }
          fill="none"
          stroke={lit ? '#d97706' : '#8a969d'}
          strokeWidth={r * 0.09}
          strokeLinejoin="round"
        />
      )}
      {light !== 'unknown' && (
        <ellipse
          cx={x - r * 0.42}
          cy={y - r * 0.48}
          rx={r * 0.2}
          ry={r * 0.11}
          transform={`rotate(-42 ${x - r * 0.42} ${y - r * 0.48})`}
          fill="#ffffff"
          opacity={0.9}
        />
      )}
    </g>
  );
}

export interface ThermometerProps {
  /** The middle of the tube, its top, and the lowest point of its bulb. */
  x: number;
  y: number;
  foot: number;
  width: number;
  /** How far up its scale the column stands, 0 to 1. */
  share?: number;
  /** Where the column ends, for a caller that draws a scale of its own beside it. */
  columnTop?: number;
}

/** A thermometer: a glass tube, and a red column that stands as high as the share says. */
export function Thermometer({ x, y, foot, width, share = 0, columnTop }: ThermometerProps) {
  const bulb = width * 0.78;
  const bottom = foot - bulb * 1.7;
  const top = columnTop ?? bottom - Math.max(0, Math.min(1, share)) * (bottom - y - width);
  const red = '#dc2626';
  return (
    <g data-thermometer>
      <rect
        x={x - width / 2}
        y={y}
        width={width}
        height={foot - bulb - y}
        rx={width / 2}
        fill="#ffffff"
      />
      <rect
        x={x - width / 2}
        y={y}
        width={width}
        height={foot - bulb - y}
        rx={width / 2}
        fill={glass()}
        stroke={GLASS_LINE}
        strokeWidth={Math.max(0.6, width * 0.12)}
      />
      <rect
        x={x - width * 0.19}
        y={top}
        width={width * 0.38}
        height={foot - bulb - top}
        rx={width * 0.19}
        fill={metal(red)}
        data-column
      />
      <circle
        cx={x}
        cy={foot - bulb}
        r={bulb}
        fill={ball(red)}
        stroke={GLASS_LINE}
        strokeWidth={Math.max(0.6, width * 0.12)}
      />
    </g>
  );
}
