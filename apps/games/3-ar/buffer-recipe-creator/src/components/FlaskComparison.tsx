import { useMemo } from 'react';

import { ConicalFlask, lighter } from '@shared/components';
import { formatDecimal } from '@shared/utils';

interface FlaskComparisonProps {
  /** The target pH of the buffer */
  targetPH: number;
  /** pKa of the acid */
  pKa: number;
  /** How much acid has been added (moles, 0 = none) */
  addedAcidMoles: number;
  /** How much base has been added (moles, 0 = none) */
  addedBaseMoles: number;
  /** Buffer concentration in M */
  bufferConcentration: number;
}

/** pH color scale (0-14) matching the ph-titration game palette */
const PH_COLORS = [
  '#8B0000',
  '#DC143C',
  '#FF0000',
  '#FF4500',
  '#FF6347',
  '#FFA500',
  '#FFD700',
  '#00FF00',
  '#00CED1',
  '#1E90FF',
  '#0000FF',
  '#4B0082',
  '#8B00FF',
  '#9400D3',
  '#800080',
];

function getPHColor(pH: number): string {
  const idx = Math.min(14, Math.max(0, Math.round(pH)));
  return PH_COLORS[idx];
}

/** A flask with its solution in the pH scale's colour */
function Flask({ color, label, pH }: { color: string; label: string; pH: number }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="text-xs font-semibold text-warm-700 text-center">{label}</div>
      <svg
        width="96"
        height="112"
        viewBox="0 0 96 112"
        role="img"
        aria-label={`${label}: pH ${formatDecimal(pH, 2)}`}
      >
        <title>
          {label} - pH {formatDecimal(pH, 2)}
        </title>
        <ConicalFlask cx={47} y={6} width={82} height={98} level={62} color={lighter(color, 0.3)} />
        {/* The pH inside the flask, dark on a pale plate so it reads on every colour */}
        <rect x={31} y={74} width={32} height={18} rx={4} fill="#ffffff" opacity={0.88} />
        <text x={47} y={87.5} textAnchor="middle" fill="#1c1917" fontSize="12" fontWeight="bold">
          {formatDecimal(pH, 1)}
        </text>
      </svg>
    </div>
  );
}

/**
 * FlaskComparison - Side-by-side buffered vs unbuffered flask visualization.
 *
 * Shows how a buffer solution resists pH change compared to an unbuffered
 * solution when the same amount of acid or base is added. The solution
 * color maps to the pH via the standard pH indicator color scale.
 */
