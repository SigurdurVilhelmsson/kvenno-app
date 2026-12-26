import { useMemo, useRef } from 'react';

import { Beaker, Crystal, Scattered, Thermometer, Unknown, lighter } from '@shared/components';
import { useContainerWidth } from '@shared/components/ResponsiveContainer';
import { formatDecimal } from '@shared/utils';

/**
 * Temperature-Solubility Visualization Component
 * Shows how temperature affects solubility with an interactive slider
 * and real solubility data for common compounds
 */

// Solubility data in g per 100 g of water, at different temperatures.
// The two gases are quoted at 1 atm of the pure gas over the water -- gas
// solubility is pressure-dependent (Henry's law), so the figure is meaningless
// without that condition. They used to be stored in g/L, which is the unit gas
// solubility is usually tabulated in, under a g/100g axis label: every gas curve
// read 10x too high. 1 L of water is 1000 g, so g/L / 10 = g/100 g.
// Based on real chemistry data
export interface SolubilityData {
  compound: string;
  formula: string;
  emoji: string;
  type: 'solid' | 'gas';
  // Solubility at different temperatures (0°C, 20°C, 40°C, 60°C, 80°C, 100°C)
  solubility: [number, number, number, number, number, number];
  color: string;
}

export const SOLUBILITY_DATA: SolubilityData[] = [
  {
    compound: 'Kalíumnítrat',
    formula: 'KNO₃',
    emoji: '🧪',
    type: 'solid',
    solubility: [13, 32, 64, 110, 169, 246],
    color: '#8b5cf6', // purple
  },
  {
    compound: 'Natríumklóríð',
    formula: 'NaCl',
    emoji: '🧂',
    type: 'solid',
    solubility: [35.7, 36.0, 36.4, 37.1, 38.0, 39.2],
    color: '#3b82f6', // blue
  },
  {
    compound: 'Sykur',
    formula: 'C₁₂H₂₂O₁₁',
    emoji: '🍬',
    type: 'solid',
    solubility: [179, 204, 238, 287, 362, 487],
    color: '#f59e0b', // amber
  },
  {
    compound: 'Kalsíumsúlfat',
    formula: 'CaSO₄',
    emoji: '⚪',
    type: 'solid',
    solubility: [0.176, 0.209, 0.21, 0.193, 0.162, 0.114],
    color: '#64748b', // slate
  },
  {
    compound: 'Súrefni',
    formula: 'O₂',
    emoji: '💨',
    type: 'gas',
    solubility: [0.0069, 0.0044, 0.0031, 0.0023, 0.0018, 0.0],
    color: '#22c55e', // green
  },
  {
    compound: 'Koldíoxíð',
    formula: 'CO₂',
    emoji: '🫧',
    type: 'gas',
    solubility: [0.335, 0.169, 0.097, 0.058, 0.036, 0.0],
    color: '#6b7280', // gray
  },
];

// Temperature tick marks
const TEMPERATURES = [0, 20, 40, 60, 80, 100];

/**
 * Render a solubility figure with enough digits to be readable at both ends of
 * the range: sucrose reaches 487 g/100g, oxygen sits at 0.0069. A flat
 * toFixed(1) prints the gases as "0,0". Written with the decimal comma.
 */
export function formatSolubility(value: number): string {
  if (value === 0) return '0';
  if (value < 0.1) return formatDecimal(value, 4).replace(/0+$/, '');
  if (value < 10) return formatDecimal(value, 2).replace(/,?0+$/, '');
  if (value < 100) return formatDecimal(value, 1);
  return formatDecimal(value, 0);
}

// Interpolate solubility at any temperature
function interpolateSolubility(data: SolubilityData, temp: number): number {
  const temps = [0, 20, 40, 60, 80, 100];

  // Clamp temperature
  if (temp <= 0) return data.solubility[0];
  if (temp >= 100) return data.solubility[5];

  // Find surrounding data points
  let lowerIdx = 0;
  for (let i = 0; i < temps.length - 1; i++) {
    if (temp >= temps[i] && temp < temps[i + 1]) {
      lowerIdx = i;
      break;
    }
  }

  const t1 = temps[lowerIdx];
  const t2 = temps[lowerIdx + 1];
  const s1 = data.solubility[lowerIdx];
  const s2 = data.solubility[lowerIdx + 1];

  // Linear interpolation
  const ratio = (temp - t1) / (t2 - t1);
  return s1 + (s2 - s1) * ratio;
}

