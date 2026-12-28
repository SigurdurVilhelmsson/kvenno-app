import { useMemo } from 'react';

import { Ball, Beaker as Glass, darker, lighter, mix, scatter } from '@shared/components';
import { formatDecimal, useIsPhone } from '@shared/utils';

interface BeakerProps {
  volume: number;
  maxVolume?: number;
  concentration?: number;
  /** The dissolved particles, drawn through the liquid. */
  particles?: number;
  label?: string;
  /**
   * Drawn 160 px tall instead of 200, with its text set larger in the drawing's
   * own units so it reads the same size. For a laptop, where the beaker shares
   * a column with the task above it and the verdict below.
   */
  compact?: boolean;
  /** The label under the drawing; false where the caller prints it beside. */
  caption?: boolean;
}

const WIDTH = 120;
const HEIGHT = 200;
const FLOOR = 180;
/** How tall a full beaker's liquid stands. */
const FULL = 150;
/** The glass's own edges, and a particle's size in it. */
const LEFT = 20;
const RIGHT = 100;
const R = 2.6;
/** The concentration at which the colour is at its deepest, in M. */
const DEEPEST = 5;

/** The one solution of part 1: its particles, and the liquid they colour. */
const SOLUTE = '#3b82f6';
export const PARTICLE_COLOR = darker(SOLUTE, 0.3);
/** A stronger solution has a deeper colour, light enough at 5 M that the particles still show. */
export const solutionColor = (concentration = DEEPEST) =>
  mix(lighter(SOLUTE, 0.86), lighter(SOLUTE, 0.36), Math.min(1, concentration / DEEPEST));

export function Beaker({
  volume,
  maxVolume = 500,
  concentration,
  particles = 0,
  label,
  compact = false,
  caption = true,
}: BeakerProps) {
  const phone = useIsPhone();
  const levelOf = (mL: number) => FLOOR - (mL / maxVolume) * FULL;
  const level = levelOf(volume);

  // Laid out once for a count, in a full glass, and drawn closer together or farther apart as the
  // liquid stands lower or higher: added water spreads the particles that are there.
  const spots = useMemo(
    () => scatter(particles, { left: LEFT + R + 4, right: RIGHT - R - 4, top: 0, bottom: 100 }),
    [particles]
  );
  const top = level + R + 5;
  const bottom = FLOOR - R - 4;

  return (
    <div className="text-center">
      {/* Overflow is visible so the graduation labels, which are anchored at
          x = 10 and run left past the edge, show as "100" and not "00". Marks
          above maxVolume would then draw above the beaker, so they are left
          out; they were clipped away before. */}
      <svg
        width={WIDTH}
        height={HEIGHT}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        overflow="visible"
        className={`mx-auto phone:h-32 phone:w-auto ${compact ? 'h-40 w-auto' : ''}`}
        role="img"
        aria-label={`Bikarglas: ${volume} mL${concentration ? `, ${formatDecimal(concentration, 2)} M` : ''}${label ? `, ${label}` : ''}`}
      >
        <title>{`Bikarglas með ${volume} mL lausn${concentration ? ` af styrk ${formatDecimal(concentration, 2)} M` : ''}`}</title>
        <Glass
          x={LEFT}
          y={18}
          width={RIGHT - LEFT}
          height={FLOOR - 18}
          level={volume > 0 ? level : null}
          color={solutionColor(concentration)}
          line={2}
        >
          {spots.map((spot, i) => (
            <g key={i} data-particle="eind">
              <Ball
                x={spot.x}
                y={bottom - (1 - spot.y / 100) * (bottom - top)}
                r={R}
                color={PARTICLE_COLOR}
              />
            </g>
          ))}
        </Glass>

        {/* Graduation marks */}
        {[100, 200, 300, 400, 500]
          .filter((vol) => vol <= maxVolume)
          .map((vol) => {
            const y = levelOf(vol);
            return (
              <g key={vol}>
                <line x1="20" y1={y} x2="13" y2={y} stroke="#6b7280" strokeWidth="1" />
                <text
                  x="10"
                  y={y + 3}
                  fontSize="8"
                  fill="#6b7280"
                  textAnchor="end"
                  className={`max-sm:text-[13px] pointer-coarse:text-[13px] phone:text-[18px] ${compact ? 'text-[10px]' : 'text-[8px]'}`}
                >
                  {vol}
                </text>
              </g>
            );
          })}
      </svg>
      {/* On a phone the label's lines run on one line, separated by dots,
          and the beaker is drawn 128 px tall instead of 200 (its text is set
          larger in the drawing's own units, so it still reads at 11-12 px).
          Beaker, readout and slider then fit on one screen together. */}
      {label && caption && (
        <div className="text-sm mt-2 font-semibold text-warm-700 whitespace-pre-line phone:mt-1">
          {phone ? label.split('\n').join(' · ') : label}
        </div>
      )}
    </div>
  );
}