export default function FlaskComparison({
  targetPH,
  pKa,
  addedAcidMoles,
  addedBaseMoles,
  bufferConcentration,
}: FlaskComparisonProps) {
  // Assume 1 L volume for simplicity
  const volume = 1; // L

  // Calculate buffered pH via Henderson-Hasselbalch
  const bufferedPH = useMemo(() => {
    const ratio = Math.pow(10, targetPH - pKa);
    const totalMoles = bufferConcentration * volume;
    const baseMoles0 = (totalMoles * ratio) / (1 + ratio);
    const acidMoles0 = totalMoles - baseMoles0;

    // Adding strong acid: A- + H+ -> HA  (base decreases, acid increases)
    // Adding strong base: HA + OH- -> A- + H2O (acid decreases, base increases)
    const adjustedAcid = Math.max(0.0001, acidMoles0 + addedAcidMoles - addedBaseMoles);
    const adjustedBase = Math.max(0.0001, baseMoles0 - addedAcidMoles + addedBaseMoles);

    return Math.min(14, Math.max(0, pKa + Math.log10(adjustedBase / adjustedAcid)));
  }, [targetPH, pKa, addedAcidMoles, addedBaseMoles, bufferConcentration, volume]);

  // Calculate unbuffered pH (pure water starting at same pH, then acid/base added)
  const unbufferedPH = useMemo(() => {
    const netAcid = addedAcidMoles - addedBaseMoles;
    if (Math.abs(netAcid) < 1e-8) return targetPH;
    if (netAcid > 0) {
      // Net acid added to water
      const hConc = netAcid / volume;
      return Math.max(0, -Math.log10(hConc));
    } else {
      // Net base added to water
      const ohConc = -netAcid / volume;
      const pOH = Math.max(0, -Math.log10(ohConc));
      return Math.min(14, 14 - pOH);
    }
  }, [addedAcidMoles, addedBaseMoles, targetPH, volume]);

  const bufferedColor = getPHColor(bufferedPH);
  const unbufferedColor = getPHColor(unbufferedPH);
  const hasAddition = addedAcidMoles > 0 || addedBaseMoles > 0;

  return (
    <div className="rounded-xl border border-warm-200 bg-white p-4">
      <h4 className="text-sm font-bold text-warm-700 mb-3 text-center">
        Stuðpúðaður vs Óstuðpúðaður
      </h4>

      {/* What was added, so the unbuffered flask's pH does not come from nowhere (mobile-pass
          decision 119). Read from the props, so it cannot disagree with the flasks. */}
      {addedAcidMoles > 0 && (
        <p className="text-xs text-warm-700 text-center mb-3">
          {`Eftir að ${formatDecimal(addedAcidMoles)} mól af sterkri sýru er bætt við ${volume} L`}
        </p>
      )}
      {addedBaseMoles > 0 && (
        <p className="text-xs text-warm-700 text-center mb-3">
          {`Eftir að ${formatDecimal(addedBaseMoles)} mól af sterkum basa er bætt við ${volume} L`}
        </p>
      )}

      {/* Side-by-side flasks */}
      <div className="flex justify-center gap-6 mb-3">
        <Flask color={bufferedColor} label="Stuðpúðaður" pH={bufferedPH} />
        <Flask color={unbufferedColor} label="Óstuðpúðaður" pH={unbufferedPH} />
      </div>

      {/* pH color bar */}
      <div className="relative mt-2">
        <div className="flex h-3 rounded-full overflow-hidden">
          {PH_COLORS.map((c, i) => (
            <div key={i} className="flex-1" style={{ backgroundColor: c }} />
          ))}
        </div>
        <div className="flex justify-between text-xs md:text-[9px] md:leading-normal text-warm-600 mt-0.5 px-0.5">
          <span>0</span>
          <span>7</span>
          <span>14</span>
        </div>

        {/* Markers for each flask's pH on the color bar */}
        <div
          className="absolute top-[-4px] transition-all duration-300"
          style={{ left: `${(bufferedPH / 14) * 100}%` }}
          title={`Stuðpúðaður: pH ${formatDecimal(bufferedPH, 2)}`}
        >
          <div className="w-2.5 h-2.5 -ml-1 rounded-full border-2 border-white bg-violet-600" />
        </div>
        <div
          className="absolute top-[-4px] transition-all duration-300"
          style={{ left: `${(unbufferedPH / 14) * 100}%` }}
          title={`Óstuðpúðaður: pH ${formatDecimal(unbufferedPH, 2)}`}
        >
          <div className="w-2.5 h-2.5 -ml-1 rounded-full border-2 border-white bg-sky-600" />
        </div>
      </div>

      {/* Legend */}
      <div className="flex justify-center gap-4 mt-2 text-xs md:text-[10px] md:leading-normal text-warm-600">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-violet-600 inline-block" /> Stuðpúðaður
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-sky-600 inline-block" /> Óstuðpúðaður
        </span>
      </div>

      {/* Insight text */}
      {hasAddition && (
        <p className="text-xs md:text-[10px] md:leading-normal text-warm-600 text-center mt-2">
          Stuðpúðinn heldur pH stöðugu - munur aðeins{' '}
          {formatDecimal(Math.abs(bufferedPH - targetPH), 2)} einingar!
        </p>
      )}
    </div>
  );
}
