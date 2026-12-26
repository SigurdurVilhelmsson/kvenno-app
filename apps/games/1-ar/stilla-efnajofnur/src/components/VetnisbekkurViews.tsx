import type { ReactNode } from 'react';

import {
  Ball,
  Flame,
  Shadow,
  Stick,
  Vessel,
  WATER,
  darker,
  lighter,
  metal,
} from '@shared/components';

import { HYDROGEN, SERIES } from '../utils/vetnisbekkur';

// Drawing colours. Nothing here is green or red, which belong to the verdict
// panel (docs/game-ux-standard.md).
const INK = '#1c1917';
const ACID = '#d3e8ef';
const MAGNESIUM = '#9aa5ad';
const RUBBER = '#4a4643';
const HAZE = '#c3ced6';
const WOOD = '#c29254';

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
/** Bubbles on their way up tube B: x, y and size. */
const RISING: [number, number, number][] = [
  [176, 112, 2],
  [173, 98, 1.6],
  [179, 86, 1.8],
];
/** Bubbles on the strip: x, how far under its upper end, and size. */
const FIZZ: [number, number, number][] = [
  [35, 4, 1.6],
  [49, -4, 1.4],
  [36, -12, 1.8],
  [47, 10, 1.3],
];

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
  // The stopper sits in the tube once the acid is in; before that it is held above it.
  const lift = running ? 0 : 10;
  const stopperTop = 34 - lift;
  // The water that leaves tube B goes into the beaker, so its surface rises a little.
  const surface = inverted ? 86 - 6 * gas : 88;
  const gasBottom = B_TOP + (B_MOUTH - 4 - B_TOP) * gas;
  const stripLength = strip === null ? 0 : 4 + 24 * strip;
  const hose = `M42 ${stopperTop} V20 Q42 10 52 10 H130 Q140 10 140 20 V124 Q140 134 150 134 H166 Q176 134 176 124 V116`;
  return (
    <figure
      className="mx-auto w-72 max-w-full phone:w-60"
      data-setup
      data-inverted={inverted}
      data-running={running}
      data-gas={gas}
    >
      <svg viewBox="0 0 270 150" className="h-auto w-full" role="img" aria-label={label}>
        <Shadow x={180} y={142.5} width={112} />

        {/* The beaker and its water, with tube B on its head in it. */}
        <Vessel
          outline={BEAKER}
          body={{ x: 124, width: 106 }}
          mouth={{ x: 177, y: 62, rx: 53, ry: 3.5 }}
          level={{ y: surface, x: 177, rx: 52, ry: 3 }}
          bottom={142}
          color={WATER}
          glareAt={{ x: 129, y: 70, height: 60, width: 3.5 }}
        >
          {inverted && (
            <Vessel
              outline={TUBE_B}
              body={{ x: 164, width: 24 }}
              level={gas < 1 ? { y: gasBottom, x: 176, rx: gas > 0 ? 11.5 : 0, ry: 1.6 } : null}
              bottom={B_MOUTH}
              color={WATER}
              glareAt={{ x: 167.5, y: 34, height: 82, width: 2.5 }}
            >
              {running &&
                gas < 1 &&
                RISING.filter(([, y]) => y > gasBottom + 4).map(([x, y, r]) => (
                  <Ball key={y} x={x} y={y} r={r} color="#ffffff" stroke="#9aaab3" />
                ))}
            </Vessel>
          )}
        </Vessel>
        {inverted ? (
          <text x={176} y={16} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
            B
          </text>
        ) : (
          <g>
            <Vessel
              outline={TUBE_B_ASIDE}
              body={{ x: 238, width: 24 }}
              mouth={{ x: 250, y: 44, rx: 12, ry: 1.8 }}
              bottom={130}
              glareAt={{ x: 241.5, y: 52, height: 64, width: 2.5 }}
            />
            <text x={250} y={146} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
              B
            </text>
          </g>
        )}

        {/* Tube A: the acid, the strip and the bubbles on it. */}
        <Vessel
          outline={TUBE_A}
          body={{ x: 30, width: 24 }}
          mouth={{ x: 42, y: 40, rx: 12, ry: 1.8 }}
          level={running ? { y: ACID_Y, x: 42, rx: 11.5, ry: 1.6 } : null}
          bottom={130}
          color={ACID}
          glareAt={{ x: 33.5, y: 50, height: 64, width: 2.5 }}
        >
          {strip !== null && (
            <rect
              x={39.5}
              y={A_FLOOR - stripLength}
              width={5}
              height={stripLength}
              fill={metal(MAGNESIUM)}
              stroke={darker(MAGNESIUM, 0.35)}
              strokeWidth={0.6}
              data-strip
            />
          )}
          {running &&
            strip !== null &&
            strip > 0.1 &&
            FIZZ.map(([x, up, r]) => (
              <Ball
                key={up}
                x={x}
                y={A_FLOOR - stripLength + up}
                r={r}
                color="#ffffff"
                stroke="#9aaab3"
              />
            ))}
        </Vessel>
        <text x={42} y={146} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
          A
        </text>

        {/* The stopper and the hose from it, down into the beaker and up into tube B. */}
        <path d={hose} fill="none" stroke={RUBBER} strokeWidth={3.4} strokeLinecap="round" />
        <path
          d={hose}
          fill="none"
          stroke={lighter(RUBBER, 0.45)}
          strokeWidth={0.9}
          strokeLinecap="round"
        />
        <path
          d={`M28 ${stopperTop} H56 L53 ${stopperTop + 12} H31 Z`}
          fill={metal(RUBBER)}
          stroke={darker(RUBBER, 0.4)}
          strokeWidth={0.8}
          strokeLinejoin="round"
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
  [57, 50],
  [66, 64],
  [57, 82],
  [67, 98],
  [59, 109],
];

