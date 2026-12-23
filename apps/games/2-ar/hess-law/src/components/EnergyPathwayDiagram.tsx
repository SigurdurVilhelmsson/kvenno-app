import { type ReactNode, useMemo, useRef } from 'react';

import { useContainerWidth } from '@shared/components/ResponsiveContainer';
import { formatDecimal } from '@shared/utils';

import { kjLabel } from '../utils/kj-label';

interface EnergyStep {
  label: string;
  deltaH: number;
  cumulativeH: number;
  color: string;
}

interface EnergyPathwayDiagramProps {
  /** Selected equations with their current deltaH values */
  steps: { label: string; deltaH: number }[];
  /**
   * Target ΔH to reach, drawn as the `Markmið` line, or null to leave it out. Stig 2 passes
   * null until the answer is checked: the card asks the student to find this value, and a
   * line on the drawing turned that into steering the staircase onto it (decisions item 76).
   * The scale leaves it out too, so the empty space on the drawing does not place it.
   */
  targetDeltaH: number | null;
  /** Whether the current sum matches the target */
  isCorrect: boolean;
  /** Height of the diagram in pixels */
  height?: number;
  /**
   * Beside the cards on a laptop: laid out at its box's own width and at `height`, so it is
   * as tall as asked for and its labels keep their size, with less padding and without the
   * closing reminder. The staircase then shares a screen with the target and the verdict.
   */
  dense?: boolean;
  /** Shown at the right of the title row: the running ΔH, where the layout has no box for it. */
  aside?: ReactNode;
}

/**
 * EnergyPathwayDiagram - Visual "staircase" showing cumulative ΔH
 *
 * Demonstrates Hess's Law by showing how individual reaction steps
 * combine to reach the same final energy change regardless of path.
 */
