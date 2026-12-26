import { useState, useEffect, useRef } from 'react';

import { SmallMolecule, type MoleculeName } from '@shared/components';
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
  /** Two of these molecules stand for the force, turned so that the ends that attract meet. */
  molecule: MoleculeName;
  turns: [number, number];
  /** The charges that face each other across the gap, on the left molecule and the right. */
  charges?: [string, string];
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
    molecule: 'CH4',
    turns: [0, 0],
  },
  {
    id: 'dipole',
    name: 'Tvískauts-tvískauts',
    shortName: 'Tvískauts-tvískauts',
    strength: 5,
    energyRange: [5, 25],
    color: '#2563eb', // blue
    description: 'Varanlegt aðdráttarafl milli δ+ og δ−',
    example: 'HCl, SO₂',
    molecule: 'HCl',
    turns: [180, 180],
    charges: ['δ+', 'δ−'],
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
    molecule: 'H2O',
    turns: [-36, -90],
    charges: ['δ+', 'δ−'],
  },
];

/** An energy range as a student reads it: '0,05 - 40', with the Icelandic decimal comma. */
function formatRange([low, high]: [number, number]): string {
  return `${formatDecimal(low)} - ${formatDecimal(high)}`;
}

/** Half the room a molecule of the pair takes at scale 1. */
const REACH = 9;
/** From the middle of the pair to the middle of each molecule at rest, at scale 1. */
const APART = 17;

/**
 * Two molecules of the force's own kind and the pull between them. The dotted line is heavier
 * the stronger the force is, and the weaker it is the more the two move.
 */
