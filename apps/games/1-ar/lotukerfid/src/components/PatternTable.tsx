import { type Element } from '../data/elements';
import {
  BOTTOM,
  FITS_SAID,
  GAP_SAID,
  LEGEND,
  TABLE_LABEL,
  TICK_LEGEND,
  TOP,
  hydrogensOf,
  type BottomNumber,
  type Row,
  type TopNumber,
} from '../data/mynstrid';

/**
 * The elements in rows, each with its two numbers. A cell's colour is the number of hydrogen
 * atoms one atom binds, so a column that agrees is one colour from top to bottom; the number is
 * printed as well. Green and red are left to verdicts.
 */

const COLOURS = [
  'border-warm-300 bg-white',
  'border-sky-300 bg-sky-100',
  'border-violet-300 bg-violet-100',
  'border-amber-300 bg-amber-100',
  'border-slate-400 bg-slate-200',
];

interface Props {
  rows: readonly Row[];
  top?: TopNumber;
  bottom?: BottomNumber;
  /** Columns that agree get a tick under them. Without it no line is kept for ticks. */
  matching?: readonly number[];
  /** Empty places drawn as gaps in the row, and what each one shows. */
  gaps?: readonly { row: number; column: number; mark?: string }[];
  /** Elements that have just come in, drawn with a thicker edge. */
  fresh?: readonly Element[];
  /** Rows to keep room for, so that what stands below does not move. */
  room?: number;
}

export function PatternTable({
  rows,
  top = 'mass',
  bottom = 'hydrogens',
  matching,
  gaps = [],
  fresh = [],
  room = rows.length,
}: Props) {
  const columns = Math.max(...rows.map((row) => row.length));
  const spare = Math.max(0, room - rows.length);
  return (
    <div data-pattern>
      <table className="w-full table-fixed border-separate border-spacing-0.5 text-center">
        <caption className="sr-only">{TABLE_LABEL}</caption>
        <tbody>
          {rows.map((row, y) => (
            <tr key={y}>
              {row.map((e, x) => {
                if (e) {
                  const upper = TOP[top](e);
                  const lower = BOTTOM[bottom](e);
                  return (
                    <td
                      key={x}
                      data-element={e.symbol}
                      className={`h-13 rounded border p-0 leading-tight phone-land:h-11 ${COLOURS[hydrogensOf(e)]} ${
                        fresh.includes(e) ? 'ring-2 ring-inset ring-warm-700' : ''
                      }`}
                    >
                      <span className="block text-[0.6875rem] text-warm-700" aria-hidden="true">
                        {upper.shown}
                      </span>
                      <span className="block text-sm font-bold text-warm-900">{e.symbol}</span>
                      <span
                        className="block whitespace-nowrap text-[0.6875rem] font-semibold text-warm-800"
                        aria-hidden="true"
                      >
                        {lower.shown}
                      </span>
                      <span className="sr-only">
                        {upper.said}, {lower.said}
                      </span>
                    </td>
                  );
                }
                const gap = gaps.find(({ row: r, column }) => r === y && column === x);
                return gap ? (
                  <td
                    key={x}
                    data-gap
                    className="h-13 rounded border-2 border-dashed border-warm-400 p-0 text-lg font-bold text-warm-700 phone-land:h-11"
                  >
                    <span aria-hidden="true">{gap.mark}</span>
                    <span className="sr-only">{GAP_SAID}</span>
                  </td>
                ) : (
                  <td key={x} className="h-13 p-0 phone-land:h-11" />
                );
              })}
            </tr>
          ))}
          {matching && (
            <tr>
              {Array.from({ length: columns }, (_, x) => (
                <td key={x} className="h-5 p-0 text-sm font-bold leading-none text-blue-700">
                  {matching.includes(x) && (
                    <span data-fits>
                      <span aria-hidden="true">✓</span>
                      <span className="sr-only">{FITS_SAID}</span>
                    </span>
                  )}
                </td>
              ))}
            </tr>
          )}
          {Array.from({ length: spare }, (_, n) => (
            <tr key={`spare-${n}`} aria-hidden="true">
              <td className="h-13 p-0 phone-land:h-11" />
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-0.5 text-xs leading-snug text-warm-600">
        {LEGEND[top]} {LEGEND[bottom]} {matching && TICK_LEGEND}
      </p>
    </div>
  );
}
