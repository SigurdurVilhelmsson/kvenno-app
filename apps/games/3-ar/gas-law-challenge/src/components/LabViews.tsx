import type { ReactNode } from 'react';

/** The tools side by side, standing on one line. */
export function Tools({ children }: { children: ReactNode }) {
  return <div className="flex items-end justify-center gap-4 phone:gap-2">{children}</div>;
}

/** A few numbers set beside the field they are needed for, with a line under them where one is given. */
export function Facts({
  caption,
  rows,
  note,
}: {
  caption: string;
  rows: [string, string][];
  note?: string;
}) {
  return (
    <div data-facts>
      <p className="mb-1 text-xs font-bold uppercase tracking-wide text-warm-600">{caption}</p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
        {rows.map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="font-semibold text-warm-700">{name}</dt>
            <dd className="text-right tabular-nums text-warm-900">{value}</dd>
          </div>
        ))}
      </dl>
      {note && (
        <p className="mt-2 text-sm text-warm-900" data-facts-note>
          {note}
        </p>
      )}
    </div>
  );
}
