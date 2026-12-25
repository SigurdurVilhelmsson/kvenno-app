import { useState, useEffect, useRef } from 'react';

import { useContainerWidth } from '@shared/components/ResponsiveContainer';
import { formatDecimal } from '@shared/utils';

interface ForceStrengthAnimationProps {
  /** Selected force type to highlight */
  highlightForce?: 'london' | 'dipole' | 'hydrogen' | null;
  /** Show interactive comparison mode */
  interactive?: boolean;
  /** Compact display */
  compact?: boolean;
  /** Show animation */
  animate?: boolean;
}

interface ForceData {
  id: 'london' | 'dipole' | 'hydrogen';
  name: string;
  /** The button and column label. It used to be the name's first word, which the hyphen in
   *  `London-dreifikraftar` would have broken (decisions item 74). */
  shortName: string;
  strength: number; // Relative strength 1-10
  energyRange: [number, number]; // kJ/mol, printed through formatDecimal
  color: string;
  description: string;
  example: string;
  icon: string;
}

const FORCES: ForceData[] = [
  {
    id: 'london',
    name: 'London-dreifikraftar',
    shortName: 'London',
    strength: 2,
    energyRange: [0.05, 40],
    color: '#a855f7', // purple
    description: 'Tímabundin tvískaut í rafeindaskýi',
    example: 'CH₄, I₂, Ar',
    icon: '🌫️',
  },
  {
    id: 'dipole',
    name: 'Tvískauts-tvískauts',
    shortName: 'Tvískauts-tvískauts',
    strength: 5,
    energyRange: [5, 25],
    color: '#3b82f6', // blue
    description: 'Varanlegt aðdráttarafl milli δ+ og δ−',
    example: 'HCl, SO₂',
    icon: '⚡',
  },
  {
    id: 'hydrogen',
    name: 'Vetnistengi',
    shortName: 'Vetnistengi',
    strength: 8,
    energyRange: [10, 40],
    color: '#14b8a6', // teal: red and green belong to a verdict
    description: 'Sérstakt tvískaut: H bundið við F, O, eða N',
    example: 'H₂O, NH₃, HF',
    icon: '🔗',
  },
];

/** An energy range as a student reads it: '0,05 - 40', with the Icelandic decimal comma. */
function formatRange([low, high]: [number, number]): string {
  return `${formatDecimal(low)} - ${formatDecimal(high)}`;
}

/**
 * ForceStrengthAnimation - Visual comparison of IMF strengths
 *
 * Shows animated bars, molecule interactions, and relative strengths
 * to help students understand the hierarchy of intermolecular forces.
 */
