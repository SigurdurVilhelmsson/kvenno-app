import { useId, type ReactNode } from 'react';

import { HYDROGEN, SERIES } from '../utils/vetnisbekkur';

// Drawing colours. Nothing here is green or red, which belong to the verdict
// panel (docs/game-ux-standard.md).
const GLASS = '#64748b';
const INK = '#1c1917';
const WATER = '#bae6fd';
const ACID = '#e0f2fe';
const METAL = '#94a3b8';
const RUBBER = '#44403c';
const HAZE = '#cbd5e1';
const FLAME = '#f59e0b';
const FLAME_EDGE = '#b45309';
const WOOD = '#a16207';

/** The pictures of one moment at the bench, side by side. */
export function Tools({ children }: { children: ReactNode }) {
  return <div className="flex items-end justify-center gap-4 phone:gap-2">{children}</div>;
}

// ------------------------------------------------------------ the row of metals

/**
 * The row the worksheet prints, in its order, with hydrogen marked: the metals before it
 * release hydrogen from an acid. A list and not a picture, so each symbol is read out.
 */
export function SeriesRow({ caption, rule }: { caption: string; rule: string }) {
  return (
    <div className="space-y-2 phone:space-y-1" data-series-row>
      <p className="text-sm font-semibold text-warm-800">{caption}</p>
      <ol aria-label={caption} className="flex flex-wrap justify-center gap-1">
        {SERIES.map((entry) => (
          <li
            key={entry}
            data-hydrogen={entry === HYDROGEN || undefined}
            className={
              entry === HYDROGEN
                ? 'rounded border-2 border-warm-800 bg-warm-100 px-1.5 py-0.5 font-mono text-sm font-bold text-warm-900'
                : 'rounded border border-warm-300 bg-white px-1.5 py-0.5 font-mono text-sm text-warm-800'
            }
          >
            {entry}
          </li>
        ))}
      </ol>
      <p className="text-sm text-warm-700">{rule}</p>
    </div>
  );
}

// ------------------------------------------------------------------ the set-up

/** Tube A from its mouth round to its mouth, and the same for tube B on its head. */
const TUBE_A = 'M30 40 V116 A12 12 0 0 0 54 116 V40';
const TUBE_B = 'M164 126 V36 A12 12 0 0 1 188 36 V126';
/** Tube B before it goes into the beaker: standing beside it, empty. */
const TUBE_B_ASIDE = 'M238 44 V118 A12 12 0 0 0 262 118 V44';
const BEAKER = 'M124 62 V136 Q124 142 130 142 H224 Q230 142 230 136 V62';
/** The top of tube B's inside, and its mouth. */
const B_TOP = 24;
const B_MOUTH = 126;
/** The surface of the acid in tube A, and the bottom the strip rests on. */
const ACID_Y = 84;
const A_FLOOR = 124;

export interface SetupViewProps {
  /** Tube B stands on its head in the beaker, full of water. */
  inverted: boolean;
  /** How much of the magnesium strip is left, from 1 (whole) to 0. Nothing in the tube: null. */
  strip: number | null;
  /** The acid is in and the stopper on, so the reaction is running. */
  running: boolean;
  /** How much of tube B the gas fills, from 0 to 1. */
  gas: number;
  /** What the drawing shows, read out in its place. */
  label: string;
}

/**
 * The lab's set-up: tube A with its stopper and hose, the beaker of water and tube B on its
 * head in it. A still picture: the bench says in words what happens between two of them.
 */
