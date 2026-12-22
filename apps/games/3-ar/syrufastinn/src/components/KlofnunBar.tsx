/**
 * How much of the acid has actually come apart, with the 5 % line drawn on it.
 *
 * **Deliberately not to scale as a fraction of the beaker.** At 1,3 %
 * dissociation a true-scale bar is a hairline, and "invisible" is the wrong
 * lesson — the point is not that the number is small but that it is *below the
 * line*. So the scale runs 0–10 % linearly, which puts the 5 % rule at the
 * halfway mark and makes "inside the rule" a place you can see. Anything above
 * 10 % pins to full width and is labelled with its real value.
 *
 * Under the line the bar is indigo and over it amber: green and red are the
 * verdict panel's alone (`docs/game-ux-standard.md`), and a share over the
 * line is not a wrong answer.
 */

interface KlofnunBarProps {
  /** Klofnunarhlutfall, in percent. */
  percent: number;
  /** Whether the 5 % rule licenses the approximation here. */
  valid: boolean;
  /** What the share does: an acid `klofnar`, a weak base `hvarfast` with water. */
  verb?: string;
}

const SCALE_MAX = 10;
/** indigo-600 and amber-600. */
const UNDER = '#4f46e5';
const OVER = '#d97706';

/**
 * A klofnunarhlutfall as printed, decimal comma and no `%`.
 *
 * Two decimals, except below 0,01 % where two decimals print `0,00` — which
 * says nothing dissociated, beside an [H⁺] that says otherwise. Fenól at 1,0 M
 * is 0,0011 %, and it is Æfa's first problem. Every screen that prints a
 * percentage goes through this, so the sentence and the bar under it agree.
 */
export function formatPercent(percent: number): string {
  return (percent < 0.01 ? percent.toPrecision(2) : percent.toFixed(2)).replace('.', ',');
}

export function KlofnunBar({ percent, valid, verb = 'klofnar' }: KlofnunBarProps) {
  const width = Math.min(percent / SCALE_MAX, 1) * 100;
  const label = formatPercent(percent);

  return (
    <div>
      <div
        className="klofnun-bar"
        role="img"
        aria-label={`Klofnunarhlutfall ${label} prósent, ${
          valid ? 'undir 5 prósenta mörkunum' : 'yfir 5 prósenta mörkunum'
        }`}
      >
        <div
          className="klofnun-bar__fill"
          style={{ width: `${width}%`, backgroundColor: valid ? UNDER : OVER }}
        />
        <div className="klofnun-bar__threshold" style={{ left: `${(5 / SCALE_MAX) * 100}%` }} />
      </div>
      {/* Three columns rather than justify-between: the middle label centres on
          the same point either way, but here it wraps inside its own column on a
          phone instead of running into the two scale ends. */}
      <div className="mt-1 grid grid-cols-[auto_1fr_auto] gap-x-2 text-xs text-warm-600">
        <span className="whitespace-nowrap">0 %</span>
        <span
          className={`text-center ${valid ? 'text-indigo-700' : 'font-semibold text-amber-800'}`}
        >
          <span className="whitespace-nowrap">{label} %</span> {verb}
          {valid ? '' : ' — yfir mörkunum'}
        </span>
        <span className="whitespace-nowrap">{SCALE_MAX} %</span>
      </div>
      <p className="mt-1 text-center text-xs text-warm-500">
        Strikið er við 5 %. Kvarðinn er 0–10 %, ekki hlutfall af glasinu — annars sæist súlan ekki.
      </p>
    </div>
  );
}
