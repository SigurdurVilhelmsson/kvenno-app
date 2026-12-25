import { Fragment } from 'react';

import {
  GRAMS,
  GRAMS_LEFT,
  acidLeft,
  balloonMl,
  balloonText,
  gramsText,
  leftText,
  signed,
  stripsLeft,
  stripsText,
  type Flask,
  type TableColumn,
} from '../data/blodrur';
import { Molecule } from './Molecule';

/** The drawings of Þrjár blöðrur: flasks with balloons, molecules in rows, a table and masses. */

// --- The flasks -------------------------------------------------------------------------------

const NECK = { x: 50, y: 68 };
const BODY = { top: 82, bottom: 116, neck: 6, base: 30 };
/** The largest balloon the page can blow up, and the radius it is drawn with. */
const LARGEST = { ml: 1920, r: 33 };

/** The balloon is a sphere: its radius goes as the cube root of the gas in it. */
const balloonR = (ml: number) => LARGEST.r * Math.cbrt(ml / LARGEST.ml);

const halfWidth = (y: number) =>
  BODY.neck + ((y - BODY.top) / (BODY.bottom - BODY.top)) * (BODY.base - BODY.neck);
const acidTop = (ml: number) => BODY.bottom - 4 - (ml / 50) * 6;

function Strips({ count, left, y, columns }: Record<'count' | 'left' | 'y' | 'columns', number>) {
  return Array.from({ length: count }, (_, i) => (
    <rect
      key={i}
      x={left + (i % columns) * 9}
      y={y + Math.floor(i / columns) * 5}
      width={7}
      height={3}
      rx={1}
      className="fill-warm-600"
      data-strip
    />
  ));
}

/**
 * One flask with a balloon on its neck. Before the strips are tipped in the balloon hangs empty
 * with them inside; afterwards it holds the gas, and what was not used up lies in the flask.
 */
export function BalloonFlask({
  name,
  flask,
  run,
  top = 0,
}: {
  name: string;
  flask: Flask;
  /** Whether the strips have gone into the acid. */
  run: boolean;
  /** Empty space cut from above the balloon, for a page whose balloons are smaller. */
  top?: number;
}) {
  const level = acidTop(flask.acidMl);
  const r = balloonR(balloonMl(flask));
  const wide = halfWidth(level);
  return (
    <figure className="min-w-0 text-center" data-flask={name}>
      <svg
        viewBox={`0 ${top} 100 ${118 - top}`}
        className="mx-auto block h-auto w-full max-w-[9rem] phone-land:max-w-[6.5rem]"
        role="img"
        aria-label={
          run
            ? `${name}: ${balloonText(flask)} af vetni í blöðrunni. Eftir í flöskunni: ${leftText(flask)}.`
            : `${name}: ${flask.acidMl} mL af sýru í flöskunni og ${stripsText(flask.strips)} í tómri blöðru.`
        }
      >
        <path
          d={`M${NECK.x - wide} ${level}H${NECK.x + wide}L${NECK.x + BODY.base} ${BODY.bottom}H${NECK.x - BODY.base}Z`}
          className={!run || acidLeft(flask) ? 'fill-amber-200' : 'fill-sky-200'}
        />
        <path
          d={`M${NECK.x - BODY.neck} ${NECK.y}V${BODY.top}L${NECK.x - BODY.base} ${BODY.bottom}H${NECK.x + BODY.base}L${NECK.x + BODY.neck} ${BODY.top}V${NECK.y}`}
          className="fill-none stroke-warm-500"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        {run ? (
          <>
            <circle
              cx={NECK.x}
              cy={NECK.y - r}
              r={r}
              className="fill-orange-300 stroke-orange-500"
              strokeWidth={1.5}
            />
            <Strips count={stripsLeft(flask)} left={NECK.x - 22} y={BODY.bottom - 4} columns={5} />
          </>
        ) : (
          <>
            <path
              d={`M${NECK.x - BODY.neck} ${NECK.y}C${NECK.x - BODY.neck} 54 88 50 92 76C94 98 68 98 68 80C68 72 62 ${NECK.y} ${NECK.x + BODY.neck} ${NECK.y}Z`}
              className="fill-orange-300 stroke-orange-500"
              strokeWidth={1.5}
            />
            <Strips count={flask.strips} left={71.5} y={76} columns={2} />
          </>
        )}
        <line
          x1={NECK.x - BODY.neck - 2}
          x2={NECK.x + BODY.neck + 2}
          y1={NECK.y}
          y2={NECK.y}
          className="stroke-orange-600"
          strokeWidth={3}
        />
      </svg>
      <figcaption className="text-sm leading-snug text-warm-800 phone-land:text-xs">
        <span className="font-bold">{name}</span>
        <span className="block whitespace-nowrap font-semibold tabular-nums">
          {run ? balloonText(flask) : stripsText(flask.strips)}
        </span>
        {run && <span className="block whitespace-nowrap">eftir: {leftText(flask)}</span>}
      </figcaption>
    </figure>
  );
}

