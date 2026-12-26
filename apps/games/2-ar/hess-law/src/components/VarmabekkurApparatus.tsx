import { Beaker, Thermometer, Unknown } from '@shared/components';
import { printDecimal } from '@shared/utils';

import type { Reading } from '../data/varmabekkur';

/** The thermometer's column runs over this range, °C. Both salts stay well inside it. */
const SCALE = { from: 5, to: 40 };
const TUBE = { x: 96, top: 8, foot: 136, width: 9 };

/** How the liquid looks: as it came from the tap, warmed, or cooled. */
export type BeakerTone = 'room' | 'warm' | 'cold';

/** The beaker's marks: 50 mL at `first`, and `step` up for each 50 mL more. */
const MARKS = { first: 124, step: 21, floor: 141 };
const levelOf = (millilitres: number): number =>
  MARKS.first - ((millilitres - 50) / 50) * MARKS.step;
const GLASS = { x: 24, y: 24, width: 92 };

const LIQUID: Record<BeakerTone, string> = {
  room: '#a9d8e7',
  warm: '#f3b9b0',
  cold: '#a3b1ee',
};

interface BeakerDrawing {
  /** Whether the liquid is in the beaker yet. */
  water: boolean;
  /** What the thermometer shows, or `null` where it is not in the beaker yet. */
  temp: number | null;
  tone?: BeakerTone;
  /** How much liquid there is, in mL: its surface stands at that mark. */
  volume?: number;
  /** What the liquid is, in the dative, for the picture's name: "vatni", "lausn". */
  holds?: string;
  /** The temperature is what the student is asked about: a question mark stands for the thermometer. */
  asked?: boolean;
}

/** What a screen reader hears of the beaker. */
const beakerLabel = ({ water, temp, holds = 'vatni', asked }: BeakerDrawing): string =>
  [
    water ? `Bikarglas með ${holds}.` : 'Tómt bikarglas.',
    asked
      ? 'Hitastigið er það sem spurt er um.'
      : temp === null
        ? ''
        : `Hitamælirinn sýnir ${printDecimal(temp, 1)} °C.`,
  ]
    .filter(Boolean)
    .join(' ');

/** The 250 mL beaker and the thermometer in it, 140 by 150. */
function DrawnBeaker({ water, temp, tone = 'room', volume = 100, asked }: BeakerDrawing) {
  return (
    <>
      <Beaker
        {...GLASS}
        height={MARKS.floor - GLASS.y}
        level={water ? levelOf(volume) : null}
        color={LIQUID[tone]}
        line={2}
      >
        {asked ? (
          <Unknown
            x={GLASS.x + GLASS.width / 2}
            y={(levelOf(volume) + MARKS.floor) / 2}
            size={36}
          />
        ) : (
          temp !== null && (
            <Thermometer
              x={TUBE.x}
              y={TUBE.top}
              foot={TUBE.foot}
              width={TUBE.width}
              share={(temp - SCALE.from) / (SCALE.to - SCALE.from)}
            />
          )
        )}
      </Beaker>
      {[50, 100, 150, 200].map((ml, i) => (
        <line
          key={ml}
          x1="26"
          x2="35"
          y1={MARKS.first - i * MARKS.step}
          y2={MARKS.first - i * MARKS.step}
          stroke="#64748b"
          strokeWidth="1.2"
        />
      ))}
    </>
  );
}

/**
 * The 250 mL beaker with the thermometer standing in it. The column's height
 * follows the temperature; the number is printed under the picture, as the
 * other tools on a bench print theirs.
 */
export function BeakerView({
  caption,
  reading,
  earlier,
  size = 'w-36 phone:w-28',
  ...beaker
}: BeakerDrawing & {
  caption?: string;
  /** The reading, written under the picture where the bench gives it. */
  reading?: string;
  /** An earlier reading, kept under the one shown now: "Upphaf: 21,5 °C". */
  earlier?: string;
  /** Width classes, for where three tools stand side by side. */
  size?: string;
}) {
  return (
    <figure
      className={`mx-auto ${size}`}
      data-beaker
      data-tone={beaker.tone ?? 'room'}
      data-millilitres={beaker.water ? (beaker.volume ?? 100) : 0}
    >
      {caption && (
        <figcaption className="text-center text-xs font-semibold text-warm-600">
          {caption}
        </figcaption>
      )}
      <svg
        viewBox="0 0 140 150"
        className="w-full h-auto"
        role="img"
        aria-label={beakerLabel(beaker)}
      >
        <DrawnBeaker {...beaker} />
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

const HEAT = '#dc2626';
/** Where heat leaves the warm beaker: over its open mouth, and through its walls. */
const LOSSES = [
  'M52 14 V-14 M46 -6 L52 -15 L58 -6',
  'M10 104 H-20 M-11 98 L-21 104 L-11 110',
  'M130 104 H160 M151 98 L161 104 L151 110',
];

/** The open beaker with the warm solution in it, and once shown, the heat that leaves it. */
export function OpenBeakerView({ temp, revealed }: { temp: number; revealed: boolean }) {
  return (
    <svg
      viewBox="-30 -18 200 168"
      className="mx-auto h-auto w-44 phone:w-32"
      role="img"
      aria-label={`Opið bikarglas með heitri lausn stendur á borði.${
        revealed ? ' Varmi fer úr því upp í loftið og út um glerið.' : ''
      }`}
      data-open-beaker
    >
      <DrawnBeaker water temp={temp} tone="warm" />
      {revealed &&
        LOSSES.map((d) => (
          <path
            key={d}
            d={d}
            fill="none"
            stroke={HEAT}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            data-heat-loss
          />
        ))}
    </svg>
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
              {printDecimal(reading.temp, 1)}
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
