import type { ReactNode } from 'react';

import { GLASS_LINE, pool, shadow } from '@shared/components';

import { K_UNIT, inverseText, molarityText, rateConstantText, type Row } from '../data/hradabekkur';

/** Where a run on the bench stands: before the pouring, while the clock runs, once the cross is gone. */
export type RunState = 'ready' | 'running' | 'done';

const CROSS_LABEL: Record<RunState, string> = {
  ready: 'Bikarglas með Na₂S₂O₃-lausn stendur á krossi. Lausnin er tær og krossinn sést.',
  running: 'Saltsýran er komin út í. Lausnin gruggast.',
  done: 'Lausnin er orðin gruggug. Krossinn sést ekki lengur.',
};

/**
 * The beaker on its cross, seen from above, as the student stands over it in
 * the laboratory. The sulfur clouds the solution until the cross is gone.
 *
 * The clouding is one CSS transition as long as the run, so nothing here is
 * timed in script: the screen's own timer says when the run is over.
 */
export function CrossView({
  state,
  runMs,
  size = 'w-32 phone:w-24',
}: {
  state: RunState;
  /** How long the run takes on screen, in ms. */
  runMs: number;
  size?: string;
}) {
  return (
    <figure className={`mx-auto shrink-0 ${size}`} data-cross data-state={state} data-live>
      <figcaption className="text-center text-xs font-semibold text-warm-600">
        Séð ofan í glasið
      </figcaption>
      <svg
        viewBox="0 0 140 140"
        className="w-full h-auto"
        role="img"
        aria-label={CROSS_LABEL[state]}
      >
        {/* The sheet of paper and the cross drawn on it. */}
        <rect x="6" y="6" width="128" height="128" rx="4" fill="#fffbeb" stroke="#d6d3d1" />
        <path
          d="M46 46 L94 94 M94 46 L46 94"
          stroke="#1c1917"
          strokeWidth="7"
          strokeLinecap="round"
          data-cross-mark
        />
        {/* The beaker's shadow on the paper. */}
        <circle cx="75" cy="76" r="60" fill={shadow()} opacity="0.7" />
        {/* The solution: clear at first, then clouded by the sulfur. */}
        <circle cx="70" cy="70" r="47" fill={pool('#cfeaf3')} opacity="0.5" />
        <circle
          cx="70"
          cy="70"
          r="47"
          fill={pool('#fdeeb8')}
          data-clouding
          style={{
            opacity: state === 'ready' ? 0 : 1,
            transition:
              state === 'running' ? `opacity ${runMs}ms cubic-bezier(0.45, 0, 1, 1)` : 'none',
          }}
        />
        {/* The beaker's rim, with its thickness and its spout, and the light on it. */}
        <path
          d="M70 21 a49 49 0 1 1 -0.1 0 M62 22 l8 -9 l8 9"
          fill="none"
          stroke="#dbe6ec"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path
          d="M70 18.5 a51.5 51.5 0 1 1 -0.1 0 M60 20.5 l10 -11 l10 11"
          fill="none"
          stroke={GLASS_LINE}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <circle cx="70" cy="70" r="46.5" fill="none" stroke={GLASS_LINE} strokeWidth="1.1" />
        <path
          d="M32 47 A44 44 0 0 1 50 31"
          fill="none"
          stroke="#ffffff"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.85"
        />
      </svg>
    </figure>
  );
}

const TICK_STEP = 30;

/**
 * The clock as a bar: it fills while the run goes and stops where the cross
 * disappeared, so two runs can be compared by length as well as by number. The
 * reading is printed only once the run is over.
 */
