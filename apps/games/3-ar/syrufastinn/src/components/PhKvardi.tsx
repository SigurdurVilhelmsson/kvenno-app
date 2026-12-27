import { SCALE_WORDS } from '../data/grunnur';

/**
 * The pH scale from 0 to 14 with the strength of H⁺ above it: ten times less for
 * every step to the right.
 *
 * `hlutlaus` is one line, at pH 7. It was a white band as wide as the word until 2026-12-27,
 * and read off the bar pH 5,5 to 8,5 was neutral.
 *
 * A row of fifteen equal cells, so pH 7 stands at the middle of the bar and a mark
 * at any pH is `(pH + 0,5) / 15` of the way across. The strength is printed as a
 * power of ten at every other step, which is as close as the labels can stand on a
 * 360 px phone. Screen readers get the scale as one picture with a name; a mark is
 * drawing only, and the screen that passes marks says in words what they show.
 */

const STEPS = Array.from({ length: 15 }, (_, pH) => pH);
const SUPERSCRIPT: Record<string, string> = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

/** [H⁺] at a whole pH, as a power of ten: `10⁻⁷`, and `1` at pH 0. */
export function powerLabel(pH: number): string {
  if (pH === 0) return '1';
  const raised = String(-pH)
    .split('')
    .map((char) => SUPERSCRIPT[char] ?? char)
    .join('');
  return `10${raised}`;
}

/** How far across the bar a pH stands, in percent. */
export function scalePosition(pH: number): number {
  return ((pH + 0.5) / STEPS.length) * 100;
}

interface PhKvardiProps {
  /** pH values to mark above the bar, each a thin line. */
  marks?: readonly number[];
  className?: string;
}

const ROW = 'grid grid-cols-[repeat(15,minmax(0,1fr))] text-center';
const CAPTION = 'text-[10px] font-semibold leading-3 text-warm-600';

export function PhKvardi({ marks = [], className = '' }: PhKvardiProps) {
  return (
    <div role="img" aria-label={SCALE_WORDS.label} data-ph-scale className={className}>
      <div
        aria-hidden="true"
        className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-end gap-x-1.5 text-[11px] leading-4 text-warm-700 sm:text-xs"
      >
        <span className={CAPTION}>{SCALE_WORDS.concentration}</span>
        <div className={ROW}>
          {STEPS.map((pH) => (
            // A label is wider than its cell: it is centred on the cell and may reach
            // into the empty cells beside it.
            <span key={pH} className="flex justify-center whitespace-nowrap">
              {pH % 2 === 0 ? powerLabel(pH) : ''}
            </span>
          ))}
        </div>

        <span />
        <div>
          <div className="grid grid-cols-[1fr_auto_1fr] text-center text-[11px] leading-4 text-warm-800">
            <span>{SCALE_WORDS.acidic}</span>
            <span className="font-semibold">{SCALE_WORDS.neutral}</span>
            <span>{SCALE_WORDS.basic}</span>
          </div>
          {marks.length > 0 && (
            <div className="relative h-2.5">
              {marks.map((pH, index) => (
                <span
                  key={index}
                  data-ph-mark
                  className="absolute bottom-0 h-2.5 w-0.5 -translate-x-1/2 rounded-sm bg-kvenno-orange-700"
                  style={{ left: `${scalePosition(pH)}%` }}
                />
              ))}
            </div>
          )}
          <div className="relative grid h-2.5 grid-cols-2 overflow-hidden rounded border border-warm-300">
            <span className="bg-amber-200" />
            <span className="bg-indigo-200" />
            <span
              data-neutral-line
              className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-warm-900"
              style={{ left: `${scalePosition(7)}%` }}
            />
          </div>
        </div>

        <span className={CAPTION}>{SCALE_WORDS.pH}</span>
        <div className={`${ROW} font-mono`}>
          {STEPS.map((pH) => (
            <span key={pH}>{pH}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
