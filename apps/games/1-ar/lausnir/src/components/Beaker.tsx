import { Beaker as Glass, darker, lighter, mix } from '@shared/components';
import { formatDecimal, useIsPhone } from '@shared/utils';

interface BeakerProps {
  volume: number;
  maxVolume?: number;
  concentration?: number;
  color?: string;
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
/** The concentration at which the colour is at its deepest, in M. */
const DEEPEST = 5;

/** A stronger solution has a deeper colour: pale at 0 M, full at 5 M. */
const colorAt = (color: string, concentration = DEEPEST) =>
  mix(lighter(color, 0.78), darker(color, 0.22), Math.min(1, concentration / DEEPEST));

export function Beaker({
  volume,
  maxVolume = 500,
  concentration,
  color = '#3b82f6',
  label,
  compact = false,
  caption = true,
}: BeakerProps) {
  const phone = useIsPhone();
  const levelOf = (mL: number) => FLOOR - (mL / maxVolume) * FULL;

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
          x={20}
          y={18}
          width={80}
          height={FLOOR - 18}
          level={volume > 0 ? levelOf(volume) : null}
          color={colorAt(color, concentration)}
          line={2}
        />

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

        {/* Numeric concentration overlay (accessible to color-blind users) */}
        {concentration !== undefined && FLOOR - levelOf(volume) > 10 && (
          <text
            x={WIDTH / 2}
            y={(FLOOR + levelOf(volume)) / 2}
            fontSize="11"
            fontWeight="700"
            className={`max-sm:text-[13px] pointer-coarse:text-[13px] phone:text-[18px] ${compact ? 'text-[14px]' : 'text-[11px]'}`}
            fill="#1f2937"
            textAnchor="middle"
            style={{ paintOrder: 'stroke', stroke: 'white', strokeWidth: 3 }}
          >
            {formatDecimal(concentration, 2)} M
          </text>
        )}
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
