import { useRef } from 'react';

import { Unbroken } from '@shared/components/Practice';
import { useContainerWidth } from '@shared/components/ResponsiveContainer';
import { formatDecimal } from '@shared/utils';

import {
  TEMPERATURES,
  formatSolubility,
  interpolateSolubility,
  type SolubilityData,
} from '../data/solubility';

/** The top of the axis: five even steps of 1, 2, 2,5 or 5 times a power of ten. */
export function axisTop(most: number): number {
  const rough = most / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find((n) => n * power >= rough * 0.9999) ?? 10;
  return step * power * 5;
}

/** Under this share of the axis a whole curve lies on it and cannot be read. */
const FLAT = 0.04;

interface SolubilityCurvesProps {
  /** The substances drawn, in one group: solids and gases never share an axis. */
  chosen: SolubilityData[];
  temperature: number;
  onTemperatureChange: (temp: number) => void;
}

/** Solubility against temperature, with a slider for the temperature and what dissolves there. */
export function SolubilityCurves({
  chosen,
  temperature,
  onTemperatureChange,
}: SolubilityCurvesProps) {
  const top = chosen.length > 0 ? axisTop(Math.max(...chosen.flatMap((d) => d.solubility))) : 1;
  const flat =
    chosen.length > 1 ? chosen.filter((d) => Math.max(...d.solubility) < top * FLAT) : [];

  // On a phone the chart is drawn at about 0.8x, which took its 12-unit
  // labels down to 9 px. The compact variant keeps the same data but draws
  // 16-unit labels and a tick every 25 °C, on the grid lines, so they do not
  // collide.
  const containerRef = useRef<HTMLDivElement>(null);
  const containerWidth = useContainerWidth(containerRef);
  const compact = containerWidth !== null && containerWidth < 400;

  const width = 320;
  const height = compact ? 240 : 220;
  const padding = compact
    ? { top: 32, right: 22, bottom: 50, left: 54 }
    : { top: 28, right: 24, bottom: 42, left: 46 };
  const label = compact ? 'text-[16px] fill-warm-600' : 'text-xs fill-warm-600';
  const xTicks = compact ? [0, 25, 50, 75, 100] : TEMPERATURES;
  const right = width - padding.right;
  const foot = height - padding.bottom;

  const xAt = (temp: number) => padding.left + (temp / 100) * (right - padding.left);
  const yAt = (sol: number) => foot - (sol / top) * (foot - padding.top);

  return (
    <div ref={containerRef} className="rounded-xl border border-warm-200 bg-white p-2 sm:p-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mx-auto w-full max-w-md"
        role="img"
        aria-label={`Graf af leysni á móti hitastigi: ${
          chosen.map((d) => d.formula).join(', ') || 'ekkert efni valið'
        }`}
      >
        {xTicks.map((temp) => (
          <line
            key={`x-${temp}`}
            x1={xAt(temp)}
            y1={padding.top}
            x2={xAt(temp)}
            y2={foot}
            stroke="#e5e7eb"
          />
        ))}
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <g key={`y-${n}`}>
            <line
              x1={padding.left}
              y1={yAt((top * n) / 5)}
              x2={right}
              y2={yAt((top * n) / 5)}
              stroke="#e5e7eb"
            />
            {chosen.length > 0 && (
              <text
                x={padding.left - 6}
                y={yAt((top * n) / 5) + (compact ? 5 : 4)}
                textAnchor="end"
                className={label}
              >
                {formatDecimal(Number(((top * n) / 5).toPrecision(3)))}
              </text>
            )}
          </g>
        ))}

        <path
          d={`M${padding.left} ${padding.top} V${foot} H${right}`}
          fill="none"
          stroke="#374151"
          strokeWidth="2"
        />
        {xTicks.map((temp) => (
          <text
            key={`t-${temp}`}
            x={xAt(temp)}
            y={foot + (compact ? 20 : 16)}
            textAnchor="middle"
            className={label}
          >
            {temp}
          </text>
        ))}
        <text
          x={(padding.left + right) / 2}
          y={height - (compact ? 8 : 6)}
          textAnchor="middle"
          className={label}
        >
          Hitastig (°C)
        </text>
        <text x={4} y={14} textAnchor="start" className={label}>
          Leysni (g í 100 g af vatni)
        </text>

        {chosen.map((d) => (
          <path
            key={d.formula}
            data-curve={d.formula}
            d={`M ${d.solubility.map((s, i) => `${xAt(TEMPERATURES[i])},${yAt(s)}`).join(' L ')}`}
            fill="none"
            stroke={d.color}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        ))}

        <line
          x1={xAt(temperature)}
          y1={padding.top}
          x2={xAt(temperature)}
          y2={foot}
          stroke="#57534e"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        {chosen.map((d) => (
          <circle
            key={`at-${d.formula}`}
            cx={xAt(temperature)}
            cy={yAt(interpolateSolubility(d, temperature))}
            r="6"
            fill={d.color}
            stroke="white"
            strokeWidth="2"
          />
        ))}
      </svg>

      {flat.length > 0 && (
        <p className="mt-1 text-center text-sm text-warm-700" data-flat-curve>
          Leysni {flat.map((d) => d.formula).join(' og ')} er svo lítil að ferillinn liggur við
          ásinn. Hafðu aðeins {flat[0].formula} valið til að sjá hann.
        </p>
      )}

      <div className="mt-3 phone:mt-2">
        {/* 44 px track on touch, the bar a background stripe; see the volume slider in Level1
            for why this is not padding. */}
        <input
          type="range"
          min="0"
          max="100"
          value={temperature}
          onChange={(e) => onTemperatureChange(Number(e.target.value))}
          aria-label="Hitastig í gráðum á Celsíus"
          aria-valuetext={`${temperature} °C`}
          className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-warm-200 accent-kvenno-orange-600 pointer-coarse:h-11 pointer-coarse:rounded-none pointer-coarse:bg-transparent pointer-coarse:bg-[linear-gradient(var(--color-warm-200),var(--color-warm-200))] pointer-coarse:bg-[length:100%_8px] pointer-coarse:bg-center pointer-coarse:bg-no-repeat"
        />
        <div className="flex items-baseline justify-between text-sm text-warm-600">
          <span>0 °C</span>
          <span className="text-xl font-bold text-warm-900">{temperature} °C</span>
          <span>100 °C</span>
        </div>
      </div>

      <div className="mt-2 text-center text-sm text-warm-700">
        {chosen.length === 0 ? (
          <p>Veldu að minnsta kosti eitt efni.</p>
        ) : (
          <>
            {chosen[0].type === 'gas' && (
              <p className="mb-1 text-warm-600" data-gas-pressure>
                <Unbroken text="Yfir vatninu er hreint gas og þrýstingurinn alls {1 atm}, venjulegur loftþrýstingur. Við {100 °C} sýður vatnið og ekkert gas helst uppleyst." />
              </p>
            )}
            <p>Við {temperature} °C leysast í 100 g af vatni:</p>
            <ul className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1">
              {chosen.map((d) => (
                <li key={d.formula} className="flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: d.color }}
                  />
                  {d.formula}{' '}
                  <strong className="text-warm-900">
                    {formatSolubility(interpolateSolubility(d, temperature))} g
                  </strong>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
