import { OptionList } from '@shared/components';

interface Row {
  key: string;
  name: string;
  options: readonly string[];
  /** The options take the row's whole width, and its name is only read out. */
  wide?: boolean;
}

const COLUMNS: Record<number, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-2',
};

/** An answer in parts: a row of short options for each, its name beside it. */
export function AnswerRows<K extends string>({
  rows,
  entry,
  onSelect,
  disabled,
}: {
  rows: readonly (Row & { key: K })[];
  entry: Readonly<Record<K, string | null>>;
  onSelect: (key: K, option: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-3 phone:space-y-2">
      {rows.map(({ key, name, options, wide }) => (
        <div
          key={key}
          className={wide ? '' : 'grid grid-cols-[4rem_1fr] items-center gap-2'}
          data-row={key}
        >
          {!wide && (
            <span aria-hidden="true" className="text-sm font-semibold text-warm-700">
              {name}
            </span>
          )}
          <OptionList
            label={name}
            className={`grid gap-1.5 ${COLUMNS[options.length]}`}
            optionClassName="phone:px-1"
            centered
            options={options.map((option) => ({ id: option, label: option }))}
            selected={entry[key]}
            onSelect={(option) => onSelect(key, option)}
            disabled={disabled}
          />
        </div>
      ))}
    </div>
  );
}