/** The drops themselves, moved down by so much. */
function Drops({ down = 0 }: { down?: number }) {
  return DROPS.map(([x, y]) => <Ball key={y} x={x} y={y + down} r={1.7} color="#8fcbe0" />);
}

function Match({ x, y }: { x: number; y: number }) {
  return (
    <g data-match>
      <Stick x1={x + 30} y1={y + 22} x2={x + 2} y2={y + 7} color={WOOD} width={3.2} />
      <Flame x={x} y={y + 9} height={24} />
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
  return (
    <figure className="mx-auto w-32 phone:w-24" data-tube={name} data-match={match} data-fog={fog}>
      <svg viewBox="0 0 120 150" className="h-auto w-full" role="img" aria-label={label}>
        <Vessel
          outline={TUBE_DOWN}
          body={{ x: 48, width: 24 }}
          mouth={{ x: 60, y: 118, rx: 12, ry: 1.8 }}
          bottom={118}
          glareAt={{ x: 51.5, y: 36, height: 74, width: 2.5 }}
        >
          {fog && (
            <path
              d="M48.5 104 V36 A11.5 11.5 0 0 1 71.5 36 V104 Q60 109 48.5 104 Z"
              fill={HAZE}
              opacity={0.75}
            />
          )}
          {(wet || fog) && <Drops />}
        </Vessel>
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
  return (
    <figure className="mx-auto w-28 phone:w-20" data-pair>
      <svg viewBox="0 0 120 190" className="h-auto w-full" role="img" aria-label={label}>
        <Vessel
          outline="M48 92 V30 A12 12 0 0 1 72 30 V92"
          body={{ x: 48, width: 24 }}
          mouth={{ x: 60, y: 92, rx: 12, ry: 1.8 }}
          bottom={92}
          glareAt={{ x: 51.5, y: 30, height: 54, width: 2.5 }}
        />
        <Vessel
          outline="M48 98 V160 A12 12 0 0 0 72 160 V98"
          body={{ x: 48, width: 24 }}
          mouth={{ x: 60, y: 98, rx: 12, ry: 1.8 }}
          bottom={172}
          glareAt={{ x: 51.5, y: 106, height: 54, width: 2.5 }}
        >
          <Drops down={56} />
        </Vessel>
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
