import { useMemo, useRef } from 'react';

import { useContainerWidth } from '@shared/components/ResponsiveContainer';

import { formatPercent, formatTenfold } from '../utils/format';

interface MaxwellBoltzmannProps {
  temperature: number;
  activationEnergy: number;
  compareTemperature?: number;
  className?: string;
  /** Make the graph fill its container width */
  responsive?: boolean;
  /**
   * The sentence under the picture that says what it shows. Stig 1 holds it back while a
   * question it answers is open (Siggi, 2026-12-24), so it is the caller's to switch off.
   */
  captions?: boolean;
}

// Gas constant in kJ/(mol·K)
const R = 8.314e-3;

/**
 * Maxwell-Boltzmann energy distribution function
 * Returns relative probability density at energy E for temperature T
 */
function maxwellBoltzmann(E: number, T: number): number {
  if (E <= 0) return 0;
  const factor = Math.sqrt(E) * Math.exp(-E / (R * T));
  return factor;
}

/**
 * Calculate fraction of molecules with energy >= Ea
 * Uses trapezoidal integration
 */
export function calculateFractionAboveEa(T: number, Ea: number, maxE: number = 150): number {
  const steps = 500;
  const dE = maxE / steps;

  let totalArea = 0;
  let areaAboveEa = 0;

  for (let i = 0; i < steps; i++) {
    const E1 = i * dE;
    const E2 = (i + 1) * dE;
    const f1 = maxwellBoltzmann(E1, T);
    const f2 = maxwellBoltzmann(E2, T);
    const area = ((f1 + f2) * dE) / 2;

    totalArea += area;
    if (E1 >= Ea) {
      areaAboveEa += area;
    } else if (E2 > Ea) {
      // Partial area when crossing Ea
      const ratio = (E2 - Ea) / dE;
      areaAboveEa += area * ratio;
    }
  }

  return totalArea > 0 ? areaAboveEa / totalArea : 0;
}

/** How many kJ/mól above Ea the inset shows. The tail falls by a factor e every RT, 2 to 4. */
export const INSET_SPAN = 12;

/**
 * The inset's magnification, as a power of ten.
 *
 * At real scale the curve at Ea stands between a twenty-fifth and 10⁻¹⁶ of the peak's height,
 * so the shading above Ea cannot be seen at any setting of Stig 1's sliders (mobile-pass
 * decision 80). The inset draws the tail at the main plot's own height scale times 10ᵏ, the
 * largest power of ten that keeps the curve at Ea inside the box. A whole power of ten so the
 * label is a number a student can read, and so that within one power the shading still grows
 * and shrinks with the sliders.
 *
 * `peak` is the height the main plot is scaled to, `atEa` the curve's height at Ea, and
 * `insetShare` the inset's height as a share of the plot's.
 */
export function tailPower(peak: number, atEa: number, insetShare: number): number {
  if (!(atEa > 0) || !(peak > 0)) return 0;
  return Math.max(0, Math.floor(Math.log10((insetShare * peak) / atEa)));
}

/**
 * Get color for temperature (blue -> orange -> red)
 */
function getTemperatureColor(T: number): string {
  if (T <= 300) return '#2563eb'; // Blue
  if (T >= 450) return '#dc2626'; // Red
  // Interpolate orange
  const ratio = (T - 300) / 150;
  if (ratio < 0.5) {
    // Blue to orange
    return '#ea580c';
  }
  return '#ea580c'; // Orange for middle range
}

/**
 * MaxwellBoltzmann - Energy distribution visualization
 *
 * Shows the Maxwell-Boltzmann distribution curve with:
 * - Shaded area where E >= Ea (activation energy)
 * - Percentage of molecules with sufficient energy
 * - Optional comparison curve at different temperature
 */
