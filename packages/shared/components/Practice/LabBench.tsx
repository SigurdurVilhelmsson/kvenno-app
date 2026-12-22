import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react';

import { useArmedAfter } from '../../utils/armed';
import { useIsWide } from '../../utils/reveal';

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
export function LabBench({ apparatus, controls, feedback, actions, record, task }: LabBenchProps) {
  const wide = useIsWide();
  const apparatusSection = (
    <section
      aria-label="Tækin"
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
}

/**
 * The record on a lab bench: the table of the paper worksheet the class fills
 * in, with the worksheet's own columns. A cell stays empty until the student
 * has measured or worked out its value.
 */
export function LabRecord({ rowHeading, columns, rows, caption = 'Mæliblað' }: LabRecordProps) {
  return (
    <section className="bg-white rounded-xl shadow-lg p-4 phone:p-3" data-lab-record>
      <h2 className="text-sm font-bold uppercase tracking-wide text-warm-600 mb-2">{caption}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse phone:text-xs">
          <thead>
            <tr className="border-b-2 border-warm-300 text-warm-700 align-bottom">
              <th scope="col" className="py-1.5 pr-2 font-semibold">
                {rowHeading}
              </th>
              {columns.map((column) => (
                <th key={column.key} scope="col" className="py-1.5 px-2 font-semibold">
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
                <th scope="row" className="py-1.5 pr-2 font-semibold text-warm-800">
                  {row.label}
                </th>
                {columns.map((column) => {
                  const value = row.cells[column.key];
                  const empty = value === null || value === undefined || value === '';
                  return (
                    <td
                      key={column.key}
                      className={`py-1.5 px-2 tabular-nums ${empty ? 'text-warm-400' : 'text-warm-900'}`}
                    >
                      {empty ? <span aria-label="óútfyllt">·</span> : value}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
