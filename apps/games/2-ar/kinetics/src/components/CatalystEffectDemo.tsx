import { useId, useRef } from 'react';

import { InfoBox } from '@shared/components';
import { useContainerWidth } from '@shared/components/ResponsiveContainer';
import { useKept } from '@shared/hooks';

import { formatFactor, timesWord } from '../utils/format';

interface CatalystEffectDemoProps {
  /**
   * Temperature in Kelvin. Followed, not copied: the demo has no temperature slider of its own
   * (mobile-pass decision 80 (b), 2026-12-24). It used to copy this on mount and then run its
   * own, so part 1 had two temperature sliders that disagreed after the first drag.
   */
  temperature?: number;
  /** Activation energy without a catalyst (kJ/mol). Followed, as the temperature is. */
  baseActivationEnergy?: number;
  /** Activation energy with the catalyst (kJ/mol) as the demo opens; its one slider moves it. */
  catalyzedActivationEnergy?: number;
  /** Show interactive controls */
  interactive?: boolean;
  /** Compact display mode */
  compact?: boolean;
}

// Gas constant in kJ/(mol·K)
const R = 8.314e-3;

/** The two paths' colours: neither is a verdict's, since neither reaction is right or wrong. */
const WITHOUT = '#57534e';
const WITH = '#0f766e';

/** The highest Ea the energy axis leaves room for: the top of part 1's Ea slider. */
const BASE_EA_MAX = 80;

/**
 * The share of collisions with at least Ea between the two molecules: the factor e^(−Ea/RT)
 * of the Arrhenius equation. Not the share of molecules above Ea that the energy panel
 * integrates, which is a few times larger at the same settings, so the two readouts carry
 * different names (`árekstra` here, `sameinda` there).
 */
function collisionShare(T: number, Ea: number): number {
  return Math.exp(-Ea / (R * T));
}

/**
 * CatalystEffectDemo - Visual comparison of catalyzed vs uncatalyzed reactions
 *
 * Shows:
 * - Energy diagram with and without catalyst
 * - Activation energy comparison
 * - Percentage of molecules that can react
 * - The ΔH remains unchanged
 */