export function MaxwellBoltzmann({
  temperature,
  activationEnergy,
  compareTemperature,
  className = '',
  responsive = true,
  captions = true,
}: MaxwellBoltzmannProps) {
  // Generate curve data
  const { mainCurve, compareCurve, maxY } = useMemo(() => {
    const points = 200;
    const maxE = 120;
    const dE = maxE / points;

    const main: { x: number; y: number }[] = [];
    const compare: { x: number; y: number }[] = [];
    let maxVal = 0;

    for (let i = 0; i <= points; i++) {
      const E = i * dE;
      const y = maxwellBoltzmann(E, temperature);
      main.push({ x: E, y });
      maxVal = Math.max(maxVal, y);

      if (compareTemperature) {
        const yComp = maxwellBoltzmann(E, compareTemperature);
        compare.push({ x: E, y: yComp });
        maxVal = Math.max(maxVal, yComp);
      }
    }

    return { mainCurve: main, compareCurve: compare, maxY: maxVal };
  }, [temperature, compareTemperature]);

  // Calculate percentage above Ea
  const fractionAboveEa = useMemo(() => {
    return calculateFractionAboveEa(temperature, activationEnergy);
  }, [temperature, activationEnergy]);

  // Below 0,05 % across every setting of Level 1's sliders, so one decimal place printed
  // "0.0%" everywhere and the readout never moved with temperature — the thing it is for.
  const percentAboveEa = formatPercent(fractionAboveEa * 100);

  // On a phone the graph is drawn at 0.7-0.8x, which took its 10-11 unit labels down to
  // 7-8 px. Below the width it was designed for it switches to a compact drawing: the same
  // curve, 16-unit labels (11 px or more at 320 px wide) and a taller plot so the rotated
  // axis title still fits beside it. A wider container gets the original drawing unchanged.
  const svgBoxRef = useRef<HTMLDivElement>(null);
  const boxWidth = useContainerWidth(svgBoxRef);
  const compact = responsive && boxWidth !== null && boxWidth < 320;
  const fontSize = compact
    ? { xAxis: '16px', yAxis: '16px', tick: '16px', ea: '16px' }
    : { xAxis: '11px', yAxis: '10px', tick: '10px', ea: '10px' };

  // SVG dimensions
  const width = 320;
  const height = compact ? 224 : 200;
  const margin = compact
    ? { top: 20, right: 14, bottom: 52, left: 34 }
    : { top: 20, right: 20, bottom: 40, left: 50 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  // Compact: centred on the plot rather than the whole drawing, which has a deeper bottom margin
  const yLabel = compact ? { x: 14, y: margin.top + plotHeight / 2 } : { x: 12, y: height / 2 };

  // Scale functions
  const maxE = 120;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: scaleX is an inline helper, useMemo deps are controlled
  const scaleX = (x: number) => margin.left + (x / maxE) * plotWidth;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: scaleY is an inline helper, useMemo deps are controlled
  const scaleY = (y: number) => margin.top + plotHeight - (y / maxY) * plotHeight;

  // Generate SVG path for curve
  const pathD = mainCurve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${scaleX(p.x)} ${scaleY(p.y)}`)
    .join(' ');

  // Generate SVG path for comparison curve
  const comparePathD =
    compareCurve.length > 0
      ? compareCurve.map((p, i) => `${i === 0 ? 'M' : 'L'} ${scaleX(p.x)} ${scaleY(p.y)}`).join(' ')
      : '';

  // Generate shaded area path (from Ea to end, under curve)
  const shadedPath = useMemo(() => {
    const startIdx = mainCurve.findIndex((p) => p.x >= activationEnergy);
    if (startIdx === -1) return '';

    const relevantPoints = mainCurve.slice(startIdx);
    if (relevantPoints.length === 0) return '';

    let d = `M ${scaleX(activationEnergy)} ${scaleY(0)}`;

    // Interpolate y value at exactly Ea
    if (startIdx > 0) {
      const p1 = mainCurve[startIdx - 1];
      const p2 = mainCurve[startIdx];
      const ratio = (activationEnergy - p1.x) / (p2.x - p1.x);
      const yAtEa = p1.y + ratio * (p2.y - p1.y);
      d += ` L ${scaleX(activationEnergy)} ${scaleY(yAtEa)}`;
    }

    // Follow the curve
    relevantPoints.forEach((p) => {
      d += ` L ${scaleX(p.x)} ${scaleY(p.y)}`;
    });

    // Close path back to baseline
    d += ` L ${scaleX(maxE)} ${scaleY(0)} Z`;

    return d;
  }, [mainCurve, activationEnergy, scaleX, scaleY]);

  const curveColor = getTemperatureColor(temperature);

  // The inset: the tail from Ea to Ea + INSET_SPAN, its left edge on the Ea line, which leaves
  // it room at every Ea the slider reaches. Its heights are the main plot's times 10^power.
  const inset = useMemo(() => {
    const box = compact
      ? { top: margin.top + 22, height: 84, width: 88 }
      : { top: margin.top + 16, height: 72, width: 80 };
    const left = scaleX(activationEnergy);
    const bottom = box.top + box.height;
    // The curve at Ea reaches at most 92 % of the box, so its top edge stays clear of the frame.
    const power = tailPower(
      maxY,
      maxwellBoltzmann(activationEnergy, temperature),
      (0.92 * box.height) / plotHeight
    );
    const factor = Math.pow(10, power);
    const x = (E: number) => left + ((E - activationEnergy) / INSET_SPAN) * box.width;
    const y = (value: number) => bottom - (value / maxY) * plotHeight * factor;
    const steps = 48;
    let curve = '';
    for (let i = 0; i <= steps; i++) {
      const E = activationEnergy + (i / steps) * INSET_SPAN;
      curve += `${i === 0 ? 'M' : ' L'} ${x(E)} ${y(maxwellBoltzmann(E, temperature))}`;
    }
    const area = `${curve} L ${left + box.width} ${bottom} L ${left} ${bottom} Z`;
    return { ...box, left, bottom, power, curve, area };
  }, [compact, margin.top, scaleX, activationEnergy, temperature, plotHeight, maxY]);
  const magnified = inset.power > 0;
  const tenfold = formatTenfold(inset.power);

  return (
    <div className={`border border-warm-200 bg-white rounded-xl p-3 sm:p-4 ${className}`}>
      <div className="mb-2 flex justify-between items-center gap-2">
        <h3 className="text-warm-800 font-semibold text-sm">Orkudreifing Maxwell-Boltzmann</h3>
        <div className="text-xs text-warm-600 whitespace-nowrap">{temperature} K</div>
      </div>

      <div ref={svgBoxRef}>
        <svg
          width={responsive ? '100%' : width}
          height={responsive ? undefined : height}
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="xMidYMid meet"
          className="bg-warm-50 rounded-lg w-full"
          style={responsive ? { aspectRatio: `${width}/${height}` } : undefined}
          role="img"
          aria-label={
            `Maxwell-Boltzmann dreifing við ${temperature} K. ${percentAboveEa} % sameinda hafa orku yfir virkjunarorku.` +
            (magnified
              ? ` Innfelld mynd sýnir halann yfir virkjunarorkunni með hæðina stækkaða ${tenfold}-falt.`
              : '')
          }
        >
          {/* Grid lines */}
          <g className="text-warm-700">
            {[0, 30, 60, 90, 120].map((x) => (
              <line
                key={`grid-x-${x}`}
                x1={scaleX(x)}
                y1={margin.top}
                x2={scaleX(x)}
                y2={height - margin.bottom}
                stroke="#e8e4df"
                strokeWidth="1"
                strokeDasharray="2,2"
              />
            ))}
            {[0.25, 0.5, 0.75].map((ratio, i) => (
              <line
                key={`grid-y-${i}`}
                x1={margin.left}
                y1={margin.top + plotHeight * (1 - ratio)}
                x2={width - margin.right}
                y2={margin.top + plotHeight * (1 - ratio)}
                stroke="#e8e4df"
                strokeWidth="1"
                strokeDasharray="2,2"
              />
            ))}
          </g>

          {/* Axes */}
          <line
            x1={margin.left}
            y1={height - margin.bottom}
            x2={width - margin.right}
            y2={height - margin.bottom}
            stroke="#7a7168"
            strokeWidth="2"
          />
          <line
            x1={margin.left}
            y1={margin.top}
            x2={margin.left}
            y2={height - margin.bottom}
            stroke="#7a7168"
            strokeWidth="2"
          />

          {/* X-axis label */}
          <text
            x={width / 2}
            y={height - 8}
            textAnchor="middle"
            className="fill-warm-600 text-xs"
            style={{ fontSize: fontSize.xAxis }}
          >
            Orka (kJ/mól)
          </text>

          {/* Y-axis label */}
          <text
            x={yLabel.x}
            y={yLabel.y}
            textAnchor="middle"
            transform={`rotate(-90, ${yLabel.x}, ${yLabel.y})`}
            className="fill-warm-600 text-xs"
            style={{ fontSize: fontSize.yAxis }}
          >
            Fjöldi sameinda
          </text>

          {/* X-axis ticks */}
          {[0, 30, 60, 90, 120].map((x) => (
            <g key={`tick-${x}`}>
              <line
                x1={scaleX(x)}
                y1={height - margin.bottom}
                x2={scaleX(x)}
                y2={height - margin.bottom + 5}
                stroke="#7a7168"
                strokeWidth="1"
              />
              <text
                x={scaleX(x)}
                y={height - margin.bottom + (compact ? 20 : 16)}
                textAnchor="middle"
                className="fill-warm-600"
                style={{ fontSize: fontSize.tick }}
              >
                {x}
              </text>
            </g>
          ))}

          {/* Shaded area above Ea */}
          <path d={shadedPath} fill="#16a34a" fillOpacity="0.3" stroke="none" />

          {/* Activation energy line */}
          <line
            x1={scaleX(activationEnergy)}
            y1={margin.top}
            x2={scaleX(activationEnergy)}
            y2={height - margin.bottom}
            stroke="#dc2626"
            strokeWidth="2"
            strokeDasharray="6,3"
          />
          <text
            x={scaleX(activationEnergy) + 4}
            y={margin.top + (compact ? 16 : 12)}
            className="fill-red-700"
            style={{ fontSize: fontSize.ea }}
          >
            Ea
          </text>

          {/* The tail, magnified. Drawn after the Ea line so its frame sits on the line. */}
          {magnified && (
            <g data-tail-inset data-power={inset.power}>
              {/* What the inset shows, marked just under the energy axis (on the axis the curve
                  hides it), and a line up to the inset's corner */}
              <line
                x1={scaleX(activationEnergy)}
                y1={height - margin.bottom + 4}
                x2={scaleX(activationEnergy + INSET_SPAN)}
                y2={height - margin.bottom + 4}
                stroke="#16a34a"
                strokeWidth="3"
              />
              <line
                x1={scaleX(activationEnergy + INSET_SPAN)}
                y1={height - margin.bottom + 4}
                x2={inset.left + inset.width}
                y2={inset.bottom}
                stroke="#7a7168"
                strokeWidth="1"
                strokeDasharray="2,2"
              />
              <rect
                x={inset.left}
                y={inset.top}
                width={inset.width}
                height={inset.height}
                fill="#ffffff"
                stroke="#7a7168"
                strokeWidth="1"
              />
              <path d={inset.area} fill="#16a34a" fillOpacity="0.45" stroke="none" />
              <path d={inset.curve} fill="none" stroke={curveColor} strokeWidth="2" />
              <text
                x={inset.left + inset.width - 4}
                y={inset.top + (compact ? 18 : 13)}
                textAnchor="end"
                className="fill-green-700 font-bold"
                style={{ fontSize: fontSize.ea }}
              >
                × {tenfold}
              </text>
            </g>
          )}

          {/* Comparison curve (if provided) */}
          {comparePathD && (
            <path
              d={comparePathD}
              fill="none"
              stroke={getTemperatureColor(compareTemperature!)}
              strokeWidth="2"
              strokeDasharray="4,2"
              opacity="0.6"
            />
          )}

          {/* Main distribution curve */}
          <path
            d={pathD}
            fill="none"
            stroke={curveColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Percentage display */}
      <div className="mt-3 flex flex-wrap justify-between items-center gap-x-3 gap-y-1">
        <div className="flex items-center gap-2">
          <div className="w-4 h-3 rounded" style={{ backgroundColor: '#16a34a', opacity: 0.5 }} />
          <span className="text-green-700 text-sm font-semibold">
            {percentAboveEa} % sameinda með E ≥ Ea
          </span>
        </div>
        <div className="text-xs text-warm-600 whitespace-nowrap">
          Ea = {activationEnergy} kJ/mól
        </div>
      </div>

      {/* The inset is not to scale with the curve, and says so (docs/particle-view-template.md) */}
      {magnified && (
        <p className="mt-2 text-xs text-warm-700" data-tail-note>
          Innfellda myndin sýnir halann frá Ea að Ea + {INSET_SPAN} kJ/mól. Hæð hans er stækkuð{' '}
          {tenfold}-falt, því í réttum hlutföllum sést hann varla eða alls ekki.
        </p>
      )}

      {/* Educational note */}
      {captions && (
        <div className="mt-2 text-xs text-warm-600 text-center" data-demo-caption>
          Hærra hitastig → fleiri sameindir með nóga orku
        </div>
      )}
    </div>
  );
}