export function SetupView({ inverted, strip, running, gas, label }: SetupViewProps) {
  const clipA = useId();
  const clipB = useId();
  const clipBeaker = useId();
  // The stopper sits in the tube once the acid is in; before that it is held above it.
  const lift = running ? 0 : 10;
  const stopperTop = 34 - lift;
  // The water that leaves tube B goes into the beaker, so its surface rises a little.
  const surface = inverted ? 86 - 6 * gas : 88;
  const gasBottom = B_TOP + (B_MOUTH - 4 - B_TOP) * gas;
  const stripLength = strip === null ? 0 : 4 + 24 * strip;
  return (
    <figure
      className="mx-auto w-72 max-w-full phone:w-60"
      data-setup
      data-inverted={inverted}
      data-running={running}
      data-gas={gas}
    >
      <svg viewBox="0 0 270 150" className="h-auto w-full" role="img" aria-label={label}>
        <defs>
          <clipPath id={clipA}>
            <path d={`${TUBE_A} Z`} />
          </clipPath>
          <clipPath id={clipB}>
            <path d={`${TUBE_B} Z`} />
          </clipPath>
          <clipPath id={clipBeaker}>
            <path d={`${BEAKER} Z`} />
          </clipPath>
        </defs>

        {/* The beaker and its water. */}
        <g clipPath={`url(#${clipBeaker})`}>
          <rect x={120} y={surface} width={114} height={142 - surface} fill={WATER} />
        </g>

        {/* Tube B: water as far as the gas has not pushed it out. */}
        {inverted ? (
          <g>
            <g clipPath={`url(#${clipB})`}>
              <rect x={160} y={B_TOP} width={32} height={B_MOUTH - B_TOP} fill="white" />
              <rect x={160} y={gasBottom} width={32} height={B_MOUTH - gasBottom} fill={WATER} />
              {gas > 0 && <line x1={160} y1={gasBottom} x2={192} y2={gasBottom} stroke={GLASS} />}
              {running &&
                gas < 1 &&
                [
                  [176, 112, 2],
                  [173, 98, 1.6],
                  [179, 86, 1.8],
                ]
                  .filter(([, y]) => y > gasBottom + 4)
                  .map(([x, y, r]) => (
                    <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="white" stroke={GLASS} />
                  ))}
            </g>
            <path d={TUBE_B} fill="none" stroke={GLASS} strokeWidth={2} />
            <text x={176} y={16} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
              B
            </text>
          </g>
        ) : (
          <g>
            <path d={TUBE_B_ASIDE} fill="white" stroke={GLASS} strokeWidth={2} />
            <text x={250} y={146} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
              B
            </text>
          </g>
        )}
        <line x1={124} y1={surface} x2={inverted ? 164 : 230} y2={surface} stroke={GLASS} />
        {inverted && <line x1={188} y1={surface} x2={230} y2={surface} stroke={GLASS} />}
        <path d={BEAKER} fill="none" stroke={GLASS} strokeWidth={2} />

        {/* Tube A: the acid, the strip and the bubbles on it. */}
        <g clipPath={`url(#${clipA})`}>
          <rect x={26} y={36} width={32} height={96} fill="white" />
          {running && <rect x={26} y={ACID_Y} width={32} height={50} fill={ACID} />}
          {running && <line x1={26} y1={ACID_Y} x2={58} y2={ACID_Y} stroke={GLASS} />}
          {strip !== null && (
            <rect
              x={39.5}
              y={A_FLOOR - stripLength}
              width={5}
              height={stripLength}
              fill={METAL}
              stroke={GLASS}
              data-strip
            />
          )}
          {running &&
            strip !== null &&
            strip > 0.1 &&
            [
              [35, A_FLOOR - stripLength + 4, 1.6],
              [49, A_FLOOR - stripLength - 4, 1.4],
              [36, A_FLOOR - stripLength - 12, 1.8],
              [47, A_FLOOR - stripLength + 10, 1.3],
            ].map(([x, y, r]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="white" stroke={GLASS} />
            ))}
        </g>
        <path d={TUBE_A} fill="none" stroke={GLASS} strokeWidth={2} />
        <text x={42} y={146} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
          A
        </text>

        {/* The stopper and the hose from it, down into the beaker and up into tube B. */}
        <path
          d={`M42 ${stopperTop} V20 Q42 10 52 10 H130 Q140 10 140 20 V124 Q140 134 150 134 H166 Q176 134 176 124 V116`}
          fill="none"
          stroke={RUBBER}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <path
          d={`M28 ${stopperTop} H56 L53 ${stopperTop + 12} H31 Z`}
          fill={RUBBER}
          stroke={INK}
          strokeWidth={1}
        />
      </svg>
    </figure>
  );
}

