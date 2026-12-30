import { Fragment } from 'react';

import {
  ROWS,
  amountAt,
  legBetween,
  legName,
  sameStation,
  unitAt,
  type Journey,
  type MassPicture,
  type Station,
} from '../data/leidakort';

/** Blue for a hvarfefni and green for a myndefni, as in every game (`game-ux-standard.md`). */
const ROLES = {
  hvarfefni: { head: 'text-blue-900', station: 'border-blue-300 bg-blue-50 text-blue-900' },
  myndefni: { head: 'text-green-900', station: 'border-green-300 bg-green-50 text-green-900' },
} as const;

/** Whether two stations follow each other on the route, in either order. */
const travelled = (route: readonly Station[], a: Station, b: Station) =>
  route.some((station, place) => {
    const next = route[place + 1];
    return (
      next !== undefined &&
      ((sameStation(station, a) && sameStation(next, b)) ||
        (sameStation(station, b) && sameStation(next, a)))
    );
  });

interface LegProps {
  name: string;
  /** Whether it stands on the route; one that does not is drawn dashed. */
  used: boolean;
  across?: boolean;
}

/** A line between two stations with the name of its ratio on it. */
function Leg({ name, used, across = false }: LegProps) {
  const line = used ? 'border-kvenno-orange' : 'border-dashed border-warm-300';
  return (
    <span
      className={`relative flex items-center justify-center ${across ? 'h-full w-full' : 'h-6 phone-land:h-5'}`}
      data-leg={used ? 'used' : 'open'}
    >
      <span
        aria-hidden="true"
        className={`absolute ${line} ${across ? 'inset-x-0 top-1/2 border-t-2' : 'inset-y-0 left-1/2 border-l-2'}`}
      />
      <span
        className={`relative whitespace-nowrap rounded bg-white px-1 text-xs leading-tight ${used ? 'font-bold tracking-tight text-kvenno-orange-700' : 'text-warm-600'}`}
      >
        {name}
      </span>
    </span>
  );
}

interface RouteMapProps {
  journey: Journey;
  route: readonly Station[];
  onVisit: (station: Station) => void;
}

/**
 * The map: one column for each substance and one row for each unit, with the ratios as lines
 * between them. Every station can be pressed; the last one on the route is where the student is.
 */
export function RouteMap({ journey, route, onVisit }: RouteMapProps) {
  const here = route[route.length - 1];

  const leg = (a: Station, b: Station, across?: boolean) => {
    const kind = legBetween(a, b);
    const used = travelled(route, a, b);
    return kind && (used || journey.legsShown) ? (
      <Leg name={legName(kind)} used={used} across={across} />
    ) : (
      <span className={across ? '' : 'h-6 phone-land:h-5'} />
    );
  };

  const station = (at: Station) => {
    const on = route.some((other) => sameStation(other, at));
    const current = sameStation(here, at);
    const mark = sameStation(at, journey.from)
      ? 'Byrjun'
      : sameStation(at, journey.to)
        ? 'Markið'
        : null;
    const amount = on ? amountAt(journey, at) : null;
    return (
      <button
        type="button"
        onClick={() => onVisit(at)}
        aria-pressed={on}
        aria-current={current ? 'step' : undefined}
        data-station={`${at.side}-${at.row}`}
        className={`flex min-h-11 w-full flex-col items-center justify-center rounded-lg border-2 px-1 text-sm font-semibold leading-tight phone-land:min-h-9 ${
          current
            ? 'border-kvenno-orange-600 bg-kvenno-orange-600 text-white'
            : on
              ? 'border-kvenno-orange bg-kvenno-orange-50 text-warm-900'
              : ROLES[journey.substances[at.side].role].station
        }`}
      >
        <span className="whitespace-nowrap">
          {amount && `${amount} `}
          {`${unitAt(journey, at)} `}
          <span className="sr-only">af {journey.substances[at.side].formula}</span>
        </span>
        {mark && <span className="text-xs font-normal">{mark}</span>}
      </button>
    );
  };

  const heading = (side: 0 | 1) => {
    const { formula, role } = journey.substances[side];
    return (
      <span className={`pb-1 text-center font-bold leading-tight ${ROLES[role].head}`}>
        {formula} <span className="block text-xs font-normal phone-land:inline">{role}</span>
      </span>
    );
  };

  return (
    <div
      role="group"
      aria-label="Flæðirit"
      className="mx-auto grid max-w-md grid-cols-[1fr_5.75rem_1fr] items-stretch"
      data-route-map
    >
      {heading(0)}
      <span />
      {heading(1)}
      {ROWS.map((unit, row) => (
        <Fragment key={unit}>
          {station({ side: 0, row })}
          {leg({ side: 0, row }, { side: 1, row }, true)}
          {station({ side: 1, row })}
          {row + 1 < ROWS.length && (
            <>
              {leg({ side: 0, row }, { side: 0, row: row + 1 })}
              <span />
              {leg({ side: 1, row }, { side: 1, row: row + 1 })}
            </>
          )}
        </Fragment>
      ))}
    </div>
  );
}

/** What was there before in warm grey, and the oxygen that joined it in red. */
const PART_FILLS = ['bg-warm-500', 'bg-red-600'] as const;

/** Two masses on one scale: the start, and what it became once the student has predicted. */
export function MassPair({ picture, revealed }: { picture: MassPicture; revealed: boolean }) {
  const { start, end } = picture;
  const total = end.parts.reduce((sum, { grams }) => sum + grams, 0);
  const width = (grams: number) => `${(grams / total) * 100}%`;
  return (
    <div
      role="img"
      aria-label={
        revealed
          ? `${start.name} ${start.label}, ${end.name.toLowerCase()} ${end.label}.`
          : `${start.name} ${start.label}, ${end.name.toLowerCase()} óþekkt.`
      }
      className="mx-auto grid max-w-md grid-cols-[5rem_1fr_4.25rem] items-center gap-x-2 gap-y-1.5 rounded-lg bg-warm-50 px-3 py-2 text-sm text-warm-800 phone:px-2"
      data-mass-pair
    >
      <span className="font-semibold">{start.name}</span>
      <span className="block h-6">
        <span
          className={`block h-full rounded ${PART_FILLS[0]}`}
          style={{ width: width(start.grams) }}
        />
      </span>
      <span className="whitespace-nowrap text-right font-semibold">{start.label}</span>

      <span className="font-semibold">{end.name}</span>
      <span className="flex h-6">
        {revealed ? (
          end.parts.map(({ name, grams }, place) => (
            <span
              key={name}
              className={`flex h-full items-center justify-center text-xs font-bold text-white first:rounded-l last:rounded-r ${PART_FILLS[place]}`}
              style={{ width: width(grams) }}
            >
              {name}
            </span>
          ))
        ) : (
          <span className="self-center font-bold text-warm-600">?</span>
        )}
      </span>
      <span className="whitespace-nowrap text-right font-semibold">{revealed && end.label}</span>
    </div>
  );
}