export function ForceStrengthAnimation({
  highlightForce = null,
  interactive = true,
  compact = false,
  animate = true,
}: ForceStrengthAnimationProps) {
  const [selectedForce, setSelectedForce] = useState<'london' | 'dipole' | 'hydrogen' | null>(
    highlightForce
  );
  const [animationPhase, setAnimationPhase] = useState(0);
  const [showComparison, setShowComparison] = useState(false);

  // Animation loop
  useEffect(() => {
    if (!animate) return;

    const interval = setInterval(() => {
      setAnimationPhase((prev) => (prev + 1) % 100);
    }, 50);

    return () => clearInterval(interval);
  }, [animate]);

  // SVG dimensions. The drawing is laid out at its preferred width; when the container is
  // narrower (a phone), it is laid out at the container's width instead of being scaled down,
  // so its labels keep their size rather than shrinking to 6 px.
  const svgWrapRef = useRef<HTMLDivElement>(null);
  const containerWidth = useContainerWidth(svgWrapRef);
  const preferredWidth = compact ? 280 : 380;
  const narrow = containerWidth !== null && containerWidth < preferredWidth;
  const width = narrow ? Math.max(200, Math.floor(containerWidth)) : preferredWidth;
  const height = compact ? 200 : 280;
  const margin = narrow
    ? { top: 20, right: 8, bottom: 40, left: 8 }
    : { top: 20, right: 20, bottom: 40, left: 20 };
  // Molecule pairs in the three-column comparison shrink with their column.
  const comparisonScale = Math.min(1, (width - margin.left - margin.right) / 3 / ((380 - 40) / 3));

  // Calculate animated oscillation for molecule pairs
  const getOscillation = (baseOffset: number, strength: number) => {
    const phase = (animationPhase + baseOffset) % 100;
    const amplitude = 10 - strength; // Weaker forces = more movement
    return Math.sin((phase / 100) * Math.PI * 2) * amplitude;
  };

  // Get "spring" tension visualization
  const getSpringPath = (x1: number, y1: number, x2: number, y2: number, strength: number) => {
    const midY = (y1 + y2) / 2;
    const dx = x2 - x1;
    const amplitude = 15 - strength * 1.5; // Weaker = more wavy
    const waves = Math.max(2, 6 - Math.floor(strength / 2));

    let path = `M ${x1} ${y1}`;

    for (let i = 1; i <= waves; i++) {
      const t = i / waves;
      const px = x1 + dx * t;
      const py = midY + (i % 2 === 0 ? amplitude : -amplitude) * Math.sin(t * Math.PI);
      path += ` Q ${x1 + dx * (t - 0.5 / waves)} ${py} ${px} ${midY}`;
    }

    return path;
  };

  const selectedData = selectedForce ? FORCES.find((f) => f.id === selectedForce) : null;

  return (
    <div className="bg-gradient-to-br from-warm-800 to-warm-900 rounded-xl p-3 sm:p-4 shadow-lg">
      {/* Wraps on a phone: the title's long word and the toggle do not fit on one line. */}
      <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
        <h3 className="text-white font-bold text-sm flex items-center gap-2 min-w-0">
          <span className="text-lg">💪</span>
          Styrkur millisameindakrafta
        </h3>
        {interactive && (
          <button
            onClick={() => setShowComparison(!showComparison)}
            className={`px-3 py-1 pointer-coarse:min-h-11 shrink-0 whitespace-nowrap rounded text-xs font-medium transition-colors ${
              showComparison
                ? 'bg-yellow-500 text-white'
                : 'bg-warm-600 text-warm-200 hover:bg-warm-500'
            }`}
          >
            {showComparison ? 'Sýna val' : 'Bera saman'}
          </button>
        )}
      </div>

      {/* Force selector buttons */}
      {interactive && !showComparison && (
        <div className="flex gap-2 mb-4" role="group" aria-label="Veldu krafttegund">
          {FORCES.map((force, idx) => (
            <button
              key={force.id}
              onClick={() => setSelectedForce(selectedForce === force.id ? null : force.id)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                  e.preventDefault();
                  const nextIdx =
                    e.key === 'ArrowLeft'
                      ? (idx - 1 + FORCES.length) % FORCES.length
                      : (idx + 1) % FORCES.length;
                  setSelectedForce(FORCES[nextIdx].id);
                  (e.currentTarget.parentElement?.children[nextIdx] as HTMLElement)?.focus();
                }
              }}
              aria-pressed={selectedForce === force.id}
              className={`flex-1 px-2 py-2 rounded-lg text-xs font-medium transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400 ${
                selectedForce === force.id
                  ? 'text-white ring-2 ring-white/50'
                  : 'bg-warm-700 text-warm-300 hover:bg-warm-600'
              }`}
              style={{
                backgroundColor: selectedForce === force.id ? force.color : undefined,
              }}
            >
              <div className="text-lg mb-1">{force.icon}</div>
              <div>{force.shortName}</div>
            </button>
          ))}
        </div>
      )}

      {/* Animated visualization */}
      <div ref={svgWrapRef}>
        <svg
          width="100%"
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="xMidYMid meet"
          className="bg-warm-950 rounded-lg"
          role="img"
          aria-label="Styrkur millisameindakrafta samanburður"
          // Moves on every frame, so scripts/desktop-compare.mjs masks it.
          data-live
        >
          <defs>
            {/* Gradients for molecules */}
            <radialGradient id="moleculeGrad" cx="30%" cy="30%">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#666" stopOpacity="0.1" />
            </radialGradient>

            {/* Glow filter */}
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Background grid */}
          <pattern id="forceGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#374151" strokeWidth="0.5" />
          </pattern>
          <rect x="0" y="0" width={width} height={height} fill="url(#forceGrid)" opacity="0.3" />

          {/* Force comparison or single force display */}
          {showComparison ? (
            // Show all three forces side by side
            FORCES.map((force, index) => {
              const sectionWidth = (width - margin.left - margin.right) / 3;
              const centerX = margin.left + sectionWidth * index + sectionWidth / 2;
              const centerY = height / 2;
              const oscillation = getOscillation(index * 33, force.strength);

              return (
                <g key={force.id}>
                  {/* Section label */}
                  <text
                    x={centerX}
                    y={30}
                    textAnchor="middle"
                    className="fill-warm-400 text-[10px] pointer-coarse:text-xs"
                  >
                    {narrow && force.shortName.includes('-') ? (
                      // 'Tvískauts-tvískauts' is wider than a phone column: break it at the hyphen.
                      <>
                        <tspan x={centerX}>{force.shortName.split('-')[0]}-</tspan>
                        <tspan x={centerX} dy="1.2em">
                          {force.shortName.split('-')[1]}
                        </tspan>
                      </>
                    ) : (
                      force.shortName
                    )}
                  </text>

                  {/* Molecule pair */}
                  <circle
                    cx={centerX + (-25 + oscillation) * comparisonScale}
                    cy={centerY}
                    r={15 * comparisonScale}
                    fill={force.color}
                    opacity="0.7"
                  />
                  <circle
                    cx={centerX + (25 - oscillation) * comparisonScale}
                    cy={centerY}
                    r={15 * comparisonScale}
                    fill={force.color}
                    opacity="0.7"
                  />

                  {/* Force connection line */}
                  <path
                    d={getSpringPath(
                      centerX + (-10 + oscillation) * comparisonScale,
                      centerY,
                      centerX + (10 - oscillation) * comparisonScale,
                      centerY,
                      force.strength
                    )}
                    fill="none"
                    stroke={force.color}
                    strokeWidth="2"
                    strokeDasharray={force.strength > 5 ? 'none' : '4,2'}
                  />

                  {/* Strength bar */}
                  <rect
                    x={centerX - 20}
                    y={height - 50}
                    width={40}
                    height={10}
                    rx={5}
                    fill="#374151"
                  />
                  <rect
                    x={centerX - 20}
                    y={height - 50}
                    width={(force.strength / 10) * 40}
                    height={10}
                    rx={5}
                    fill={force.color}
                  />

                  {/* Strength label */}
                  <text
                    x={centerX}
                    y={height - 30}
                    textAnchor="middle"
                    className="fill-warm-400 text-[9px] pointer-coarse:text-xs"
                  >
                    {narrow ? (
                      <>
                        <tspan x={centerX}>{formatRange(force.energyRange)}</tspan>
                        <tspan x={centerX} dy="1.2em">
                          kJ/mól
                        </tspan>
                      </>
                    ) : (
                      `${formatRange(force.energyRange)} kJ/mól`
                    )}
                  </text>
                </g>
              );
            })
          ) : selectedForce ? (
            // Show selected force in detail
            (() => {
              const force = FORCES.find((f) => f.id === selectedForce)!;
              const centerX = width / 2;
              const centerY = height / 2 - 20;
              const oscillation = getOscillation(0, force.strength);

              return (
                <g>
                  {/* Large animated molecule pair */}
                  <g filter="url(#glow)">
                    <circle
                      cx={centerX - 50 + oscillation}
                      cy={centerY}
                      r={30}
                      fill={force.color}
                      opacity="0.8"
                    />
                    <circle
                      cx={centerX + 50 - oscillation}
                      cy={centerY}
                      r={30}
                      fill={force.color}
                      opacity="0.8"
                    />
                  </g>

                  {/* Partial charge labels */}
                  {force.id !== 'london' && (
                    <>
                      <text
                        x={centerX - 50 + oscillation}
                        y={centerY + 5}
                        textAnchor="middle"
                        className="fill-white font-bold"
                        style={{ fontSize: '14px' }}
                      >
                        δ+
                      </text>
                      <text
                        x={centerX + 50 - oscillation}
                        y={centerY + 5}
                        textAnchor="middle"
                        className="fill-white font-bold"
                        style={{ fontSize: '14px' }}
                      >
                        δ−
                      </text>
                    </>
                  )}

                  {/* Force visualization - spring or dotted line */}
                  <path
                    d={getSpringPath(
                      centerX - 20 + oscillation,
                      centerY,
                      centerX + 20 - oscillation,
                      centerY,
                      force.strength
                    )}
                    fill="none"
                    stroke={force.color}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />

                  {/* Force arrows */}
                  <path
                    d={`M ${centerX - 25 + oscillation} ${centerY} L ${centerX - 15 + oscillation} ${centerY - 5} L ${centerX - 15 + oscillation} ${centerY + 5} Z`}
                    fill={force.color}
                  />
                  <path
                    d={`M ${centerX + 25 - oscillation} ${centerY} L ${centerX + 15 - oscillation} ${centerY - 5} L ${centerX + 15 - oscillation} ${centerY + 5} Z`}
                    fill={force.color}
                  />

                  {/* Force name */}
                  <text
                    x={centerX}
                    y={40}
                    textAnchor="middle"
                    className="fill-white font-bold"
                    style={{ fontSize: '14px' }}
                  >
                    {force.icon} {force.name}
                  </text>

                  {/* Energy range bar */}
                  <rect
                    x={centerX - 80}
                    y={height - 60}
                    width={160}
                    height={15}
                    rx={7.5}
                    fill="#374151"
                  />
                  <rect
                    x={centerX - 80}
                    y={height - 60}
                    width={(force.strength / 10) * 160}
                    height={15}
                    rx={7.5}
                    fill={force.color}
                    className={animate ? 'animate-pulse' : ''}
                  />

                  {/* Energy label */}
                  <text
                    x={centerX}
                    y={height - 35}
                    textAnchor="middle"
                    className="fill-warm-300 text-[11px] pointer-coarse:text-xs"
                  >
                    {formatRange(force.energyRange)} kJ/mól
                  </text>
                </g>
              );
            })()
          ) : (
            // Default: show strength hierarchy
            <g>
              <text
                x={width / 2}
                y={height / 2}
                textAnchor="middle"
                className="fill-warm-400"
                style={{ fontSize: '12px' }}
              >
                Veldu kraft til að sjá hermun
              </text>

              {/* Horizontal strength scale */}
              <g transform={`translate(${margin.left}, ${height - 70})`}>
                {FORCES.map((force, i) => {
                  const barWidth = ((width - margin.left - margin.right) / 10) * force.strength;
                  const y = i * 20;

                  return (
                    <g key={force.id}>
                      <text
                        x={0}
                        y={y + 12}
                        className="fill-warm-400 text-[9px] pointer-coarse:text-xs"
                      >
                        {force.icon}
                      </text>
                      <rect
                        x={20}
                        y={y}
                        width={width - margin.left - margin.right - 30}
                        height={15}
                        rx={4}
                        fill="#374151"
                      />
                      <rect
                        x={20}
                        y={y}
                        width={barWidth}
                        height={15}
                        rx={4}
                        fill={force.color}
                        className={animate ? 'transition-all duration-500' : ''}
                      />
                    </g>
                  );
                })}
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* Selected force details */}
      {selectedData && !showComparison && (
        <div
          className="mt-4 p-3 rounded-lg"
          style={{
            backgroundColor: `${selectedData.color}20`,
            borderColor: `${selectedData.color}40`,
          }}
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">{selectedData.icon}</span>
            <div className="text-white font-bold text-sm">{selectedData.name}</div>
          </div>
          <div className="text-warm-300 text-sm mb-2">{selectedData.description}</div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <div>
              <span className="text-warm-400">Styrkssvið:</span>
              <span className="text-white ml-1">
                {formatRange(selectedData.energyRange)} kJ/mól
              </span>
            </div>
            <div>
              <span className="text-warm-400">Dæmi:</span>
              <span className="text-white ml-1 font-mono">{selectedData.example}</span>
            </div>
          </div>
        </div>
      )}

      {/* Key insight */}
      {!compact && (
        <div className="mt-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
          <div className="text-yellow-400 text-xs font-medium mb-1">Mundu:</div>
          <ul className="text-warm-300 text-xs space-y-1">
            <li className="flex items-start gap-2">
              <span className="text-purple-400">●</span>
              <span>
                <strong>London</strong> er alltaf til staðar, sterkari með auknum mólmassa
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-400">●</span>
              <span>
                <strong>Tvískaut</strong> krefst skautaðrar sameindar (ósamhverf)
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-teal-400">●</span>
              <span>
                <strong>Vetnistengi</strong> krefst þess að H sé bundið við F, O, eða N
              </span>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}

export default ForceStrengthAnimation;