export function EnergyPathwayDiagram({
  steps,
  targetDeltaH,
  isCorrect,
  height: preferredHeight = 280,
  dense = false,
  aside,
}: EnergyPathwayDiagramProps) {
  // The staircase is laid out 400 units wide. Where its box is narrower (a phone, about 270 px)
  // it is laid out at the box's own width instead of being scaled down, which would shrink its
  // labels to 5 px. There is then no room beside each step for its ΔH and running Σ, so the
  // steps are numbered on the drawing and their values listed underneath, in the same order.
  const svgWrapRef = useRef<HTMLDivElement>(null);
  const containerWidth = useContainerWidth(svgWrapRef);
  const narrow = containerWidth !== null && containerWidth < 400;
  const width = narrow
    ? Math.max(220, Math.floor(containerWidth))
    : dense && containerWidth !== null
      ? Math.floor(containerWidth)
      : 400;
  const height = narrow ? Math.min(preferredHeight, 240) : preferredHeight;
  const startX = narrow ? 40 : 50;

  // Calculate cumulative energy at each step
  const energySteps: EnergyStep[] = useMemo(() => {
    let cumulative = 0;
    return steps.map((step) => {
      cumulative += step.deltaH;
      return {
        label: step.label,
        deltaH: step.deltaH,
        cumulativeH: cumulative,
        color: step.deltaH < 0 ? '#ef4444' : '#3b82f6', // red for exothermic, blue for endothermic
      };
    });
  }, [steps]);

  // Find the range for scaling
  const allValues = [
    0,
    ...(targetDeltaH === null ? [] : [targetDeltaH]),
    ...energySteps.map((s) => s.cumulativeH),
  ];
  const minEnergy = Math.min(...allValues) - 50;
  const maxEnergy = Math.max(...allValues) + 50;
  const range = maxEnergy - minEnergy;

  // Convert energy to Y position (inverted: lower energy = higher position)
  const energyToY = (energy: number): number => {
    const normalized = (maxEnergy - energy) / range;
    return 40 + normalized * (height - 80); // padding top and bottom
  };

  // Narrow: keep the last point clear of the right-aligned "Markmið" label on the target line.
  const stepSpan = narrow ? width - startX - 40 : width - 100;
  const stepWidth = steps.length > 0 ? stepSpan / (steps.length + 1) : stepSpan;

  // Generate path points for the staircase
  const pathPoints = useMemo(() => {
    if (steps.length === 0) return '';

    const points: string[] = [];
    let x = startX;
    let y = energyToY(0);

    // Start point
    points.push(`M ${x} ${y}`);

    // Each step
    energySteps.forEach((step) => {
      const nextX = x + stepWidth;
      const nextY = energyToY(step.cumulativeH);

      // Horizontal line to middle
      points.push(`L ${x + stepWidth / 2} ${y}`);
      // Vertical line (the energy change)
      points.push(`L ${x + stepWidth / 2} ${nextY}`);
      // Horizontal line to next position
      points.push(`L ${nextX} ${nextY}`);

      x = nextX;
      y = nextY;
    });

    return points.join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: energyToY and steps.length are derived from existing deps
  }, [energySteps, stepWidth, height, startX]);

  // Target line position
  const targetY = targetDeltaH === null ? null : energyToY(targetDeltaH);
  const finalY =
    energySteps.length > 0
      ? energyToY(energySteps[energySteps.length - 1].cumulativeH)
      : energyToY(0);

  return (
    <div
      className={`bg-gradient-to-b from-warm-800 to-warm-900 rounded-xl shadow-lg ${dense ? 'p-3' : 'p-3 sm:p-4'}`}
    >
      <div className={`flex items-center justify-between gap-3 ${dense ? 'mb-1' : 'mb-3'}`}>
        <h3 className="text-white font-bold text-sm flex items-center gap-2">
          <span className="text-lg">📊</span>
          Orkuferillinn
        </h3>
        {aside}
      </div>

      <div ref={svgWrapRef}>
        <svg
          width="100%"
          viewBox={`0 0 ${width} ${height}`}
          className="overflow-visible"
          role="img"
          aria-label="Orkuferill sem sýnir orkubreytingar í hvörfum"
        >
          <title>Orkuferill</title>
          {/* Background grid */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="#374151"
                strokeWidth="0.5"
                opacity="0.3"
              />
            </pattern>
          </defs>
          <rect width={width} height={height} fill="url(#grid)" />

          {/* Zero energy reference line */}
          <line
            x1="30"
            y1={energyToY(0)}
            x2={narrow || dense ? width - 4 : width - 20}
            y2={energyToY(0)}
            stroke="#6b7280"
            strokeWidth="1"
            strokeDasharray="4,4"
          />
          <text
            x={narrow ? 26 : 10}
            y={energyToY(0) + 4}
            fill="#9ca3af"
            fontSize={narrow || dense ? 12 : 10}
            textAnchor={narrow ? 'end' : 'start'}
          >
            0
          </text>

          {/* Target energy line */}
          {targetY !== null && (
            <>
              <line
                x1="30"
                y1={targetY}
                x2={narrow || dense ? width - 4 : width - 20}
                y2={targetY}
                stroke="#f59e0b"
                strokeWidth="2"
                strokeDasharray="6,4"
              />
              <text
                x={narrow || dense ? width - 4 : width - 18}
                y={narrow || dense ? targetY - 6 : targetY + 4}
                fill="#f59e0b"
                fontSize={narrow || dense ? 12 : 10}
                fontWeight="bold"
                textAnchor={narrow || dense ? 'end' : 'start'}
              >
                Markmið
              </text>
            </>
          )}

          {/* Energy pathway (animated staircase) */}
          {steps.length > 0 && (
            <>
              {/* Shadow for depth */}
              <path
                d={pathPoints}
                fill="none"
                stroke="#000"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.3"
                transform="translate(2, 2)"
              />

              {/* Main path */}
              <path
                d={pathPoints}
                fill="none"
                stroke={isCorrect ? '#22c55e' : '#60a5fa'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-all duration-500"
                style={{
                  strokeDasharray: '1000',
                  strokeDashoffset: '0',
                  animation: 'drawPath 1s ease-out forwards',
                }}
              />
            </>
          )}

          {/* Start point */}
          <circle
            cx={startX}
            cy={energyToY(0)}
            r="8"
            fill="#22c55e"
            stroke="#fff"
            strokeWidth="2"
          />
          <text
            x={startX}
            y={energyToY(0) - 15}
            fill="#22c55e"
            fontSize={narrow || dense ? 13 : 11}
            textAnchor="middle"
            fontWeight="bold"
          >
            Byrjun
          </text>

          {/* Step markers */}
          {energySteps.map((step, index) => {
            const x = startX + (index + 1) * stepWidth;
            const y = energyToY(step.cumulativeH);

            if (narrow) {
              return (
                <g key={index}>
                  <circle cx={x} cy={y} r="9" fill={step.color} stroke="#fff" strokeWidth="2" />
                  <text
                    x={x}
                    y={y + 4}
                    fill="#fff"
                    fontSize="11"
                    textAnchor="middle"
                    fontWeight="bold"
                  >
                    {index + 1}
                  </text>
                </g>
              );
            }

            return (
              <g key={index}>
                {/* Step circle */}
                <circle
                  cx={x}
                  cy={y}
                  r="6"
                  fill={step.color}
                  stroke="#fff"
                  strokeWidth="2"
                  className="transition-all duration-300"
                />

                {/* Delta H label: on the riser, or beside it in the dense form, where the
                    wider steps leave room and the number is not struck through. */}
                <text
                  x={dense ? x - stepWidth / 2 + 6 : x - stepWidth / 2}
                  y={y + (step.deltaH < 0 ? -10 : 20)}
                  fill={step.color}
                  fontSize={dense ? 12 : 10}
                  textAnchor={dense ? 'start' : 'middle'}
                  fontWeight="bold"
                >
                  {kjLabel(step.deltaH)} kJ
                </text>

                {/* Cumulative label. In the dense form it stands above the point after a step
                    up, clear of that step's ΔH, which is written under the new level. */}
                <text
                  x={x}
                  y={y + (dense ? (step.deltaH < 0 ? 19 : -12) : 18)}
                  fill="#9ca3af"
                  fontSize={dense ? 11 : 9}
                  textAnchor="middle"
                >
                  Σ = {formatDecimal(Math.round(step.cumulativeH * 10) / 10)}
                </text>
              </g>
            );
          })}

          {/* Final point indicator */}
          {steps.length > 0 && (
            <g>
              <circle
                cx={startX + steps.length * stepWidth}
                cy={finalY}
                r="10"
                fill={isCorrect ? '#22c55e' : '#60a5fa'}
                stroke="#fff"
                strokeWidth="3"
                className={isCorrect ? 'animate-pulse' : ''}
              />
              {(isCorrect || narrow) && (
                <text
                  x={startX + steps.length * stepWidth}
                  y={finalY + 4}
                  fill="#fff"
                  fontSize={narrow ? 13 : 12}
                  textAnchor="middle"
                  fontWeight="bold"
                >
                  {isCorrect ? '✓' : steps.length}
                </text>
              )}
            </g>
          )}

          {/* Y-axis label */}
          <text
            x={narrow ? 9 : 15}
            y={height / 2}
            fill="#9ca3af"
            fontSize={narrow || dense ? 12 : 10}
            textAnchor="middle"
            transform={`rotate(-90, ${narrow ? 9 : 15}, ${height / 2})`}
          >
            Orka (kJ)
          </text>
        </svg>
      </div>

      {/* Narrow layout: each numbered step's ΔH and running total, as the wide drawing labels them */}
      {narrow && energySteps.length > 0 && (
        <ol className="mt-2 space-y-1 text-sm">
          {energySteps.map((step, index) => (
            <li key={index} className="flex items-center gap-2">
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: step.color }}
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <span className="font-bold" style={{ color: step.color }}>
                {kjLabel(step.deltaH)} kJ
              </span>
              <span className="text-warm-400">
                Σ = {formatDecimal(Math.round(step.cumulativeH * 10) / 10)}
              </span>
            </li>
          ))}
        </ol>
      )}

      {/* Legend */}
      <div
        className={`flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs ${dense ? 'mt-1' : 'mt-3'}`}
      >
        <div className="flex items-center gap-1 whitespace-nowrap">
          <div className="w-3 h-3 rounded-full bg-red-500" aria-hidden="true" />
          <span className="text-warm-400">▼ Útvermið (−ΔH)</span>
        </div>
        <div className="flex items-center gap-1 whitespace-nowrap">
          <div className="w-3 h-3 rounded-full bg-blue-500" aria-hidden="true" />
          <span className="text-warm-400">▲ Innvermið (+ΔH)</span>
        </div>
        {targetY !== null && (
          <div className="flex items-center gap-1 whitespace-nowrap">
            <div className="w-3 h-0.5 bg-yellow-500" style={{ width: '12px' }} />
            <span className="text-warm-400">Markmið</span>
          </div>
        )}
      </div>

      {/* Hess's Law reminder */}
      {steps.length > 0 && !dense && (
        <div className="mt-3 text-center text-xs text-warm-400">
          💡 Lögmál Hess: Heildarorkubreytingin er sú sama óháð leiðinni
        </div>
      )}

      <style>{`
        @keyframes drawPath {
          from {
            stroke-dashoffset: 1000;
          }
          to {
            stroke-dashoffset: 0;
          }
        }
      `}</style>
    </div>
  );
}

export default EnergyPathwayDiagram;
