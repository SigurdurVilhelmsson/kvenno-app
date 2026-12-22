import { formatDecimal } from '@shared/utils';

import type { Reading } from '../data/varmabekkur';

/** The thermometer's column runs over this range, °C. Both salts stay well inside it. */
const SCALE = { from: 5, to: 40 };
const TUBE = { x: 96, top: 10, bottom: 128 };

/** How the liquid looks: as it came from the tap, warmed, or cooled. */
export type BeakerTone = 'room' | 'warm' | 'cold';

/** The beaker's marks: 50 mL at `first`, and `step` up for each 50 mL more. */
const MARKS = { first: 124, step: 21, floor: 140 };
const levelOf = (millilitres: number): number =>
  MARKS.first - ((millilitres - 50) / 50) * MARKS.step;

const LIQUID: Record<BeakerTone, string> = {
  room: '#bae6fd',
  warm: '#fecaca',
  cold: '#a5b4fc',
};

/**
 * The 250 mL beaker with the thermometer standing in it. The column's height
 * follows the temperature; the number is printed under the picture, as the
 * other tools on a bench print theirs.
 */
export function BeakerView({
  water,
  temp,
  tone = 'room',
  caption,
  reading,
  earlier,
  size = 'w-36 phone:w-28',
  volume = 100,
  holds = 'vatni',
}: {
  /** Whether the liquid is in the beaker yet. */
  water: boolean;
  /** What the thermometer shows, or `null` where it is not in the beaker yet. */
  temp: number | null;
  tone?: BeakerTone;
  caption?: string;
  /** The reading, written under the picture where the bench gives it. */
  reading?: string;
  /** An earlier reading, kept under the one shown now: "Upphaf: 21,5 °C". */
  earlier?: string;
  /** Width classes, for where three tools stand side by side. */
  size?: string;
  /** How much liquid there is, in mL: its surface stands at that mark. */
  volume?: number;
  /** What the liquid is, in the dative, for the picture's name: "vatni", "lausn". */
  holds?: string;
}) {
  const share =
    temp === null ? 0 : Math.max(0, Math.min(1, (temp - SCALE.from) / (SCALE.to - SCALE.from)));
  const columnTop = TUBE.bottom - share * (TUBE.bottom - TUBE.top - 6);
  const label = [
    water ? `Bikarglas með ${holds}.` : 'Tómt bikarglas.',
    temp === null ? '' : `Hitamælirinn sýnir ${formatDecimal(temp, 1)} °C.`,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <figure className={`mx-auto ${size}`} data-beaker data-tone={tone}>
      {caption && (
        <figcaption className="text-center text-xs font-semibold text-warm-600">
          {caption}
        </figcaption>
      )}
      <svg viewBox="0 0 140 150" className="w-full h-auto" role="img" aria-label={label}>
        {water && (
          <rect
            x="24"
            y={levelOf(volume)}
            width="92"
            height={MARKS.floor - levelOf(volume)}
            fill={LIQUID[tone]}
            data-liquid
          />
        )}
        {/* The beaker: straight sides, a lip and a spout. */}
        <path
          d="M18 24 l6 6 v104 q0 8 8 8 h76 q8 0 8 -8 v-104 l6 -6"
          fill="none"
          stroke="#64748b"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {[50, 100, 150, 200].map((ml, i) => (
          <line
            key={ml}
            x1="24"
            x2="34"
            y1={MARKS.first - i * MARKS.step}
            y2={MARKS.first - i * MARKS.step}
            stroke="#94a3b8"
            strokeWidth="1"
          />
        ))}
        {temp !== null && (
          <g data-thermometer>
            <rect
              x={TUBE.x - 4}
              y={TUBE.top}
              width="8"
              height={TUBE.bottom - TUBE.top}
              rx="4"
              fill="#ffffff"
              stroke="#57534e"
              strokeWidth="1.2"
            />
            <rect
              x={TUBE.x - 1.5}
              y={columnTop}
              width="3"
              height={TUBE.bottom - columnTop}
              fill="#dc2626"
            />
            <circle cx={TUBE.x} cy={TUBE.bottom + 2} r="6" fill="#dc2626" stroke="#57534e" />
          </g>
        )}
      </svg>
      {earlier && (
        <p className="text-center text-xs text-warm-600 whitespace-nowrap" data-earlier>
          {earlier}
        </p>
      )}
      {reading && (
        <p
          className="text-center text-sm font-semibold text-warm-800 whitespace-nowrap"
          data-reading
        >
          {reading}
        </p>
      )}
    </figure>
  );
}

/**
 * The thermometer read every half minute after the salt went in. The student
 * finds the extreme in it: the worksheet's "hæsta hitastigið sem lausnin nær",
 * and the lowest where the solution cools.
 */
export function ReadingsTable({ readings }: { readings: Reading[] }) {
  return (
    <table className="mx-auto text-sm tabular-nums phone:text-xs" data-readings>
      <caption className="mb-1 text-xs font-semibold text-warm-600">
        Aflestur af hitamælinum
      </caption>
      <thead>
        <tr className="border-b-2 border-warm-300 text-warm-700">
          <th scope="col" className="px-2 py-0.5 text-right font-semibold phone:py-0">
            Tími (s)
          </th>
          <th scope="col" className="px-2 py-0.5 text-right font-semibold phone:py-0">
            Hiti (°C)
          </th>
        </tr>
      </thead>
      <tbody>
        {readings.map((reading) => (
          <tr key={reading.time} className="border-b border-warm-200">
            <th scope="row" className="px-2 py-0.5 text-right font-normal text-warm-700 phone:py-0">
              {reading.time}
            </th>
            <td className="px-2 py-0.5 text-right text-warm-900 phone:py-0">
              {formatDecimal(reading.temp, 1)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A few named numbers and formulas, where a station has no tools to show. */
export function Given({ lines, formulas }: { lines: [string, string][]; formulas: string[] }) {
  return (
    <div className="space-y-3 phone:space-y-2" data-given>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm text-warm-800">
        {lines.map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="font-semibold text-warm-700">{name}</dt>
            <dd className="tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <ul className="space-y-1 rounded-lg border-2 border-warm-200 bg-warm-50 p-3 text-sm font-semibold text-warm-800 phone:p-2">
        {formulas.map((formula) => (
          <li key={formula}>{formula}</li>
        ))}
      </ul>
    </div>
  );
}
