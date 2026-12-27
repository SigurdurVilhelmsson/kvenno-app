import { Fragment } from 'react';

import { Balloon, ConicalFlask, WATER, ball, darker, metal } from '@shared/components';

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
const BOTTOM = 115;
const HALF_NECK = 6;
/** The acid, and what stands in the flask once it has all reacted. Both are clear liquids; the
 * acid has the pale yellow it has on every page of this opening. */
const ACID = '#f3d987';
const RUBBER = '#fb923c';
const STRIP = '#8d979f';
/** The largest balloon the page can blow up, and the radius it is drawn with. */
const LARGEST = { ml: 1920, r: 33 };

/** The balloon is a sphere: its radius goes as the cube root of the gas in it. */
const balloonR = (ml: number) => LARGEST.r * Math.cbrt(ml / LARGEST.ml);

const acidTop = (ml: number) => BOTTOM - 4 - (ml / 50) * 6;

function Strips({ count, left, y, columns }: Record<'count' | 'left' | 'y' | 'columns', number>) {
  return Array.from({ length: count }, (_, i) => (
    <rect
      key={i}
      x={left + (i % columns) * 9}
      y={y + Math.floor(i / columns) * 5}
      width={7}
      height={3}
      rx={0.8}
      fill={metal(STRIP, 'across')}
      stroke={darker(STRIP, 0.45)}
      strokeWidth={0.4}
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
        <ConicalFlask
          cx={NECK.x}
          y={NECK.y}
          width={60}
          height={BOTTOM - NECK.y}
          neck={2 * HALF_NECK}
          level={level}
          color={!run || acidLeft(flask) ? ACID : WATER}
        >
          {run && (
            <Strips count={stripsLeft(flask)} left={NECK.x - 22} y={BOTTOM - 4} columns={5} />
          )}
        </ConicalFlask>
        {run ? (
          <Balloon
            x={NECK.x}
            y={NECK.y + 3}
            r={r}
            color={RUBBER}
            neck={{ half: HALF_NECK + 2.4, height: 3.4 }}
          />
        ) : (
          <>
            {/* Empty: it hangs over the side of the neck with the strips lying in it. */}
            <path
              d={`M${NECK.x - HALF_NECK - 2.4} ${NECK.y + 3}C${NECK.x - HALF_NECK - 1} 54 88 50 92 76C94 98 68 98 68 82C68 75 62 ${NECK.y + 1} ${NECK.x + HALF_NECK + 2.4} ${NECK.y + 3}Z`}
              fill={ball(RUBBER)}
              stroke={darker(RUBBER, 0.25)}
              strokeWidth={1}
            />
            <Strips count={flask.strips} left={71.5} y={76} columns={2} />
          </>
        )}
      </svg>
      <figcaption className="text-sm leading-snug text-warm-800 phone-land:text-xs">
        <span className="font-bold">{name}</span>
        <span className="block whitespace-nowrap font-semibold tabular-nums">
          {run ? `vetni: ${balloonText(flask)}` : stripsText(flask.strips)}
        </span>
        {run && <span className="block whitespace-nowrap">eftir: {leftText(flask)}</span>}
      </figcaption>
    </figure>
  );
}

/** What the two colours of liquid in the flasks stand for. */
export function AcidKey() {
  return (
    <p className="mt-1 flex flex-wrap justify-center gap-x-4 text-xs text-warm-700" data-acid-key>
      {[
        { color: ACID, text: 'sýra eftir' },
        { color: WATER, text: 'sýran búin' },
      ].map(({ color, text }) => (
        <span key={text} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-3 rounded-sm border border-warm-300"
            style={{ backgroundColor: color }}
          />
          {text}
        </span>
      ))}
    </p>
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

/** What a faint ball and a dashed ring stand for. */
export function MoleculeKey({ missing = false }: { missing?: boolean }) {
  return (
    <p
      className="mt-1 flex flex-wrap justify-center gap-x-4 text-xs text-warm-700"
      data-molecule-key
    >
      <span className="flex items-center gap-1.5">
        <span aria-hidden="true" className="size-3 rounded-full bg-warm-600 opacity-25" />
        búin
      </span>
      {missing && (
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-3 rounded-full border border-dashed border-warm-500"
          />
          vantar
        </span>
      )}
    </p>
  );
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
              {coeff > 1 && coeff}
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
  const chart = (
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
  return (
    <>
      {chart}
      {run && (
        <p className="mt-1 text-center text-xs text-warm-700">Strikalína: massinn í byrjun</p>
      )}
    </>
  );
}