export function ClockBar({
  label,
  time,
  span,
  state,
  runMs = 0,
}: {
  /** What the bar times: "Klukkan", or the line it belongs to. */
  label: ReactNode;
  /** The clock when the cross was gone, as it shows: whole seconds. */
  time: string;
  /** The bar's full length, in s. */
  span: number;
  state: RunState;
  runMs?: number;
}) {
  const share = Math.min(1, Number(time) / span);
  const ticks = Array.from({ length: span / TICK_STEP + 1 }, (_, i) => i * TICK_STEP);
  return (
    <div className="min-w-0 flex-1" data-clock data-state={state} data-live>
      <div className="flex items-baseline justify-between gap-2">
        <span className="min-w-0 text-xs font-semibold text-warm-600">{label}</span>
        <span
          className="shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums text-warm-900"
          data-reading
        >
          {state === 'done' ? `${time} s` : state === 'running' ? 'Klukkan gengur' : '0 s'}
        </span>
      </div>
      <div
        className="mt-1 h-4 overflow-hidden rounded border border-warm-300 bg-warm-100"
        aria-hidden="true"
      >
        <div
          className="h-full origin-left bg-sky-400"
          data-clock-fill
          style={{
            width: `${share * 100}%`,
            transform: `scaleX(${state === 'ready' ? 0 : 1})`,
            transition: state === 'running' ? `transform ${runMs}ms linear` : 'none',
          }}
        />
      </div>
      <div
        className="relative mt-0.5 h-4 text-[10px] tabular-nums text-warm-500"
        aria-hidden="true"
      >
        {ticks.map((tick, i) => (
          <span
            key={tick}
            className="absolute top-0 whitespace-nowrap"
            style={
              i === 0
                ? { left: 0 }
                : i === ticks.length - 1
                  ? { right: 0 }
                  : { left: `${(tick / span) * 100}%`, transform: 'translateX(-50%)' }
            }
          >
            {i === ticks.length - 1 ? `${tick} s` : tick}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The columns a table of lines can show, in the order of the Mæliblað. */
export type LineColumn = 'thio' | 'acid' | 'time' | 'inverse' | 'k';

const COLUMN_LABEL: Record<LineColumn, string> = {
  thio: '[S₂O₃²⁻] (M)',
  acid: '[H⁺] (M)',
  time: 'Tími (s)',
  inverse: '1/t (s⁻¹)',
  k: `k (${K_UNIT})`,
};

const cell = (row: Row, column: LineColumn): string => {
  switch (column) {
    case 'thio':
      return molarityText(row, 'thio');
    case 'acid':
      return molarityText(row, 'acid');
    case 'time':
      return row.time;
    case 'inverse':
      return inverseText(row);
    case 'k':
      return rateConstantText(row);
  }
};

/**
 * A few lines of the Mæliblað set beside the question they answer, with only
 * the columns the question is about. On a phone the Mæliblað itself is below
 * the controls, out of sight while the student answers.
 */
export function LineTable({
  caption,
  rows,
  columns,
}: {
  caption: string;
  rows: Row[];
  columns: LineColumn[];
}) {
  return (
    <table className="mx-auto text-sm tabular-nums phone:text-xs" data-line-table>
      <caption className="mb-1 text-xs font-semibold text-warm-600">{caption}</caption>
      <thead>
        <tr className="border-b-2 border-warm-300 text-warm-700">
          <th scope="col" className="px-2 py-0.5 text-left font-semibold phone:py-0">
            Lína
          </th>
          {columns.map((column) => (
            <th
              key={column}
              scope="col"
              className="whitespace-nowrap px-2 py-0.5 text-right font-semibold phone:py-0"
            >
              {COLUMN_LABEL[column]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.line} className="border-b border-warm-200">
            <th
              scope="row"
              className="px-2 py-0.5 text-left font-semibold text-warm-800 phone:py-0"
            >
              {row.line}
            </th>
            {columns.map((column) => (
              <td key={column} className="px-2 py-0.5 text-right text-warm-900 phone:py-0">
                {cell(row, column)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A law or a finding, set off as the benches set off their formulas. */
export function Statements({ lines }: { lines: string[] }) {
  return (
    <ul
      className="space-y-1 rounded-lg border-2 border-warm-200 bg-warm-50 p-3 text-sm font-semibold text-warm-800 phone:p-2"
      data-statements
    >
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}