interface TemperatureSolubilityCurveProps {
  selectedCompounds: string[];
  temperature: number;
  onTemperatureChange: (temp: number) => void;
  interactive?: boolean;
  showCurve?: boolean;
}

export function TemperatureSolubilityCurve({
  selectedCompounds,
  temperature,
  onTemperatureChange,
  interactive = true,
  showCurve = true,
}: TemperatureSolubilityCurveProps) {
  const selectedData = useMemo(
    () => SOLUBILITY_DATA.filter((d) => selectedCompounds.includes(d.formula)),
    [selectedCompounds]
  );

  // Calculate max solubility for scaling
  const maxSolubility = useMemo(() => {
    let max = 0;
    selectedData.forEach((d) => {
      const m = Math.max(...d.solubility);
      if (m > max) max = m;
    });
    // Scale to what is actually selected. A hard minimum of 10 used to flatten
    // every gas curve onto the axis, since no gas exceeds 0.34 g/100g.
    return max > 0 ? max * 1.1 : 1;
  }, [selectedData]);

  // On a phone the chart is drawn at about 0.8x, which took its 12-unit
  // labels down to 9 px. The compact variant keeps the same data but draws
  // 16-unit labels, a tick every 25 °C (on the grid lines) instead of every
  // 20 °C so they do not collide, and the axis title level above the axis
  // instead of rotated beside it, where a gas value such as 0,0076 ran into
  // it. A wider container gets the original drawing unchanged.
  const containerRef = useRef<HTMLDivElement>(null);
  const containerWidth = useContainerWidth(containerRef);
  const compact = containerWidth !== null && containerWidth < 400;

  // SVG dimensions
  const width = 320;
  const height = compact ? 220 : 200;
  const padding = compact
    ? { top: 34, right: 26, bottom: 44, left: 66 }
    : { top: 20, right: 40, bottom: 40, left: 60 };
  const labelClass = compact ? 'text-[16px] fill-warm-600' : 'text-xs fill-warm-600';
  const xTicks = compact ? [0, 25, 50, 75, 100] : [0, 20, 40, 60, 80, 100];
  const graphWidth = width - padding.left - padding.right;
  const graphHeight = height - padding.top - padding.bottom;

  // Scale functions
  const xScale = (temp: number) => padding.left + (temp / 100) * graphWidth;
  const yScale = (sol: number) => padding.top + graphHeight - (sol / maxSolubility) * graphHeight;

  // Generate path for each compound
  const generatePath = (data: SolubilityData) => {
    const points = TEMPERATURES.map((t, i) => ({
      x: xScale(t),
      y: yScale(data.solubility[i]),
    }));

    return `M ${points.map((p) => `${p.x},${p.y}`).join(' L ')}`;
  };

  return (
    <div ref={containerRef} className="bg-white rounded-xl p-2 sm:p-4 border border-warm-200">
      {/* SVG Chart */}
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-md mx-auto">
        {/* Grid lines */}
        {[0, 25, 50, 75, 100].map((temp) => (
          <line
            key={`grid-x-${temp}`}
            x1={xScale(temp)}
            y1={padding.top}
            x2={xScale(temp)}
            y2={height - padding.bottom}
            stroke="#e5e7eb"
            strokeWidth="1"
          />
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
          <line
            key={`grid-y-${ratio}`}
            x1={padding.left}
            y1={yScale(ratio * maxSolubility)}
            x2={width - padding.right}
            y2={yScale(ratio * maxSolubility)}
            stroke="#e5e7eb"
            strokeWidth="1"
          />
        ))}

        {/* Axes */}
        <line
          x1={padding.left}
          y1={height - padding.bottom}
          x2={width - padding.right}
          y2={height - padding.bottom}
          stroke="#374151"
          strokeWidth="2"
        />
        <line
          x1={padding.left}
          y1={padding.top}
          x2={padding.left}
          y2={height - padding.bottom}
          stroke="#374151"
          strokeWidth="2"
        />

        {/* X-axis labels */}
        {xTicks.map((temp) => (
          <text
            key={`x-${temp}`}
            x={xScale(temp)}
            y={height - padding.bottom + (compact ? 24 : 20)}
            textAnchor="middle"
            className={labelClass}
          >
            {temp}°C
          </text>
        ))}

        {/* Y-axis label */}
        {compact ? (
          <text x={4} y={16} textAnchor="start" className={labelClass}>
            g/100g H₂O
          </text>
        ) : (
          <text
            x={10}
            y={height / 2}
            textAnchor="middle"
            transform={`rotate(-90, 10, ${height / 2})`}
            className={labelClass}
          >
            g/100g H₂O
          </text>
        )}

        {/* Y-axis values */}
        {[0, 0.5, 1].map((ratio) => (
          <text
            key={`y-${ratio}`}
            x={padding.left - 5}
            y={yScale(ratio * maxSolubility) + (compact ? 5 : 4)}
            textAnchor="end"
            className={labelClass}
          >
            {formatSolubility(ratio * maxSolubility)}
          </text>
        ))}

        {/* Curves */}
        {showCurve &&
          selectedData.map((data) => (
            <path
              key={data.formula}
              d={generatePath(data)}
              fill="none"
              stroke={data.color}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          ))}

        {/* Current temperature line */}
        <line
          x1={xScale(temperature)}
          y1={padding.top}
          x2={xScale(temperature)}
          y2={height - padding.bottom}
          stroke="#ef4444"
          strokeWidth="2"
          strokeDasharray="4 2"
          className="transition-all duration-200"
        />

        {/* Current values */}
        {selectedData.map((data) => {
          const sol = interpolateSolubility(data, temperature);
          return (
            <circle
              key={`point-${data.formula}`}
              cx={xScale(temperature)}
              cy={yScale(sol)}
              r="6"
              fill={data.color}
              stroke="white"
              strokeWidth="2"
              className="transition-all duration-200"
            />
          );
        })}
      </svg>

      {/* Temperature slider */}
      {interactive && (
        <div className="mt-4">
          <div className="flex items-center gap-3">
            <span className="text-blue-500 text-lg">❄️</span>
            {/* 44 px track on touch, the bar a background stripe; see the
                volume slider in Level1 for why this is not padding. */}
            <input
              type="range"
              min="0"
              max="100"
              value={temperature}
              onChange={(e) => onTemperatureChange(Number(e.target.value))}
              aria-label="Hitastig í gráðum á Celsíus"
              className="flex-1 h-2 bg-gradient-to-r from-blue-400 via-yellow-400 to-red-500 rounded-lg appearance-none cursor-pointer pointer-coarse:h-11 pointer-coarse:rounded-none pointer-coarse:bg-[length:100%_8px] pointer-coarse:bg-center pointer-coarse:bg-no-repeat"
            />
            <span className="text-red-500 text-lg">🔥</span>
          </div>
          <div className="text-center mt-2">
            <span className="text-2xl font-bold text-warm-800">{temperature}°C</span>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        {selectedData.map((data) => {
          const sol = interpolateSolubility(data, temperature);
          return (
            <div
              key={data.formula}
              className="flex items-center gap-2 bg-warm-50 px-3 py-1.5 rounded-full"
            >
              <span>{data.emoji}</span>
              <span className="text-sm font-medium" style={{ color: data.color }}>
                {data.formula}
              </span>
              <span className="text-xs text-warm-600">{formatSolubility(sol)} g</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface TemperatureBeakerProps {
  compound: SolubilityData;
  temperature: number;
  /** How much dissolves is still the question: the beaker holds a question mark. */
  asked?: boolean;
}

/** The substance in the beaker, drawn as this many pieces. */
const PIECES = 20;
const GLASS = { x: 9, y: 14, width: 60, height: 80, level: 28 };
const FOOT = GLASS.y + GLASS.height;

/** Where the pieces that stay undissolved lie: rows from the bottom up, eight, seven, six. */
const heap = (count: number) => {
  const places: { x: number; y: number }[] = [];
  for (let row = 0, left = count; left > 0; row += 1) {
    const here = Math.min(left, 8 - row);
    for (let i = 0; i < here; i += 1)
      places.push({
        x: GLASS.x + GLASS.width / 2 - 1 + (i - (here - 1) / 2) * 6.2,
        y: FOOT - 4 - row * 4.6,
      });
    left -= here;
  }
  return places;
};

/**
 * A beaker with as much of the substance as dissolves at 100 °C, or at 0 °C for a gas. What is
 * dissolved is spread through the water; what is not lies on the bottom as grains, and a gas is
 * on its way out through the surface as bubbles.
 */
export function TemperatureBeaker({
  compound,
  temperature,
  asked = false,
}: TemperatureBeakerProps) {
  const solubility = interpolateSolubility(compound, temperature);
  const share = solubility / Math.max(...compound.solubility);
  const dissolved = Math.floor(PIECES * Math.min(share, 1));
  const left = PIECES - dissolved;
  const gas = compound.type === 'gas';
  const rows = left > 15 ? 3 : left > 8 ? 2 : left > 0 ? 1 : 0;

  return (
    <div className="text-center">
      <svg viewBox="0 0 88 100" className="w-24 h-32 mx-auto">
        <Beaker {...GLASS} line={1.4}>
          {asked ? (
            <Unknown x={GLASS.x + GLASS.width / 2} y={(GLASS.level + FOOT) / 2} size={34} />
          ) : (
            <>
              <Scattered
                groups={[{ kind: 'uppleyst', count: dissolved, color: compound.color, r: 2.1 }]}
                room={(r) => ({
                  left: GLASS.x + r + 5,
                  right: GLASS.x + GLASS.width - r - 3,
                  top: GLASS.level + r + (gas ? 14 : 4),
                  bottom: FOOT - r - (gas ? 3 : 4 + rows * 4.8),
                })}
              />
              {!gas &&
                heap(left).map(({ x, y }) => (
                  <Crystal key={`${x}-${y}`} x={x} y={y} size={4.8} color={compound.color} />
                ))}
              {gas &&
                Array.from({ length: left }, (_, i) => (
                  <circle
                    key={i}
                    cx={GLASS.x + 8 + ((i * 11) % 47)}
                    cy={GLASS.level - 8 + ((i * 7) % 19)}
                    r={2.4}
                    fill="#ffffff"
                    fillOpacity={0.75}
                    stroke={lighter(compound.color, 0.2)}
                    strokeWidth={0.8}
                  />
                ))}
            </>
          )}
        </Beaker>
        <Thermometer x={80} y={16} foot={95} width={5} share={temperature / 100} />
      </svg>

      <div className="mt-2">
        <div className="text-sm font-medium">
          {compound.emoji} {compound.formula}
        </div>
        <div className="text-xs text-warm-600">{temperature}°C</div>
        <div className="text-xs font-bold" style={{ color: compound.color }}>
          {asked ? '?' : formatSolubility(solubility)} g/100g
        </div>
      </div>
    </div>
  );
}

// Before/After comparison for temperature change
interface TemperatureComparisonProps {
  compound: SolubilityData;
  tempBefore: number;
  tempAfter: number;
  showAfter: boolean;
}

export function TemperatureComparison({
  compound,
  tempBefore,
  tempAfter,
  showAfter,
}: TemperatureComparisonProps) {
  const solBefore = interpolateSolubility(compound, tempBefore);
  const solAfter = interpolateSolubility(compound, tempAfter);

  return (
    <div className="flex flex-wrap items-center justify-center gap-4 my-4">
      <div className="text-center">
        <div className="text-sm font-semibold mb-2 text-warm-700">Fyrir</div>
        <TemperatureBeaker compound={compound} temperature={tempBefore} />
      </div>

      <div className="flex flex-col items-center">
        <div className="text-2xl text-warm-400">→</div>
        <div className="text-xs text-warm-500 mt-1">
          {tempAfter > tempBefore ? '🔥 Hita' : '❄️ Kæla'}
        </div>
      </div>

      <div className="text-center">
        <div className="text-sm font-semibold mb-2 text-warm-700">Eftir</div>
        <TemperatureBeaker compound={compound} temperature={tempAfter} asked={!showAfter} />
      </div>

      {showAfter && (
        // On a phone there is no room beside the two beakers, so the summary
        // takes its own line below them. Elsewhere it is narrow enough to stay
        // beside them in half a laptop's width, where a line of its own pushed
        // the verdict off the screen. Its numbers are not a verdict, so they
        // are not green or red (`docs/game-ux-standard.md`).
        <div className="w-full text-center sm:w-auto sm:max-w-40 sm:text-left bg-warm-50 p-3 rounded-lg text-sm">
          <div className="font-semibold text-warm-700 mb-1">Breyting:</div>
          <div className="font-semibold text-warm-800">
            {formatSolubility(solBefore)} → {formatSolubility(solAfter)} g/100g
            <br />({solAfter > solBefore ? '+' : ''}
            {formatDecimal(((solAfter - solBefore) / solBefore) * 100, 0)}%)
          </div>
        </div>
      )}
    </div>
  );
}

export { interpolateSolubility };
