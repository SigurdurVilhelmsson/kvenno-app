import { useRef, type ReactNode } from 'react';

import { useContainerWidth } from '../ResponsiveContainer';
import { Beaker, GLASS_LINE, matte, metal } from '../Shaded';
import { ELECTRON_COLOR } from './colors';

/** Smallest on-screen size, in CSS px, a diagram label may shrink to on a narrow screen. */
const MIN_LABEL_PX = 12;

/**
 * Font size, in viewBox units, for a label whose desktop size is `base` when the diagram is
 * drawn at `scale` (rendered width / viewBox width). At full size with a mouse nothing
 * changes; once the SVG shrinks to fit a phone, or on any touch screen, labels grow in
 * viewBox units so they still render at MIN_LABEL_PX instead of shrinking with the drawing.
 */
export function cellLabelSize(base: number, scale: number, touch = false): number {
  if (!(scale > 0)) return base;
  if (scale >= 1 && !touch) return base;
  return Math.max(base, MIN_LABEL_PX / Math.min(scale, 1));
}

/** The bridge's middle line, and the light along its upper side. */
const BRIDGE = 'M126 160 V88 Q126 74 140 74 H260 Q274 74 274 88 V160';
const BRIDGE_LIGHT = 'M123.5 156 V88 Q123.5 71.5 140 71.5 H258';

const WIDTH = 400;
const INK = '#44403c';

/** One half-cell: what its electrode is made of and what it stands in. */
export interface CellSide {
  /** On the electrode: `Zn`. */
  symbol: string;
  /** The colour the electrode is painted from. */
  metal: string;
  solution: string;
  /** How wide the strip of metal is, for a cell that has run: 20 when new. */
  strip?: number;
  /** A gas is led over the electrode through a glass tube: its formula, written beside it. */
  gas?: string;
  /** Under the beaker: `Anóða (−)`. */
  caption?: string;
  captionColor?: string;
  /** A second line under it: a concentration. */
  note?: string;
}

export interface GalvanicCellProps {
  left: CellSide;
  right: CellSide;
  /** On the voltmeter. */
  reading: string;
  meterName?: string;
  /** The name on the bridge, or null for a cell without one. */
  bridge?: string | null;
  /** The wire has come off the electrode on the right. */
  loose?: boolean;
  /** Where an arrow over the wire shows the electrons going. */
  electrons?: 'left' | 'right';
  /** The whole picture in words. */
  label: string;
  /** Something in it moves, so `scripts/desktop-compare.mjs` masks it. */
  live?: boolean;
  /** Ions and electrons, drawn over the glass and under the names. */
  children?: ReactNode;
}

const SIDES = [
  { x: 30, strip: 80, plug: 126, middle: 90 },
  { x: 250, strip: 300, plug: 274, middle: 310 },
] as const;

/**
 * A galvanic cell: two half-cells, a wire with a voltmeter, and the salt bridge. One drawing for
 * every game that shows one. It says nothing of its own: what the meter reads and which side is
 * the anóða are handed to it.
 */