// --- Molecules --------------------------------------------------------------------------------

export interface MoleculeRow {
  formula: string;
  color: string;
  /** Used up: drawn faint. */
  used: number;
  /** There now. */
  there: number;
  /** Called for but not to be had: an outline. */
  missing?: number;
}

/** A row for each substance: what is there, what has been used up and what is missing. */
export function MoleculeRows({ rows, label }: { rows: readonly MoleculeRow[]; label: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className="mx-auto grid w-fit grid-cols-[2.25rem_auto] items-center gap-y-1 rounded-lg bg-warm-50 px-2 py-1.5"
      data-molecule-rows
    >
      {rows.map(({ formula, color, used, there, missing = 0 }) => (
        <Fragment key={formula}>
          <span className="text-sm font-semibold text-warm-700">{formula}</span>
          <span
            className="flex min-h-7 gap-0.5"
            data-row={formula}
            data-used={used}
            data-there={there}
            data-missing={missing}
          >
            {Array.from({ length: used + there }, (_, i) => (
              <Molecule
                key={i}
                formula={formula}
                color={color}
                size={28}
                className={i < used ? 'opacity-25 shadow-none!' : ''}
              />
            ))}
            {Array.from({ length: missing }, (_, i) => (
              <span
                key={`missing-${i}`}
                className="size-7 rounded-full border-2 border-dashed border-warm-400"
              />
            ))}
          </span>
        </Fragment>
      ))}
    </div>
  );
}

// --- The table --------------------------------------------------------------------------------

const ROWS = [
  { key: 'before', label: 'Í byrjun' },
  { key: 'change', label: 'Breyting' },
  { key: 'after', label: 'Í lokin' },
] as const;

/** Fyrir hvert efni: í byrjun, breyting, í lokin. The coefficient stands with the formula. */
export function ChangeTable({ columns }: { columns: readonly TableColumn[] }) {
  return (
    <table className="mt-2 w-full table-fixed text-sm tabular-nums text-warm-800" data-change-table>
      <thead className="border-b border-warm-300">
        <tr>
          <td className="w-20" />
          {columns.map(({ formula, coeff }) => (
            <th
              key={formula}
              scope="col"
              className="whitespace-nowrap px-1 py-0.5 text-right font-semibold"
            >
              {coeff > 1 && `${coeff} `}
              {formula}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {ROWS.map(({ key, label }) => (
          <tr key={key} className={key === 'after' ? 'border-t border-warm-300 font-bold' : ''}>
            <th scope="row" className="py-0.5 text-left font-semibold">
              {label}
            </th>
            {columns.map((column) => (
              <td
                key={column.formula}
                className={`px-1 py-0.5 text-right ${key === 'after' && column.after < 0 ? 'text-red-700' : ''}`}
              >
                {key === 'change'
                  ? signed(column.change)
                  : column[key] < 0
                    ? signed(column[key])
                    : column[key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// --- The masses -------------------------------------------------------------------------------

const MOST_GRAMS = 12;

/** The two masses put in, and after the reaction what is left of them and what was made. */
export function MassBars({ run }: { run: boolean }) {
  const bars = [
    { name: 'Vetni', before: GRAMS, after: GRAMS_LEFT.vetni, fill: 'bg-blue-500' },
    { name: 'Súrefni', before: GRAMS, after: GRAMS_LEFT.surefni, fill: 'bg-red-500' },
    { name: 'Vatn', before: 0, after: GRAMS_LEFT.vatn, fill: 'bg-violet-500' },
  ];
  const width = (grams: number) => `${(grams / MOST_GRAMS) * 100}%`;
  return (
    <div
      role="img"
      aria-label={`${run ? 'Eftir hvarfið' : 'Fyrir hvarfið'}: ${bars
        .map(
          ({ name, before, after }) => `${name.toLowerCase()} ${gramsText(run ? after : before)}`
        )
        .join(', ')}.`}
      className="mx-auto grid max-w-sm grid-cols-[4rem_1fr_3.75rem] items-center gap-x-2 gap-y-1.5 rounded-lg bg-warm-50 px-3 py-2 text-sm text-warm-800"
      data-mass-bars
    >
      {bars.map(({ name, before, after, fill }) => (
        <Fragment key={name}>
          <span className="font-semibold">{name}</span>
          <span className="relative block h-5">
            <span
              className="absolute inset-y-0 left-0 rounded border border-dashed border-warm-400"
              style={{ width: width(before) }}
            />
            <span
              className={`absolute inset-y-0 left-0 rounded ${fill}`}
              style={{ width: width(run ? after : before) }}
            />
          </span>
          <span className="whitespace-nowrap text-right font-semibold tabular-nums">
            {gramsText(run ? after : before)}
          </span>
        </Fragment>
      ))}
    </div>
  );
}
