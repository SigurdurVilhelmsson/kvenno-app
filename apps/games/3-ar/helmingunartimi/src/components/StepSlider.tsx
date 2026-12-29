interface StepSliderProps {
  id: string;
  /** What is set, and its value as it is read. */
  name: string;
  reading: string;
  /** `Láta tímann líða`, `Fara til baka`: what the two buttons do. */
  more: string;
  less: string;
  value: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

/** A slider with a button at each end, for a value that is easier to hit one step at a time. */
export function StepSlider({
  id,
  name,
  reading,
  more,
  less,
  value,
  max,
  step,
  onChange,
}: StepSliderProps) {
  // Whole steps, so that a tenth never becomes 0,30000000000000004.
  const steps = Math.round(value / step);
  const last = Math.round(max / step);
  const set = (to: number) => onChange(Math.min(last, Math.max(0, to)) * step);
  const button = (text: string, label: string, to: number) => (
    <button
      type="button"
      aria-label={label}
      aria-disabled={to < 0 || to > last}
      onClick={() => set(to)}
      className="h-11 w-11 shrink-0 rounded-lg border-2 border-warm-300 bg-white text-xl font-bold text-warm-800 hover:border-warm-500 aria-disabled:opacity-40 aria-disabled:hover:border-warm-300"
    >
      {text}
    </button>
  );
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold leading-snug text-warm-800">
        {name}: <span className="whitespace-nowrap">{reading}</span>
      </label>
      <div className="mt-1 flex items-center gap-2">
        {button('−', less, steps - 1)}
        <input
          id={id}
          type="range"
          min={0}
          max={last}
          step={1}
          value={steps}
          onChange={(event) => set(Number(event.target.value))}
          aria-valuetext={reading}
          className="min-w-0 flex-1 accent-warm-700 pointer-coarse:h-11"
        />
        {button('+', more, steps + 1)}
      </div>
    </div>
  );
}
