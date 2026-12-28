/**
 * How much of the acid has come apart, with the 5 % rule's limit drawn on its scale.
 *
 * **Not to scale as a fraction of the beaker.** The scale runs 0–25 %, which holds the largest
 * share in the game (flússýra at 0,010 M, 22,9 %) and leaves the limit a fifth of the way along.
 * It ran 0–10 % until 2026-12-27, where the rule-breakers of part 3 all filled the bar to its end
 * and a line of small print had to explain the scale: its ends and the limit are labelled now.
 *
 * Under the limit the bar is indigo and over it amber: green and red are the
 * verdict panel's alone (`docs/game-ux-standard.md`), and a share over the
 * limit is not a wrong answer.
 */

interface KlofnunBarProps {
  /** Klofnunarhlutfall, in percent. */
  percent: number;
  /** Whether the 5 % rule licenses the approximation here. */
  valid: boolean;
  /** What the share does: an acid `klofnar`, a weak base `hvarfast` with water. */
  verb?: string;
}

/** The scale's end, in percent. No solution the game poses reaches it. */
export const SCALE_MAX = 25;
/** The 5 % rule's limit. */
const LIMIT = 5;
/** indigo-600 and amber-600. */
const UNDER = '#4f46e5';
const OVER = '#d97706';

/**
 * A klofnunarhlutfall as printed, decimal comma and no `%`.
 *
 * Two decimals, except below 0,01 % where two decimals print `0,00` — which
 * says nothing dissociated, beside an [H⁺] that says otherwise. Fenól at 1,0 M
 * is 0,0011 %, and it is part 2's first problem. Every screen that prints a
 * percentage goes through this, so the sentence and the bar under it agree.
 */
export function formatPercent(percent: number): string {
  return (percent < 0.01 ? percent.toPrecision(2) : percent.toFixed(2)).replace('.', ',');
}

export function KlofnunBar({ percent, valid, verb = 'klofnar' }: KlofnunBarProps) {
  const width = Math.min(percent / SCALE_MAX, 1) * 100;
  const limit = (LIMIT / SCALE_MAX) * 100;
  const label = formatPercent(percent);

  return (
    <div>
      <p className={`mb-1 text-sm ${valid ? 'text-indigo-700' : 'font-semibold text-amber-800'}`}>
        <span className="whitespace-nowrap">{label} %</span> {verb}, {valid ? 'undir' : 'yfir'}{' '}
        <span className="whitespace-nowrap">5 %</span> mörkunum
      </p>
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
        <div className="klofnun-bar__threshold" style={{ left: `${limit}%` }} />
      </div>
      {/* The scale: its ends and the limit, which stands under its own line. */}
      <div aria-hidden="true" className="relative mt-1 h-4 text-xs text-warm-600">
        <span className="absolute left-0 whitespace-nowrap">0 %</span>
        <span
          className="absolute -translate-x-1/2 whitespace-nowrap font-semibold text-warm-800"
          style={{ left: `${limit}%` }}
        >
          {LIMIT} %
        </span>
        <span className="absolute right-0 whitespace-nowrap">{SCALE_MAX} %</span>
      </div>
    </div>
  );
}