// ------------------------------------------------------- a tube out of the water

/** A tube on its head, from its mouth round to its mouth. */
const TUBE_DOWN = 'M48 118 V36 A12 12 0 0 1 72 36 V118';

/** Drops on the inside of a tube that was full of water. */
const DROPS: [number, number][] = [
  [53, 50],
  [66, 64],
  [54, 82],
  [67, 98],
  [58, 108],
];

function Match({ x, y }: { x: number; y: number }) {
  return (
    <g data-match>
      <line x1={x + 30} y1={y + 22} x2={x + 3} y2={y + 6} stroke={WOOD} strokeWidth={3} />
      <path
        d={`M${x} ${y - 10} C${x + 6} ${y - 3} ${x + 6} ${y + 6} ${x} ${y + 8} C${x - 6} ${y + 6} ${x - 6} ${y - 3} ${x} ${y - 10} Z`}
        fill={FLAME}
        stroke={FLAME_EDGE}
        strokeWidth={1}
      />
    </g>
  );
}

export interface TubeViewProps {
  /** The letter on the tube. */
  name: string;
  /** Wet on the inside: the tube was full of water. */
  wet?: boolean;
  /** A burning match at the mouth. */
  match?: boolean;
  /** Mist on the inside of the glass. */
  fog?: boolean;
  label: string;
}

/** One tube held with its mouth down, out of the water. */
export function TubeView({ name, wet = false, match = false, fog = false, label }: TubeViewProps) {
  const clip = useId();
  return (
    <figure className="mx-auto w-32 phone:w-24" data-tube={name} data-match={match} data-fog={fog}>
      <svg viewBox="0 0 120 150" className="h-auto w-full" role="img" aria-label={label}>
        <defs>
          <clipPath id={clip}>
            <path d={`${TUBE_DOWN} Z`} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clip})`}>
          <rect x={44} y={20} width={32} height={100} fill="white" />
          {fog && <rect x={44} y={20} width={32} height={84} fill={HAZE} opacity={0.7} />}
          {(wet || fog) &&
            DROPS.map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} fill={WATER} stroke={GLASS} />
            ))}
        </g>
        <path d={TUBE_DOWN} fill="none" stroke={GLASS} strokeWidth={2} />
        <text x={60} y={16} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
          {name}
        </text>
        {match && <Match x={60} y={128} />}
      </svg>
    </figure>
  );
}

/** Tube C on its head on top of tube B, mouth to mouth, after the two were turned. */
export function PairView({ label }: { label: string }) {
  const clip = useId();
  return (
    <figure className="mx-auto w-28 phone:w-20" data-pair>
      <svg viewBox="0 0 120 190" className="h-auto w-full" role="img" aria-label={label}>
        <defs>
          <clipPath id={clip}>
            <path d="M48 98 V160 A12 12 0 0 0 72 160 V98 Z" />
          </clipPath>
        </defs>
        <path d="M48 92 V30 A12 12 0 0 1 72 30 V92" fill="white" stroke={GLASS} strokeWidth={2} />
        <g clipPath={`url(#${clip})`}>
          <rect x={44} y={96} width={32} height={80} fill="white" />
          {DROPS.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y + 56} r={1.6} fill={WATER} stroke={GLASS} />
          ))}
        </g>
        <path d="M48 98 V160 A12 12 0 0 0 72 160 V98" fill="none" stroke={GLASS} strokeWidth={2} />
        <text x={90} y={64} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
          C
        </text>
        <text x={90} y={136} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
          B
        </text>
      </svg>
    </figure>
  );
}