export function GalvanicCell({
  left,
  right,
  reading,
  meterName = 'Spennumælir',
  bridge = 'Saltbrú',
  loose = false,
  electrons,
  label,
  live = false,
  children,
}: GalvanicCellProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const drawnWidth = useContainerWidth(frameRef);
  // The SVG shrinks to its container on a phone; its labels must not shrink with it.
  const scale = drawnWidth !== null && drawnWidth < WIDTH ? drawnWidth / WIDTH : 1;
  const touch =
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true;
  const fs = (base: number) => cellLabelSize(base, scale, touch);
  const voltSize = fs(12);
  // A reading with a sign is longer, and gets a wider meter.
  const meter = Math.max(voltSize > 12 ? voltSize * 1.75 : 21, reading.length * voltSize * 0.31);
  // The symbol stands on shaded metal and may be wider than it, so it carries an edge of its own.
  const halo = { stroke: '#3f3a36', strokeWidth: 3, paintOrder: 'stroke' as const };
  const sides = [left, right];
  // The names above the meter and under the beakers need more room where they are drawn larger.
  const meterNameY = 40 - meter - 6;
  const top = Math.min(-20, meterNameY - fs(11) * 0.85 - 3);
  const captionY = Math.max(245, 235 + fs(12) * 0.8);
  const height = captionY + 5 - top + (left.note || right.note ? fs(12) * 1.4 : 0);

  return (
    <div ref={frameRef} className="flex justify-center">
      <svg
        viewBox={`0 ${top} ${WIDTH} ${height}`}
        className="h-auto w-full rounded-xl border border-warm-200 bg-warm-50"
        style={{ maxWidth: WIDTH, aspectRatio: `${WIDTH} / ${height}` }}
        data-live={live ? true : undefined}
        role="img"
        aria-label={label}
      >
        {/* The wire between the electrodes */}
        <path
          d={
            loose ? 'M 90 70 L 90 40 L 256 40 Q 271 40 271 20' : 'M 90 70 L 90 40 L 310 40 L 310 70'
          }
          fill="none"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap={loose ? 'round' : undefined}
        />

        {/* The two half-cells, each electrode in its solution */}
        {SIDES.map(({ x, strip, plug }, i) => (
          <Beaker
            key={x}
            x={x}
            y={86}
            width={120}
            height={144}
            level={118}
            color={sides[i].solution}
            line={2}
          >
            {sides[i].gas ? (
              <GasElectrode x={strip + 10} metalColor={sides[i].metal} />
            ) : (
              <rect
                x={strip + 10 - (sides[i].strip ?? 20) / 2}
                y={62}
                width={sides[i].strip ?? 20}
                height={140}
                rx={2}
                fill={metal(sides[i].metal)}
              />
            )}
            {bridge !== null && (
              <rect x={plug - 6} y={158} width={12} height={9} rx={2.5} fill={matte('#f5f1ea')} />
            )}
          </Beaker>
        ))}

        {/* Salt bridge: one bent tube of salt solution, over both rims and into both solutions */}
        {bridge !== null && (
          <>
            <path d={BRIDGE} fill="none" stroke={GLASS_LINE} strokeWidth="13" />
            <path d={BRIDGE} fill="none" stroke="#dfe9ee" strokeWidth="10" />
            <path
              d={BRIDGE_LIGHT}
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </>
        )}

        {children}

        {electrons && <ElectronArrow towards={electrons} meter={meter} size={fs(12)} />}

        {/* The voltmeter, on the wire */}
        <circle
          cx="200"
          cy="40"
          r={meter}
          fill={matte('#fafaf9')}
          stroke="#78716c"
          strokeWidth="2.5"
        />
        <text
          x="200"
          y={40 + voltSize * 0.35}
          textAnchor="middle"
          fontSize={voltSize}
          fontWeight="bold"
          fill="#424242"
        >
          {reading}
        </text>
        <text x="200" y={meterNameY} textAnchor="middle" fontSize={fs(11)} fill={INK}>
          {meterName}
        </text>
        {bridge !== null && (
          <text x="200" y={86 + fs(11)} textAnchor="middle" fontSize={fs(11)} fill={INK}>
            {bridge}
          </text>
        )}

        {SIDES.map(({ middle }, i) => {
          const { symbol, gas, caption, captionColor = INK, note } = sides[i];
          return (
            <g key={middle} textAnchor="middle" fontWeight="bold">
              <text x={middle} y={106} fontSize={fs(14)} fill="white" {...halo}>
                {symbol}
              </text>
              {gas && (
                <text x={middle - 38} y={106} fontSize={fs(12)} fill={INK}>
                  {gas}
                </text>
              )}
              {caption && (
                <text x={middle} y={captionY} fontSize={fs(12)} fill={captionColor}>
                  {caption}
                </text>
              )}
              {note && (
                <text x={middle} y={captionY + fs(12) * 1.35} fontSize={fs(12)} fill={INK}>
                  {note}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** A sheet of platinum in a glass tube, and the gas led down it bubbling out under the sheet. */
function GasElectrode({ x, metalColor }: { x: number; metalColor: string }) {
  return (
    <g>
      <path d={`M${x} 62 V160`} stroke={INK} strokeWidth="2.5" fill="none" />
      <rect x={x - 9} y={156} width={18} height={30} rx={1.5} fill={metal(metalColor)} />
      <path
        d={`M${x - 15} 74 V190 M${x + 15} 190 V74`}
        stroke={GLASS_LINE}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      {[
        [-19, 194, 3.4],
        [-24, 178, 3],
        [-21, 160, 2.6],
        [20, 192, 3],
        [24, 172, 3.4],
        [21, 150, 2.6],
        [-6, 195, 3],
        [7, 193, 2.4],
      ].map(([dx, y, r]) => (
        <circle
          key={`${dx} ${y}`}
          cx={x + dx}
          cy={y}
          r={r}
          fill="#ffffff"
          fillOpacity="0.85"
          stroke="#94a3b8"
          strokeWidth="0.8"
        />
      ))}
    </g>
  );
}

function ElectronArrow({
  towards,
  meter,
  size,
}: {
  towards: 'left' | 'right';
  meter: number;
  size: number;
}) {
  // One arrow on each side of the meter, over the wire.
  return (
    <g aria-hidden="true">
      {[
        [96, 200 - meter - 8],
        [200 + meter + 8, 304],
      ].map(([from, to]) => {
        const [start, end] = towards === 'right' ? [from, to] : [to, from];
        const back = towards === 'right' ? -7 : 7;
        return (
          <g key={from}>
            <path
              d={`M${start} 26 H${end} m${back} -5 l${-back} 5 l${back} 5`}
              fill="none"
              stroke={ELECTRON_COLOR}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text
              x={(from + to) / 2}
              y={18}
              textAnchor="middle"
              fontSize={size}
              fontWeight="bold"
              fill="#1d4ed8"
            >
              e⁻
            </text>
          </g>
        );
      })}
    </g>
  );
}
