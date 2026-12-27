/**
 * ΔH° against −TΔS°: the two terms of ΔG° as bars on one axis, with ΔG° their
 * sum below. A bar left of zero favours a spontaneous reaction, a bar right of
 * it opposes one. ΔH° stays put while the temperature moves; −TΔS° grows with T,
 * which is the whole story of the crossover temperature.
 *
 * The scale is fixed per reaction over the slider's range, so a bar's length
 * changes only because its value does.
 */

import { formatRounded } from '../utils/format';

interface TugOfWarProps {
  /** kJ/mól */
  deltaH: number;
  /** J/(mól·K) */
  deltaS: number;
  /** K */
  temperature: number;
  tMin?: number;
  tMax?: number;
}

/**
 * The game's own pair for a direction: teal for what favours a spontaneous reaction, amber
 * for what opposes it. Not green and red, which say right and wrong and belong to a verdict
 * (`docs/game-ux-standard.md`): a bar here is a term of the sum, not a mark on the answer.
 * Tailwind's teal-700 and amber-700, both dark enough for the white value printed on them.
 */
export const FAVOUR = '#0f766e';
export const OPPOSE = '#b45309';

/** Per cent of the row a bar has to fill before its number fits on it, on a 360 px phone. */
const VALUE_FITS = 22;

export function tugTerms(deltaH: number, deltaS: number, temperature: number) {
  const minusTS = -(temperature * deltaS) / 1000;
  return { deltaH, minusTS, deltaG: deltaH + minusTS };
}

export function TugOfWar({ deltaH, deltaS, temperature, tMin = 200, tMax = 1200 }: TugOfWarProps) {
  const { minusTS, deltaG } = tugTerms(deltaH, deltaS, temperature);
  const ends = [tMin, tMax].flatMap((t) => {
    const e = tugTerms(deltaH, deltaS, t);
    return [Math.abs(e.minusTS), Math.abs(e.deltaG)];
  });
  const scale = Math.max(Math.abs(deltaH), ...ends, 1);

  const rows = [
    { key: 'h', label: 'ΔH°', value: deltaH },
    { key: 'ts', label: '−TΔS°', value: minusTS },
    { key: 'g', label: 'ΔG°', value: deltaG },
  ];

  const description = `Við ${temperature} K: ΔH° = ${formatRounded(deltaH, 1)} kJ/mól, −TΔS° = ${formatRounded(
    minusTS,
    1
  )} kJ/mól, samtals ΔG° = ${formatRounded(deltaG, 1)} kJ/mól.`;

  return (
    <div className="rounded-lg border border-warm-200 bg-white p-3 phone:p-2">
      <div className="mb-1 text-sm font-semibold text-warm-700">Reipitog: ΔH° á móti −TΔS°</div>
      <div role="img" aria-label={description} className="space-y-1.5">
        <div className="flex justify-between text-xs text-warm-500" aria-hidden="true">
          <span>← stuðlar að sjálfgengi</span>
          <span>vinnur gegn því →</span>
        </div>
        {rows.map((r) => {
          const pct = (Math.abs(r.value) / scale) * 50;
          // A short bar has no room for its number, which then stands past the bar's end.
          const inside = pct > VALUE_FITS;
          const from = `${inside ? 50.5 : 50.5 + pct}%`;
          const color = r.value < 0 ? FAVOUR : OPPOSE;
          return (
            <div
              key={r.key}
              className={`grid grid-cols-[3.5rem_1fr] items-center gap-2 ${r.key === 'g' ? 'border-t border-warm-200 pt-1.5' : ''}`}
              aria-hidden="true"
            >
              <span
                className={`text-sm ${r.key === 'g' ? 'font-bold' : 'font-semibold'} text-warm-800`}
              >
                {r.label}
              </span>
              <div className="relative h-6 rounded bg-warm-100">
                <div className="absolute inset-y-0 left-1/2 w-px bg-warm-500" />
                <div
                  data-bar={r.key}
                  className="absolute inset-y-0.5 rounded transition-all duration-200 motion-reduce:transition-none"
                  style={{
                    background: color,
                    width: `${pct}%`,
                    left: r.value < 0 ? `${50 - pct}%` : '50%',
                  }}
                />
                <span
                  data-bar-value={inside ? 'inside' : 'outside'}
                  className={`absolute inset-y-0 flex items-center text-xs font-semibold tabular-nums ${
                    r.value < 0 ? 'pr-1' : 'pl-1'
                  } ${inside ? 'text-white' : 'text-warm-900'}`}
                  style={r.value < 0 ? { right: from } : { left: from }}
                >
                  {formatRounded(r.value, 1)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-1 text-xs text-warm-500">
        Allt í kJ/mól. ΔH° og ΔS° eru höfð óbreytt þótt hitastigið breytist, en −TΔS° breytist og
        ΔG° um leið.
      </p>
    </div>
  );
}
