import { useId, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react';

import { useArmedAfter } from '../../utils/armed';
import { useIsWide } from '../../utils/reveal';
import { toggleSign } from '../ScientificInput';
import { ScrollBox } from './ScrollBox';

export interface LabBenchProps {
  /** What the student would see on the bench. */
  apparatus: ReactNode;
  /** What the student would do with their hands, and the fields they fill in. */
  controls: ReactNode;
  /** The verdict, where the bench is graded: the group that holds the `FeedbackPanel`. */
  feedback?: ReactNode;
  /** The action row (`PracticeActions`), always the last thing in the controls. */
  actions?: ReactNode;
  /** The record, usually a `LabRecord`. */
  record?: ReactNode;
  /** A line above the bench: the task at this station. */
  task?: ReactNode;
  /**
   * What the first region is, read out with it. "Tækin" unless the station has
   * no tools: the working-out after the measuring shows its numbers and
   * formulas there instead.
   */
  apparatusLabel?: string;
}

/**
 * The frame of every virtual experiment (`docs/game-ux-standard.md`): the
 * apparatus, the controls and the record, always in that order. On a laptop
 * the controls sit beside the apparatus, so both show without scrolling; on a
 * phone they follow it.
 *
 * The verdict goes between the controls and the action row on a phone, where
 * the student is looking. On a laptop it goes under the apparatus instead, so
 * the action row does not move down when it opens and `Næsta` is where
 * `Athuga` was, on screen at 1366 by 768.
 */
export function LabBench({
  apparatus,
  controls,
  feedback,
  actions,
  record,
  task,
  apparatusLabel = 'Tækin',
}: LabBenchProps) {
  const wide = useIsWide();
  const apparatusSection = (
    <section
      aria-label={apparatusLabel}
      className="bg-white rounded-xl shadow-lg p-4 phone:p-2"
      data-lab-apparatus
    >
      {apparatus}
    </section>
  );
  return (
    <div className="space-y-4 phone:space-y-2" data-lab-bench>
      {task && (
        <div
          data-item-start
          className="bg-white rounded-xl shadow-md p-4 text-warm-800 phone:p-3 phone:text-sm"
        >
          {task}
        </div>
      )}
      <div
        className={
          wide ? 'grid grid-cols-[3fr_2fr] gap-4 items-start' : 'space-y-4 phone:space-y-2'
        }
      >
        {wide ? (
          <div className="space-y-4">
            {apparatusSection}
            {feedback}
          </div>
        ) : (
          apparatusSection
        )}
        <section
          aria-label="Stjórntæki"
          className="bg-white rounded-xl shadow-lg p-4 space-y-3 phone:p-3 phone:space-y-2"
          data-lab-controls
        >
          {controls}
          {!wide && feedback}
          {actions}
        </section>
      </div>
      {record}
    </div>
  );
}

/**
 * Something the student does with their hands at the bench: weigh, pour, read.
 * Sky blue, so it is never taken for the orange `Athuga`, and named by the act
 * (`Vigta ílátið`). Where one act follows another in the same place the next
 * button must not take the second tap of a double tap, so a press within
 * 400 ms of the button appearing (or of `armKey` changing) is dropped.
 */
export function LabAction({
  armKey,
  onClick,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { armKey?: unknown }) {
  const armed = useArmedAfter(400, armKey);
  return (
    <button
      type="button"
      {...props}
      onClick={armed((event: MouseEvent<HTMLButtonElement>) => onClick?.(event))}
      data-lab-action
      className={`w-full min-h-11 rounded-xl border-2 border-sky-300 bg-sky-50 px-3 py-2 font-semibold text-sky-900 transition-colors hover:bg-sky-100 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    />
  );
}

export interface LabFieldProps {
  /** The quantity alone: "Massi efnis". The unit stands beside the field. */
  label: string;
  unit: string;
  /** A mark before the field, such as the ± of an uncertainty. */
  prefix?: string;
  value: string;
  onChange: (value: string) => void;
  /** Enter in the field commits, as `Athuga` does. */
  onEnter: () => void;
  disabled?: boolean;
  /**
   * The answer can be negative. A touch screen then gets a `±` button beside the field, since
   * the decimal keypad of an iPhone has no minus key. A keyboard has one, so a laptop shows none.
   */
  signed?: boolean;
}

/**
 * A number the student writes at the bench, as one row: the quantity's name,
 * the field, the unit. It is a text field with the decimal keypad, never
 * `type="number"`, which eats the Icelandic decimal comma. One row each, so
 * three fields and `Athuga` fit under the apparatus on a phone.
 */
export function LabField({
  label,
  unit,
  prefix,
  value,
  onChange,
  onEnter,
  disabled = false,
  signed = false,
}: LabFieldProps) {
  const id = useId();
  return (
    <div className="flex items-center gap-2" data-lab-field>
      <label htmlFor={id} className="min-w-0 flex-1 text-sm font-semibold text-warm-700">
        {label}
      </label>
      {prefix && (
        <span className="shrink-0 font-semibold text-warm-700" aria-hidden="true">
          {prefix}
        </span>
      )}
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-describedby={`${id}-unit`}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            // A key held down repeats: it would check, then go on, then check the next item.
            if (!event.repeat) onEnter();
          }
        }}
        className="w-28 shrink-0 rounded-lg border-2 border-warm-300 bg-white px-3 py-2 text-base text-warm-900 focus:border-kvenno-orange focus:outline-none disabled:bg-warm-100 disabled:text-warm-700"
      />
      <span
        id={`${id}-unit`}
        className="min-w-12 shrink-0 whitespace-nowrap text-sm font-semibold text-warm-600"
      >
        {unit}
      </span>
      {signed && (
        <button
          type="button"
          onClick={() => onChange(toggleSign(value))}
          disabled={disabled}
          aria-label={`Skipta um formerki: ${label}`}
          className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-warm-300 bg-white font-mono text-lg text-warm-700 disabled:opacity-60 pointer-coarse:inline-flex"
        >
          ±
        </button>
      )}
    </div>
  );
}

export interface LabRecordColumn {
  key: string;
  /** The column's heading, in the paper worksheet's words. */
  label: ReactNode;
}

export interface LabRecordRow {
  key: string;
  /** The row's heading: the substance, the tool. */
  label: ReactNode;
  /** A value per column key. A missing or null value shows as an empty cell. */
  cells: Record<string, ReactNode | null | undefined>;
  /** The row being worked on now. */
  current?: boolean;
}

export interface LabRecordProps {
  /** The heading over the first column: "Efni", "Mælitæki". */
  rowHeading: ReactNode;
  columns: LabRecordColumn[];
  rows: LabRecordRow[];
  /** What the table records, read out with it. Defaults to "Mæliblað". */
  caption?: string;
  /**
   * For a record with four columns of numbers, as a table of an equation's four
   * substances is. On a phone its cells sit closer and its text is a touch
   * smaller under 375 px, so the whole table shows at 360 px with no sideways
   * scroll. Nothing changes anywhere else.
   */
  dense?: boolean;
}

/**
 * The record on a lab bench: the table of the paper worksheet the class fills
 * in, with the worksheet's own columns. A cell stays empty until the student
 * has measured or worked out its value.
 */
export function LabRecord({
  rowHeading,
  columns,
  rows,
  caption = 'Mæliblað',
  dense = false,
}: LabRecordProps) {
  // The heading names the table, so two records on one bench can be told apart.
  const headingId = useId();
  const cell = dense ? 'py-1.5 px-2 phone:px-1' : 'py-1.5 px-2';
  const heading = dense ? 'py-1.5 pr-2 phone:pr-1' : 'py-1.5 pr-2';
  return (
    <section
      className={`bg-white rounded-xl shadow-lg p-4 ${dense ? 'phone:p-2' : 'phone:p-3'}`}
      data-lab-record
    >
      <h2 id={headingId} className="text-sm font-bold uppercase tracking-wide text-warm-600 mb-2">
        {caption}
      </h2>
      <ScrollBox labelledBy={headingId}>
        <table
          aria-labelledby={headingId}
          className={`w-full text-sm text-left border-collapse ${
            dense ? 'phone:text-[length:clamp(11px,3.2vw,12px)]' : 'phone:text-xs'
          }`}
        >
          <thead>
            <tr className="border-b-2 border-warm-300 text-warm-700 align-bottom">
              <th scope="col" className={`${heading} font-semibold`}>
                {rowHeading}
              </th>
              {columns.map((column) => (
                <th key={column.key} scope="col" className={`${cell} font-semibold`}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.key}
                className={`border-b border-warm-200 ${row.current ? 'bg-orange-50' : ''}`}
                {...(row.current ? { 'aria-current': 'true' as const } : {})}
              >
                <th scope="row" className={`${heading} font-semibold text-warm-800`}>
                  {row.label}
                </th>
                {columns.map((column) => {
                  const value = row.cells[column.key];
                  const empty = value === null || value === undefined || value === '';
                  return (
                    <td
                      key={column.key}
                      className={`${cell} tabular-nums ${empty ? 'text-warm-500' : 'text-warm-900'}`}
                    >
                      {empty ? <span aria-label="óútfyllt">·</span> : value}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollBox>
    </section>
  );
}
