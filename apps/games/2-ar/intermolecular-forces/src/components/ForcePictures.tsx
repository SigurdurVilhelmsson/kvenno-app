/**
 * The pictures on part 1's opening page: two molecules for each force, with the ends that pull
 * on each other face to face, and the three forces' strengths as ranges on one scale.
 *
 * They stand in the force cards where a widget of its own stood under them (`Styrkur
 * millisameindakrafta`). Its bars were made-up strengths, 2, 5 and 8, beside energy ranges
 * that say otherwise (clarity review, 2026-12-26).
 */

import { Ball, ELEMENT_VISUALS, Stick } from '@shared/components';
import { formatDecimal } from '@shared/utils';

import { FORCES, RANGE_MAX } from '../data/forces';
import type { ForceId } from '../utils/slips';

const WIDTH = 300;
const HEIGHT = 108;
const MID = 60;
const BOND = '#94a3b8';
/** One hue for each force, wherever this game draws one. */
export const FORCE_COLOR: Record<ForceId, string> = {
  london: '#9333ea',
  dipole: '#2563eb',
  hydrogen: '#0f766e',
};

interface Atom {
  el: string;
  x: number;
  y: number;
  charge?: 'δ+' | 'δ−';
}
interface Pair {
  label: string;
  /** Two molecules, each as its atoms; the first atom is bonded to the others. */
  molecules: [Atom[], Atom[]];
  /** From where to where the force is drawn. */
  pull: [number, number];
  /** The middle of each electron cloud that leans to the left. */
  clouds?: [number, number];
}

const PAIRS: Record<ForceId, Pair> = {
  london: {
    label:
      'Tvær Cl₂-sameindir hlið við hlið. Rafeindirnar eru þetta augnablik fleiri vinstra megin í báðum, svo að jákvæði endinn á annarri snýr að neikvæða endanum á hinni og þær dragast saman.',
    molecules: [
      [
        { el: 'Cl', x: 40, y: MID, charge: 'δ−' },
        { el: 'Cl', x: 92, y: MID, charge: 'δ+' },
      ],
      [
        { el: 'Cl', x: 208, y: MID, charge: 'δ−' },
        { el: 'Cl', x: 260, y: MID, charge: 'δ+' },
      ],
    ],
    pull: [122, 174],
    clouds: [66, 234],
  },
  dipole: {
    label:
      'Tvær HBr-sameindir hlið við hlið. Neikvæði endinn á annarri, Br, snýr að jákvæða endanum á hinni, H, og þær dragast saman.',
    molecules: [
      [
        { el: 'H', x: 36, y: MID, charge: 'δ+' },
        { el: 'Br', x: 92, y: MID, charge: 'δ−' },
      ],
      [
        { el: 'H', x: 208, y: MID, charge: 'δ+' },
        { el: 'Br', x: 264, y: MID, charge: 'δ−' },
      ],
    ],
    pull: [124, 184],
  },
  hydrogen: {
    label:
      'Tvær vatnssameindir. H-atóm í annarri þeirra, með jákvæða hlutahleðslu, snýr að O-atóminu í hinni og vetnistengi liggur á milli þeirra.',
    molecules: [
      [
        { el: 'O', x: 50, y: 52, charge: 'δ−' },
        { el: 'H', x: 104, y: 52, charge: 'δ+' },
        { el: 'H', x: 30, y: 90 },
      ],
      [
        { el: 'O', x: 212, y: 52, charge: 'δ−' },
        { el: 'H', x: 256, y: 26 },
        { el: 'H', x: 246, y: 88 },
      ],
    ],
    pull: [128, 182],
  },
};

const radius = (el: string) => (el === 'H' ? 14 : 21);

/** Two molecules of the force's own kind and the pull between them. */
export function ForcePicture({ id }: { id: ForceId }) {
  const { label, molecules, pull, clouds } = PAIRS[id];
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="mx-auto block h-auto w-full max-w-[19rem]"
      role="img"
      aria-label={label}
      data-force-picture={id}
    >
      {clouds?.map((x) => (
        <g key={x} fill={ELEMENT_VISUALS.N.color} data-cloud>
          <ellipse cx={x - 4} cy={MID} rx={62} ry={34} opacity={0.14} />
          <ellipse cx={x - 28} cy={MID} rx={36} ry={32} opacity={0.24} />
        </g>
      ))}
      <path
        d={`M${pull[0]} ${molecules[0][0].y} H${pull[1]}`}
        fill="none"
        stroke={FORCE_COLOR[id]}
        strokeWidth={6}
        strokeDasharray="0.1 12"
        strokeLinecap="round"
        data-pull
      />
      {molecules.map(([first, ...rest], i) => (
        <g key={i} data-molecule>
          {rest.map((atom) => (
            <Stick
              key={atom.x}
              x1={first.x}
              y1={first.y}
              x2={atom.x}
              y2={atom.y}
              color={BOND}
              width={10}
            />
          ))}
          {[first, ...rest].map((atom) => (
            <g key={atom.x}>
              <Ball
                x={atom.x}
                y={atom.y}
                r={radius(atom.el)}
                color={ELEMENT_VISUALS[atom.el].color}
                text={atom.el}
                textColor={atom.el === 'H' ? undefined : '#ffffff'}
                textSize={atom.el === 'H' ? 14 : 17}
                stroke={atom.el === 'H' ? '#94a3b8' : undefined}
              />
              {atom.charge && (
                <text
                  x={atom.x}
                  y={atom.y - radius(atom.el) - 5}
                  textAnchor="middle"
                  fontSize={15}
                  fontWeight={700}
                  className={atom.charge === 'δ+' ? 'fill-orange-700' : 'fill-sky-700'}
                >
                  {atom.charge}
                </text>
              )}
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

const TICKS = [0, 10, 20, 30, 40];
const share = (kJ: number) => `${(kJ / RANGE_MAX) * 100}%`;

/** `0,05 til 40`: a range as a student reads it. */
export const rangeText = ([low, high]: readonly [number, number]) =>
  `${formatDecimal(low)} til ${formatDecimal(high)}`;

/** The three forces' strengths, each from its weakest to its strongest, on one scale. */
export function ForceRanges() {
  return (
    <div data-force-ranges>
      <ul className="space-y-2">
        {FORCES.map((force) => (
          <li key={force.id}>
            <p className="flex flex-wrap justify-between gap-x-3 text-sm text-warm-800">
              <span className="font-semibold">{force.name}</span>
              <span>{rangeText(force.range)} kJ/mól</span>
            </p>
            <div aria-hidden="true" className="relative mt-0.5 h-3.5 rounded bg-warm-100">
              <div
                data-range={force.id}
                className="absolute inset-y-0 rounded"
                style={{
                  left: share(force.range[0]),
                  width: share(force.range[1] - force.range[0]),
                  background: FORCE_COLOR[force.id],
                }}
              />
            </div>
            {force.ends && (
              <p className="mt-0.5 flex justify-between text-xs text-warm-600">
                <span>{force.ends[0]}</span>
                <span>{force.ends[1]}</span>
              </p>
            )}
          </li>
        ))}
      </ul>
      <div aria-hidden="true" className="relative mt-1 h-5 text-xs text-warm-600">
        {TICKS.map((kJ) => (
          <span
            key={kJ}
            className={`absolute whitespace-nowrap ${kJ === 0 ? '' : kJ === RANGE_MAX ? '-translate-x-full' : '-translate-x-1/2'}`}
            style={{ left: share(kJ) }}
          >
            {kJ === RANGE_MAX ? `${kJ} kJ/mól` : kJ}
          </span>
        ))}
      </div>
    </div>
  );
}
