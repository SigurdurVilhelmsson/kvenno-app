import { type ReactNode } from 'react';

interface PaperTableProps {
  head: readonly string[];
  /** A row's first cell names the row. */
  rows: readonly (readonly ReactNode[])[];
  caption?: string;
}

/** A table as the student draws it on paper, given with a task or shown in its answer. */
export function PaperTable({ head, rows, caption }: PaperTableProps) {
  return (
    <table
      className="w-full max-w-md border-collapse bg-white text-center text-warm-800 phone:text-sm"
      data-paper-table
    >
      {caption && <caption className="pb-1 text-left text-sm">{caption}</caption>}
      <thead>
        <tr className="bg-warm-100 text-sm">
          {head.map((name) => (
            <th key={name} scope="col" className="border border-warm-300 px-2 py-1.5">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, ...cells], i) => (
          <tr key={i}>
            <th scope="row" className="border border-warm-300 px-2 py-1.5 font-semibold">
              {name}
            </th>
            {cells.map((cell, column) => (
              <td key={column} className="border border-warm-300 px-2 py-1.5">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
