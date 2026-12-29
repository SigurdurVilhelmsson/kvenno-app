import { useId } from 'react';

import { Ball, Unknown } from '@shared/components';

import { colorOf, wavelength } from '../engine/ljos';

const ELECTRON = '#2563eb';
const INK = '#1c1917';
/** How tall a gap of 10⁻¹⁹ J is drawn, and how long a wave of 1 nm. */
const PER_GAP = 21;
const PER_NM = 0.046;
/** Where the lower level stands. */
const LOW = 132;

/** A stretch of wave from `x1` to `x2`, its length drawn to scale. */
function wave(x1: number, x2: number, y: number, nm: number): string {
  const step = 3;
  const points: string[] = [];
  for (let x = x1; x <= x2; x += step) {
    const lift = 10 * Math.sin(((x - x1) / (nm * PER_NM)) * 2 * Math.PI);
    points.push(`${x} ${(y + lift).toFixed(1)}`);
  }
  return `M${points.join(' L')}`;
}

export interface LevelsProps {
  /** The energy difference in 10⁻¹⁹ J. */
  gap: number;
  /** Where the drawing starts; it is 190 wide. */
  x: number;
  width: number;
  /** `up` before the fall, `light` after it, `asked` where the light is the question. */
  state: 'up' | 'light' | 'asked';
  names?: readonly [lower: string, upper: string];
  heading?: string;
}

/** Two energy levels, the electron, and the light of its fall. */
function Levels({ gap, x, width, state, names, heading }: LevelsProps) {
  const low = LOW;
  const high = low - gap * PER_GAP;
  const nm = wavelength(gap);
  const room = names ? 28 : 0;
  const left = x + room;
  const right = left + 62;
  const mid = (left + right) / 2;
  const fallen = state === 'light';
  const y = (low + high) / 2;
  return (
    <g>
      {heading && (
        <text x={x + 4} y={18} fontSize={16} fontWeight={700} fill={INK}>
          {heading}
        </text>
      )}
      <g stroke={INK} strokeWidth="2.5">
        <line x1={left} x2={right} y1={low} y2={low} />
        <line x1={left} x2={right} y1={high} y2={high} />
      </g>
      {names && (
        <g fontSize={16} fontWeight={700} fill={INK}>
          <text x={x} y={low + 5}>
            {names[0]}
          </text>
          <text x={x} y={high + 5}>
            {names[1]}
          </text>
        </g>
      )}
      <path
        d={`M${mid} ${high + 12} V${low - 14} m-6 -8 l6 8 l6 -8`}
        fill="none"
        stroke="#78716c"
        strokeWidth="2"
        strokeDasharray={fallen ? undefined : '4 4'}
      />
      <Ball x={mid} y={fallen ? low : high} r={8} color={ELECTRON} />
      {state === 'light' && (
        <path
          d={wave(right + 14, x + width, y, nm)}
          fill="none"
          stroke={colorOf(nm)}
          strokeWidth="4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
      {state === 'asked' && <Unknown x={(right + x + width) / 2} y={y} size={36} />}
    </g>
  );
}

const FROM = 400;
const TO = 750;
const strip = (nm: number) => 20 + ((nm - FROM) / (TO - FROM)) * 360;

/** The visible spectrum with a mark where the light falls. */
function Spectrum({ nm }: { nm: number | null }) {
  const id = useId();
  const stops = Array.from({ length: 15 }, (_, i) => FROM + ((TO - FROM) * i) / 14);
  return (
    <g>
      <defs>
        <linearGradient id={id}>
          {stops.map((at) => (
            <stop key={at} offset={(at - FROM) / (TO - FROM)} stopColor={colorOf(at)} />
          ))}
        </linearGradient>
      </defs>
      <rect x={20} y={166} width={360} height={16} rx={3} fill={`url(#${id})`} />
      <g fontSize={14} fill="#44403c" textAnchor="middle">
        {[400, 500, 600, 700].map((at) => (
          <text key={at} x={strip(at)} y={200}>
            {at}
            {at === 700 ? ' nm' : ''}
          </text>
        ))}
      </g>
      {nm !== null && (
        <path
          d={`M${strip(Math.max(FROM, Math.min(TO, nm)))} 164 l-7 -11 h14 z`}
          fill={INK}
          data-mark={Math.round(nm)}
        />
      )}
    </g>
  );
}

interface LightPictureProps {
  /** One atom, or two side by side. */
  atoms: readonly Omit<LevelsProps, 'x' | 'width'>[];
  /** The spectrum under one atom, with the light marked once it is out. */
  spectrum?: boolean;
  /** The largest gap the drawing keeps room for, where the student changes it. */
  most?: number;
  label: string;
}

export function LightPicture({ atoms, spectrum = false, most, label }: LightPictureProps) {
  const each = 380 / atoms.length;
  const tallest = most ?? Math.max(...atoms.map(({ gap }) => gap));
  const top = atoms.some(({ heading }) => heading) ? 0 : LOW - tallest * PER_GAP - 14;
  return (
    <svg
      viewBox={`0 ${top} 400 ${(spectrum ? 206 : 146) - top}`}
      className="mx-auto block h-auto w-full max-w-lg"
      role="img"
      aria-label={label}
    >
      {atoms.map((atom, i) => (
        <Levels key={atom.heading ?? i} {...atom} x={10 + i * each} width={each - 14} />
      ))}
      {spectrum && <Spectrum nm={atoms[0].state === 'light' ? wavelength(atoms[0].gap) : null} />}
    </svg>
  );
}