export function CatalystEffectDemo({
  temperature = 350,
  baseActivationEnergy = 60,
  catalyzedActivationEnergy = 35,
  interactive = true,
  compact = false,
}: CatalystEffectDemoProps) {
  const temp = temperature;
  const baseEa = baseActivationEnergy;
  const [catEaChosen, setCatEa] = useKept(
    'CatalystEffectDemo.catEaChosen',
    catalyzedActivationEnergy
  );
  // The "með hvata" slider stops 5 kJ/mól below the uncatalysed Ea, and lowering "án hvata"
  // moves that stop. Everything shown reads this capped value: it used to read the value chosen
  // before the stop moved, so the demo could show Ea' above Ea and a catalyst that slowed the
  // reaction, beside a slider thumb sitting at the cap.
  const catEa = Math.min(catEaChosen, baseEa - 5);
  const catEaId = useId();

  // How many times more collisions have the energy with the catalyst, and so how many times
  // faster the reaction goes (Arrhenius, with the same A).
  const speedup = collisionShare(temp, catEa) / collisionShare(temp, baseEa);

  // On a phone the 380-wide diagram was drawn at about 0.7x inside a box still 220 px tall, so
  // its labels came out at 5-6 px with a band of empty space above and below. Below 380 px it
  // switches to a narrow drawing: a viewBox sized for a phone, 15-unit labels (11 px or more
  // at 320 px wide), the reactant and product labels under their levels where the curve cannot
  // run through them, and the legend moved out of the plot into a row above it. A wider
  // container gets the original drawing unchanged.
  const svgBoxRef = useRef<HTMLDivElement>(null);
  const boxWidth = useContainerWidth(svgBoxRef);
  const narrow = !compact && boxWidth !== null && boxWidth < 380;
  const labelSize = (desktopSize: string) => (narrow ? '15px' : desktopSize);
  // The ground's own colour round the text, where the Ea labels sit close to the curves
  const halo = {
    stroke: '#faf9f7',
    strokeWidth: narrow ? 4 : 3,
    paintOrder: 'stroke' as const,
    strokeLinejoin: 'round' as const,
  };

  // SVG dimensions
  const width = narrow ? 300 : compact ? 280 : 380;
  const height = narrow ? 240 : compact ? 180 : 220;
  const margin = narrow
    ? { top: 24, right: 12, bottom: 36, left: 30 }
    : { top: 30, right: 20, bottom: 30, left: 50 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  // Narrow: centred on the plot, which is what the rotated title labels
  const yTitleY = narrow ? margin.top + plotHeight / 2 : height / 2;

  // Baseline energy levels
  const deltaH = -20; // Exothermic reaction
  const reactantEnergy = 50;
  const productEnergy = reactantEnergy + deltaH;

  // Energy scale: fixed, and tall enough for the highest peak the slider can make, so moving
  // Ea moves the peak rather than the axis. It used to stop at 80 kJ/mol, which put the
  // uncatalysed peak (reactants + Ea) off the top for any Ea above 30 — including the 40
  // Level 1 starts on.
  const maxEnergy = reactantEnergy + Math.max(BASE_EA_MAX, baseEa) + 10;

  // Reaction progress scale
  const scaleX = (progress: number) => margin.left + progress * plotWidth;
  const scaleY = (energy: number) => margin.top + (1 - energy / maxEnergy) * plotHeight;

  // Generate smooth curve for energy pathway
  const generatePathway = (Ea: number) => {
    const points: string[] = [];
    const peakEnergy = reactantEnergy + Ea;

    // Gaussian-like curve for transition state
    for (let i = 0; i <= 100; i++) {
      const progress = i / 100;
      let energy: number;

      if (progress < 0.15) {
        // Reactant plateau
        energy = reactantEnergy;
      } else if (progress > 0.85) {
        // Product plateau
        energy = productEnergy;
      } else {
        // Transition curve (Gaussian-ish)
        const normalizedProgress = (progress - 0.15) / 0.7;
        const peakCenter = 0.5;
        const sigma = 0.2;
        const gaussian = Math.exp(
          -Math.pow(normalizedProgress - peakCenter, 2) / (2 * sigma * sigma)
        );

        // Interpolate between start/end and peak
        const baseLevel = reactantEnergy + (productEnergy - reactantEnergy) * normalizedProgress;
        energy = baseLevel + (peakEnergy - baseLevel) * gaussian;
      }

      const cmd = i === 0 ? 'M' : 'L';
      points.push(`${cmd} ${scaleX(progress)} ${scaleY(energy)}`);
    }

    return points.join(' ');
  };

  const uncatalyzedPath = generatePathway(baseEa);
  const catalyzedPath = generatePathway(catEa);

  // Peak positions for annotations
  const uncatPeakY = scaleY(reactantEnergy + baseEa);
  const catPeakY = scaleY(reactantEnergy + catEa);
  const peakX = scaleX(0.5);

  return (
    <div className="border border-warm-200 bg-white rounded-xl p-3 sm:p-4 shadow-lg">
      <h3 className="mb-3 text-sm font-bold text-warm-800">Hvataáhrif</h3>

      {/* The catalyst's own control. Temperature and the uncatalysed Ea follow the caller. */}
      {interactive && !compact && (
        <div className="mb-4 p-3 bg-warm-100 rounded-lg">
          <label htmlFor={catEaId} className="text-xs text-warm-600 block mb-1">
            Virkjunarorka með hvata
          </label>
          <div className="flex items-center gap-2">
            <input
              id={catEaId}
              type="range"
              min="10"
              max={baseEa - 5}
              step="5"
              value={catEa}
              onChange={(e) => setCatEa(Number(e.target.value))}
              aria-valuetext={`${catEa} kJ á mól`}
              className="flex-1 h-1.5 bg-warm-300 rounded-lg appearance-none cursor-pointer accent-kvenno-orange-600 pointer-coarse:h-11 pointer-coarse:rounded-none pointer-coarse:bg-transparent pointer-coarse:bg-[linear-gradient(var(--color-warm-300),var(--color-warm-300))] pointer-coarse:bg-[length:100%_6px] pointer-coarse:bg-center pointer-coarse:bg-no-repeat"
            />
            <span className="text-xs font-mono font-bold text-warm-900 whitespace-nowrap">
              {catEa} kJ/mól
            </span>
          </div>
          <p className="mt-2 text-xs text-warm-600" data-follows>
            Hitastigið ({temp} K) og virkjunarorkan án hvata ({baseEa} kJ/mól) fylgja sleðunum fyrir
            ofan.
          </p>
        </div>
      )}

      {/* Energy diagram */}
      {/* On a wide touch screen (a phone on its side) the box is capped so the narrow
          drawing, with its larger labels, is used there too. With a mouse the drawing fills a
          box a third wider than its own units, so its small labels read at 12 px and more. */}
      <div ref={svgBoxRef} className="mx-auto max-w-[32rem] pointer-coarse:max-w-[360px]">
        {/* Legend, above the plot in the narrow drawing */}
        {narrow && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 mb-2 text-xs text-warm-700">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-5 h-[3px]" style={{ backgroundColor: WITHOUT }} />
              Án hvata
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-5 h-[3px]" style={{ backgroundColor: WITH }} />
              Með hvata
            </span>
          </div>
        )}

        <svg
          width="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="xMidYMid meet"
          className="block h-auto rounded-lg bg-warm-50"
          role="img"
          aria-label={`Orkurit: Án hvata Ea=${baseEa} kJ/mól, Með hvata Ea=${catEa} kJ/mól`}
        >
          {/* Grid lines */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#e8e4df" strokeWidth="0.5" />
            </pattern>
          </defs>

          <rect
            x={margin.left}
            y={margin.top}
            width={plotWidth}
            height={plotHeight}
            fill="url(#grid)"
            opacity="0.3"
          />

          {/* Y-axis */}
          <line
            x1={margin.left}
            y1={margin.top}
            x2={margin.left}
            y2={height - margin.bottom}
            stroke="#7a7168"
            strokeWidth="2"
          />

          {/* X-axis */}
          <line
            x1={margin.left}
            y1={height - margin.bottom}
            x2={width - margin.right}
            y2={height - margin.bottom}
            stroke="#7a7168"
            strokeWidth="2"
          />

          {/* Y-axis label */}
          <text
            x={narrow ? 12 : 15}
            y={yTitleY}
            textAnchor="middle"
            transform={`rotate(-90, ${narrow ? 12 : 15}, ${yTitleY})`}
            className="fill-warm-600"
            style={{ fontSize: labelSize('10px') }}
          >
            Orka (kJ/mól)
          </text>

          {/* X-axis label */}
          <text
            x={narrow ? margin.left + (width - margin.left - margin.right) / 2 : width / 2}
            y={height - (narrow ? 10 : 8)}
            textAnchor="middle"
            className="fill-warm-600"
            style={{ fontSize: labelSize('10px') }}
          >
            Framvinda efnahvarfs
          </text>

          {/* Energy level lines */}
          {/* Reactant level */}
          <line
            x1={margin.left}
            y1={scaleY(reactantEnergy)}
            x2={scaleX(0.2)}
            y2={scaleY(reactantEnergy)}
            stroke="#2563eb"
            strokeWidth="2"
            strokeDasharray="4,2"
          />
          <text
            x={margin.left + 5}
            y={scaleY(reactantEnergy) + (narrow ? 17 : -5)}
            className="fill-blue-700"
            style={{ fontSize: labelSize('9px') }}
          >
            Hvarfefni
          </text>

          {/* Product level */}
          <line
            x1={scaleX(0.8)}
            y1={scaleY(productEnergy)}
            x2={width - margin.right}
            y2={scaleY(productEnergy)}
            stroke="#15803d"
            strokeWidth="2"
            strokeDasharray="4,2"
          />
          <text
            // Under the product level in both drawings, where no curve or ΔH line runs. Above it,
            // the wide drawing's label ran into the ΔH line, and once the taller energy axis
            // flattened the descent, into both curves as well.
            x={width - margin.right}
            y={scaleY(productEnergy) + (narrow ? 17 : 13)}
            textAnchor="end"
            className="fill-green-700"
            style={{ fontSize: labelSize('9px') }}
          >
            Myndefni
          </text>

          {/* Uncatalyzed pathway */}
          <path
            d={uncatalyzedPath}
            fill="none"
            stroke={WITHOUT}
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Catalyzed pathway */}
          <path d={catalyzedPath} fill="none" stroke={WITH} strokeWidth="3" strokeLinecap="round" />

          {/* Activation energy arrows */}
          {/* Uncatalyzed Ea arrow */}
          <line
            x1={peakX - 30}
            y1={scaleY(reactantEnergy)}
            x2={peakX - 30}
            y2={uncatPeakY}
            stroke={WITHOUT}
            strokeWidth="2"
            markerEnd="url(#arrowWithout)"
          />
          <defs>
            <marker
              id="arrowWithout"
              markerWidth="10"
              markerHeight="10"
              refX="9"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L9,3 z" fill={WITHOUT} />
            </marker>
            <marker
              id="arrowWith"
              markerWidth="10"
              markerHeight="10"
              refX="9"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L9,3 z" fill={WITH} />
            </marker>
          </defs>

          {/* Catalyzed Ea arrow */}
          <line
            x1={peakX + 30}
            y1={scaleY(reactantEnergy)}
            x2={peakX + 30}
            y2={catPeakY}
            stroke={WITH}
            strokeWidth="2"
            markerEnd="url(#arrowWith)"
          />

          {/* Labels for Ea values */}
          <text
            x={peakX - 35}
            y={(scaleY(reactantEnergy) + uncatPeakY) / 2}
            textAnchor="end"
            fill={WITHOUT}
            fontWeight="700"
            style={{ fontSize: labelSize('10px') }}
            {...halo}
          >
            Ea = {baseEa}
          </text>
          <text
            x={peakX + 35}
            y={(scaleY(reactantEnergy) + catPeakY) / 2}
            textAnchor="start"
            fill={WITH}
            fontWeight="700"
            style={{ fontSize: labelSize('10px') }}
            {...halo}
          >
            Ea = {catEa}
          </text>

          {/* ΔH arrow and label (narrow: label left of the line, inside the plot) */}
          <line
            x1={width - margin.right - (narrow ? 4 : 15)}
            y1={scaleY(reactantEnergy)}
            x2={width - margin.right - (narrow ? 4 : 15)}
            y2={scaleY(productEnergy)}
            stroke="#44403c"
            strokeWidth="1.5"
          />
          <text
            x={width - margin.right - (narrow ? 9 : 5)}
            y={(scaleY(reactantEnergy) + scaleY(productEnergy)) / 2 + (narrow ? 5 : 0)}
            textAnchor={narrow ? 'end' : 'start'}
            className="fill-warm-800"
            style={{ fontSize: labelSize('9px') }}
          >
            ΔH
          </text>

          {/* Transition state markers */}
          <circle
            cx={peakX}
            cy={uncatPeakY}
            r="4"
            fill={WITHOUT}
            stroke="#ffffff"
            strokeWidth="2"
          />
          <circle cx={peakX} cy={catPeakY} r="4" fill={WITH} stroke="#ffffff" strokeWidth="2" />

          {/* Legend (the narrow drawing has it above the plot instead) */}
          {!narrow && (
            <g transform={`translate(${margin.left + 10}, ${margin.top + 5})`}>
              <line x1="0" y1="0" x2="20" y2="0" stroke={WITHOUT} strokeWidth="3" />
              <text x="25" y="4" className="fill-warm-700" style={{ fontSize: '9px' }}>
                Án hvata
              </text>

              <line x1="0" y1="15" x2="20" y2="15" stroke={WITH} strokeWidth="3" />
              <text x="25" y="19" className="fill-warm-700" style={{ fontSize: '9px' }}>
                Með hvata
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* How much faster */}
      <p className="mt-4 rounded-lg bg-warm-100 p-3 text-center text-sm text-warm-700">
        Með hvatanum er hvarfið um{' '}
        <strong className="whitespace-nowrap text-lg text-warm-900">
          {formatFactor(speedup)} {timesWord(speedup)}
        </strong>{' '}
        hraðara við {temp} K.
        <span className="block text-xs text-warm-600" data-demo-caption>
          Hvatinn lækkar Ea um {baseEa - catEa} kJ/mól.
        </span>
      </p>

      {/* Key points */}
      {!compact && (
        <div className="mt-3" data-demo-caption>
          <InfoBox kind="remember">
            <ul className="list-disc space-y-1 pl-5">
              <li>Hvati lækkar virkjunarorkuna (Ea) með því að opna aðra leið að myndefnunum.</li>
              <li>ΔH breytist ekki: hvarfefnin og myndefnin eru þau sömu.</li>
              <li>Hvatinn myndast aftur í lok hvarfsins, svo hann eyðist ekki.</li>
            </ul>
          </InfoBox>
        </div>
      )}
    </div>
  );
}

export default CatalystEffectDemo;