function MoleculePair({
  force,
  x,
  y,
  scale,
  sway,
}: {
  force: ForceData;
  x: number;
  y: number;
  scale: number;
  /** How far each molecule is from its place now, at scale 1. */
  sway: number;
}) {
  const from = (APART - sway) * scale;
  const gap = from - REACH * 0.78 * scale;
  return (
    <g data-pair={force.id}>
      <path
        d={`M${x - gap} ${y} H${x + gap}`}
        fill="none"
        stroke={force.color}
        strokeWidth={(0.7 + force.strength * 0.13) * scale}
        strokeDasharray={`0.1 ${3.1 * scale}`}
        strokeLinecap="round"
      />
      {[-1, 1].map((side, i) => (
        <g
          key={side}
          data-molecule={force.molecule}
          data-x={x + side * from}
          data-reach={REACH * scale}
        >
          <SmallMolecule
            name={force.molecule}
            x={x + side * from}
            y={y}
            turn={force.turns[i]}
            scale={scale}
          />
          {force.charges && (
            <text
              x={x + side * gap * 0.92}
              y={y - 7.4 * scale}
              textAnchor="middle"
              fontSize={Math.max(11, 4.6 * scale)}
              fontWeight={700}
              fill="#44403c"
            >
              {force.charges[i]}
            </text>
          )}
        </g>
      ))}
    </g>
  );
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
  const preferredWidth = compact ? 280 : 560;
  const narrow = containerWidth !== null && containerWidth < preferredWidth;
  const width = narrow ? Math.max(200, Math.floor(containerWidth)) : preferredWidth;
  const height = compact ? 200 : 280;
  const margin = narrow
    ? { top: 20, right: 8, bottom: 40, left: 8 }
    : { top: 20, right: 20, bottom: 40, left: 20 };
  // Molecule pairs in the three-column comparison shrink with their column.
  const comparisonScale = Math.min(2.4, (width - margin.left - margin.right) / 3 / 60);

  // Calculate animated oscillation for molecule pairs
  const getOscillation = (baseOffset: number, strength: number) => {
    const phase = (animationPhase + baseOffset) % 100;
    const amplitude = 10 - strength; // Weaker forces = more movement
    return Math.sin((phase / 100) * Math.PI * 2) * amplitude;
  };

  const selectedData = selectedForce ? FORCES.find((f) => f.id === selectedForce) : null;

  return (
    <div className="border border-warm-200 bg-white rounded-xl p-3 sm:p-4 shadow-lg">
      {/* Wraps on a phone: the title's long word and the toggle do not fit on one line. */}
      <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
        <h3 className="text-warm-800 font-bold text-sm flex items-center gap-2 min-w-0">
          Styrkur millisameindakrafta
        </h3>
        {interactive && (
          <button
            onClick={() => setShowComparison(!showComparison)}
            className={`px-3 py-1 pointer-coarse:min-h-11 shrink-0 whitespace-nowrap rounded text-xs font-medium transition-colors ${
              showComparison
                ? 'bg-yellow-500 text-warm-800'
                : 'bg-warm-200 text-warm-700 hover:bg-warm-300'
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
                  ? 'text-white'
                  : 'bg-warm-100 text-warm-700 hover:bg-warm-200'
              }`}
              style={{
                backgroundColor: selectedForce === force.id ? force.color : undefined,
              }}
            >
              <svg viewBox="-13 -11 26 22" className="mx-auto mb-1 h-6 w-7" aria-hidden="true">
                <SmallMolecule name={force.molecule} />
              </svg>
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
          className="bg-warm-50 rounded-lg"
          role="img"
          aria-label="Styrkur millisameindakrafta samanburður"
          // Moves on every frame, so scripts/desktop-compare.mjs masks it.
          data-live
        >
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
                    className="fill-warm-600 text-[10px] pointer-coarse:text-xs"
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

                  <MoleculePair
                    force={force}
                    x={centerX}
                    y={centerY - 12}
                    scale={comparisonScale}
                    sway={oscillation / 7}
                  />

                  {/* Strength bar */}
                  <rect
                    x={centerX - 20}
                    y={height - 50}
                    width={40}
                    height={10}
                    rx={5}
                    fill="#e8e4df"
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
                    className="fill-warm-600 text-[9px] pointer-coarse:text-xs"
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
                  <MoleculePair
                    force={force}
                    x={centerX}
                    y={centerY}
                    scale={4.2}
                    sway={oscillation / 4}
                  />

                  {/* Force name */}
                  <text
                    x={centerX}
                    y={40}
                    textAnchor="middle"
                    className="fill-warm-800 font-bold"
                    style={{ fontSize: '14px' }}
                  >
                    {force.name}
                  </text>

                  {/* Energy range bar */}
                  <rect
                    x={centerX - 80}
                    y={height - 60}
                    width={160}
                    height={15}
                    rx={7.5}
                    fill="#e8e4df"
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
                    className="fill-warm-700 text-[11px] pointer-coarse:text-xs"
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
                className="fill-warm-600"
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
                      <SmallMolecule name={force.molecule} x={9} y={y + 7.5} scale={0.95} />
                      <rect
                        x={20}
                        y={y}
                        width={width - margin.left - margin.right - 30}
                        height={15}
                        rx={4}
                        fill="#e8e4df"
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
            <div className="text-warm-800 font-bold text-sm">{selectedData.name}</div>
          </div>
          <div className="text-warm-700 text-sm mb-2">{selectedData.description}</div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <div>
              <span className="text-warm-600">Styrkssvið:</span>
              <span className="text-warm-800 ml-1">
                {formatRange(selectedData.energyRange)} kJ/mól
              </span>
            </div>
            <div>
              <span className="text-warm-600">Dæmi:</span>
              <span className="text-warm-800 ml-1 font-mono">{selectedData.example}</span>
            </div>
          </div>
        </div>
      )}

      {/* Key insight */}
      {!compact && (
        <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="text-amber-700 text-xs font-medium mb-1">Mundu:</div>
          <ul className="text-warm-700 text-xs space-y-1">
            <li className="flex items-start gap-2">
              <span className="text-purple-700">●</span>
              <span>
                <strong>London</strong> er alltaf til staðar, sterkari með auknum mólmassa
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-700">●</span>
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
