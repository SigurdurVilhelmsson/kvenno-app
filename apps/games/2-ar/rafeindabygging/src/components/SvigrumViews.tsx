import { OCCUPANCY_LABEL, ROWS, type Filling, type Occupancy } from '../engine/svigrum';

/** The arrows in one box: none, one up, or one up and one down. */
function Arrows({ electrons, small = false }: { electrons: Occupancy; small?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`font-mono leading-none text-warm-800 ${small ? 'text-sm' : 'text-xl'}`}
    >
      {electrons >= 1 ? '↑' : ''}
      {electrons === 2 ? '↓' : ''}
    </span>
  );
}

const FRAME =
  'flex items-center justify-center border-2 border-warm-400 bg-white -ml-0.5 first:ml-0 first:rounded-l-md last:rounded-r-md';
const BOX = `${FRAME} h-11 w-11`;
/** Where nothing is tapped and many subshells stand in a row: krypton has eight. */
const SMALL_BOX = `${FRAME} h-7 w-7`;

/**
 * One subshell as the book draws it: a box for each orbital, the subshell's name under them.
 * Read-only, for a picture; `OrbitalDiagram` is the one the student fills.
 */
export function SubshellBoxes({
  label,
  boxes,
  caption,
  small = false,
}: {
  label: string;
  boxes: readonly Occupancy[];
  /** Whose subshell it is, where two stand side by side: „Nitur“. */
  caption?: string;
  small?: boolean;
}) {
  const said = `${caption ? `${caption}, ` : ''}${label}: ${boxes.map((e) => OCCUPANCY_LABEL[e]).join(', ')}`;
  return (
    <div className="text-center" role="img" aria-label={said} data-subshell={label}>
      {caption && <div className="mb-1 text-xs font-semibold text-warm-700">{caption}</div>}
      <div className="inline-flex">
        {boxes.map((electrons, b) => (
          <span key={b} className={small ? SMALL_BOX : BOX}>
            <Arrows electrons={electrons} small={small} />
          </span>
        ))}
      </div>
      <div className="mt-0.5 font-mono text-xs text-warm-600">{label}</div>
    </div>
  );
}

/**
 * The svigrúmsmynd: every subshell from 1s to 3d in filling order, one button for each orbital.
 * A tap puts an electron in, a second pairs it, a third empties the box.
 *
 * `marked` names the rows drawn with an amber rule under them, for the diagram that shows the
 * answer after the last try: the subshells where the student's own diagram was another.
 */
export function OrbitalDiagram({
  filling,
  onTap,
  disabled = false,
  marked = [],
}: {
  filling: Filling;
  onTap?: (row: number, box: number) => void;
  disabled?: boolean;
  marked?: readonly number[];
}) {
  return (
    <div className="flex flex-wrap items-start justify-center gap-x-3 gap-y-2" data-orbital-diagram>
      {ROWS.map((row, r) => {
        const differs = marked.includes(r);
        return (
          <div key={row.label} className="text-center" data-subshell={row.label}>
            <div className="inline-flex">
              {filling[r].map((electrons, b) => (
                <button
                  key={b}
                  type="button"
                  disabled={disabled}
                  onClick={() => onTap?.(r, b)}
                  aria-label={
                    row.boxes === 1
                      ? `${row.label}: ${OCCUPANCY_LABEL[electrons]}`
                      : `${row.label}, svigrúm ${b + 1} af ${row.boxes}: ${OCCUPANCY_LABEL[electrons]}`
                  }
                  className={`${BOX} transition-colors enabled:hover:border-kvenno-orange enabled:hover:bg-orange-50 disabled:cursor-not-allowed focus-visible:z-10`}
                >
                  <Arrows electrons={electrons} />
                </button>
              ))}
            </div>
            <div
              className={`mt-0.5 font-mono text-xs ${
                differs
                  ? 'border-t-2 border-amber-500 pt-0.5 font-bold text-amber-800'
                  : 'text-warm-600'
              }`}
            >
              {row.label}
              {differs && <span className="sr-only"> (annað í þinni mynd)</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
