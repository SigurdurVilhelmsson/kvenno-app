import { type Equation, type Side, type SideName } from '../engine/heildarjafna';

/** One line of the steppers: a substance to the left of the arrow, one to the right. */
export interface TermRow {
  left: string;
  right: string;
  /** The least of it there can be: 1 for a substance of the skeleton, 0 for one that is added. */
  least: 0 | 1;
}

const MOST = 20;

const SIDE_WORDS: Record<SideName, string> = {
  left: 'vinstra megin',
  right: 'hægra megin',
};

const STEP =
  'flex h-11 w-10 shrink-0 items-center justify-center rounded-lg bg-warm-100 text-lg font-bold text-warm-800 outline-none transition-colors hover:bg-warm-200 focus-visible:ring-2 focus-visible:ring-kvenno-orange aria-disabled:cursor-not-allowed aria-disabled:opacity-30 disabled:cursor-not-allowed disabled:opacity-30 phone-land:h-9';

interface StepperProps {
  /** What is counted, as it is read out after `Bæta við` and `Fækka um einn:`. */
  name: string;
  /** What stands beside the number. */
  text: string;
  /** `null`: no number chosen yet. */
  value: number | null;
  least: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  /** The number multiplies what stands beside it: `× 3`. */
  times?: boolean;
}

/** A number with − and + beside it. At its limit a button stays where the focus is. */
export function Stepper({
  name,
  text,
  value,
  least,
  onChange,
  disabled = false,
  times = false,
}: StepperProps) {
  const atLeast = value === null || value <= least;
  const atMost = value !== null && value >= MOST;
  return (
    <div
      role="group"
      aria-label={name}
      className="flex min-w-0 items-center justify-between rounded-xl border border-warm-200 bg-white"
    >
      <button
        type="button"
        className={STEP}
        disabled={disabled}
        aria-disabled={atLeast}
        aria-label={`Fækka: ${name}`}
        onClick={() => {
          if (!atLeast) onChange(value - 1);
        }}
      >
        −
      </button>
      <span
        aria-live="polite"
        className={`min-w-0 whitespace-nowrap text-center text-sm min-[380px]:text-base ${
          value ? 'text-warm-900' : 'text-warm-600'
        }`}
      >
        {times && '× '}
        <strong>{value ?? '?'}</strong> {text}
      </span>
      <button
        type="button"
        className={STEP}
        disabled={disabled}
        aria-disabled={atMost}
        aria-label={`Fjölga: ${name}`}
        onClick={() => {
          if (!atMost) onChange((value ?? 0) + 1);
        }}
      >
        +
      </button>
    </div>
  );
}

/**
 * The two sides of an equation, each with a stepper for every substance that may stand there. The
 * left column is the left side and the right column the right one, as the equation is written.
 */
export function TermSteppers({
  rows,
  value,
  onChange,
  disabled = false,
}: {
  rows: readonly TermRow[];
  value: Equation;
  onChange: (value: Equation) => void;
  disabled?: boolean;
}) {
  const set = (side: SideName, formula: string, n: number) => {
    const next: Side = { ...value[side], [formula]: n };
    onChange({ ...value, [side]: next });
  };
  return (
    <div className="grid touch-manipulation grid-cols-2 gap-x-3 gap-y-1.5 phone:gap-x-2">
      {(['left', 'right'] as const).map((side) => (
        <p key={side} className="text-center text-xs font-semibold text-warm-600">
          {side === 'left' ? 'Vinstra megin' : 'Hægra megin'}
        </p>
      ))}
      {rows.flatMap((row) =>
        (['left', 'right'] as const).map((side) => (
          <Stepper
            key={`${row.left}-${row.right}-${side}`}
            name={`${row[side]} ${SIDE_WORDS[side]}`}
            text={row[side]}
            value={value[side][row[side]] ?? 0}
            least={row.least}
            onChange={(n) => set(side, row[side], n)}
            disabled={disabled}
          />
        ))
      )}
    </div>
  );
}
